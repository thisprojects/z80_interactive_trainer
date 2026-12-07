import { describe, it, expect } from 'vitest'
import { Machine, ROM, MAX_OUTPUT, TRUNCATED_MARK, FRAME_STEPS } from './machine.js'
import { assemble } from './assembler.js'

describe('Machine', () => {
  it('prints with RST 0x10 and the ROM number routines like the Spectrum', () => {
    const m = new Machine()
    m.load(assemble("LD A,2\nCALL 0x1601\nLD A,'H'\nRST 0x10\nLD A,13\nRST 0x10\nLD BC,1234\nCALL 0x2D2B\nCALL 0x2DE3\nHALT"))
    const r = m.run()
    expect(r).toMatchObject({ halted: true, timedOut: false })
    expect(m.output).toBe('H\n1234')
    expect(ROM.PRINT_A).toBe(0x10)
  })
  it('prints "?" for codes RST 0x10 does not show as plain characters', () => {
    const m = new Machine()
    m.load(assemble('LD A,1\nRST 0x10\nHALT'))
    m.run()
    expect(m.output).toBe('?')
  })
  // The expected values are what the 48K ROM leaves behind.
  const regsAfter = (source) => {
    const m = new Machine()
    m.load(assemble(`LD BC,0x1111\nLD DE,0x2222\nLD HL,0x3333\nEXX\nLD HL,0x7777\nEXX\n${source}\nHALT`))
    m.run()
    return { ...m.getRegisters(), output: m.output, shadow: [...m.cpu.alt.r.slice(0, 6)] }
  }
  it('RST 0x10 keeps BC, DE, HL and HL\' but loses A, the flags, BC\' and DE\'', () => {
    const r = regsAfter("LD A,'x'\nSCF\nRST 0x10")
    expect(r).toMatchObject({ A: 0x38, F: 0x5c, BC: 0x1111, DE: 0x2222, HL: 0x3333 })
    expect(r.shadow).toEqual([0x18, 0x20, 0x00, 0x38, 0x77, 0x77])
    expect(regsAfter('LD A,13\nRST 0x10')).toMatchObject({ A: 0, shadow: [0x17, 0x21, 0, 0, 0x77, 0x77] })
  })
  it('printing a number also loses BC, DE and HL', () => {
    const r = regsAfter('LD BC,42\nCALL 0x2D2B\nCALL 0x2DE3')
    expect(r).toMatchObject({ output: '42', A: 0, F: 0x54, BC: 0, DE: 0x5c30, HL: 0x5ca3 })
  })
  it('prints 0 to 65535', () => {
    const r = regsAfter('LD BC,65535\nCALL 0x2D2B\nCALL 0x2DE3\nLD BC,0\nCALL 0x2D2B\nCALL 0x2DE3')
    expect(r).toMatchObject({ output: '655350', A: 0x38, BC: 0x005c, DE: 0x5cce, HL: 0x5cc9 })
  })
  it('explains misuse of the number and channel routines', () => {
    const early = new Machine()
    early.load(assemble('CALL 0x2DE3\nHALT'))
    expect(() => early.run()).toThrow(/0x2D2B/)
    const chan = new Machine()
    chan.load(assemble('LD A,1\nCALL 0x1601\nHALT'))
    expect(() => chan.run()).toThrow(/channel 2/)
  })
  it('CALL 0x1601 keeps only B and the shadow set, as on the 48K ROM', () => {
    const r = regsAfter('LD A,2\nSCF\nCALL 0x1601')
    expect(r).toMatchObject({ A: 0, F: 0x44, BC: 0x1153, DE: 0x0012, HL: 0x5c91 })
    expect(r.shadow).toEqual([0, 0, 0, 0, 0x77, 0x77])
  })
  it('printing a number leaves HL after its last digit that is not 0', () => {
    for (const [n, hl] of [[7, 0x5ca2], [42, 0x5ca3], [100, 0x5ca2], [1010, 0x5ca4], [60000, 0x5ca2], [65535, 0x5ca6]]) {
      expect(regsAfter(`LD BC,${n}\nCALL 0x2D2B\nCALL 0x2DE3`).HL, String(n)).toBe(hl)
    }
  })
  it('OUT to port 0xFE is allowed but prints nothing; other ports are rejected', () => {
    const ok = new Machine()
    ok.load(assemble('LD A,2\nOUT (0xFE),A\nHALT'))
    ok.run()
    expect(ok.output).toBe('')
    const out = new Machine()
    out.load(assemble('OUT (9),A\nHALT'))
    expect(() => out.run()).toThrow(/port 9 is not emulated/)
    const inp = new Machine()
    inp.load(assemble('IN A,(1)\nHALT'))
    expect(() => inp.run()).toThrow(/IN from port 1/)
  })
  it('counts CALLs by target address', () => {
    const m = new Machine()
    const p = assemble('CALL f\nCALL f\nCALL NZ,f\nHALT\nf: RET')
    m.load(p)
    m.run()
    expect(m.callCounts.get(p.symbols.get('f'))).toBe(3)
  })
  it('lets other RSTs call through', () => {
    const m2 = new Machine()
    m2.load(assemble('RST 8\nHALT'))
    m2.cpu.step()
    expect(m2.cpu.pc).toBe(8)
  })
  it('caps runaway output', () => {
    const m = new Machine()
    m.load(assemble("loop: LD A,'x'\nRST 16\nJR loop"))
    m.run()
    expect(m.truncated).toBe(true)
    expect(m.output).toBe('x'.repeat(MAX_OUTPUT) + TRUNCATED_MARK)
    const rst = new Machine()
    rst.load(assemble("loop: LD A,'y'\nRST 16\nJR loop"))
    rst.run()
    expect(rst.output.endsWith(TRUNCATED_MARK)).toBe(true)
  })
  it('stops at the step limit', () => {
    const m = new Machine()
    m.load(assemble('loop: JR loop'))
    expect(m.run(50)).toEqual({ halted: false, returned: false, steps: 50, timedOut: true })
  })
  it('sets and reads registers and memory', () => {
    const m = new Machine()
    m.setRegisters({ a: 1, B: 2, C: 3, D: 4, E: 5, H: 6, L: 7 })
    expect(m.getRegisters()).toMatchObject({ A: 1, B: 2, C: 3, D: 4, E: 5, H: 6, L: 7, HL: 0x0607, BC: 0x0203, DE: 0x0405 })
    m.setRegisters({ BC: 0x1111, DE: 0x2222, HL: 0x3333, SP: 0x4444 })
    expect(m.getRegisters()).toMatchObject({ BC: 0x1111, DE: 0x2222, HL: 0x3333, SP: 0x4444 })
    m.poke(0x9000, [1, 2])
    expect(m.memory[0x9001]).toBe(2)
    m.setRegisters({ IX: 0x1234, IY: 0xabcd, F: 1 })
    expect(m.getRegisters()).toMatchObject({ IX: 0x1234, IY: 0xabcd, F: 1 })
    m.setRegisters()
    expect(() => m.setRegisters({ Q: 1 })).toThrow(/Unknown register/)
  })
  describe('frame interrupts', () => {
    const counter = `        ORG 0x8000
        LD B,0
        EI
wait:   HALT
        INC B
        LD A,B
        CP 3
        JR NZ,wait
        DI
        HALT`
    it('a HALT with interrupts off ends the run, as before', () => {
      const m = new Machine()
      m.load(assemble('LD A,5\nHALT'))
      expect(m.run()).toMatchObject({ halted: true, timedOut: false })
      expect(m.frames).toBe(0)
    })
    it('EI then HALT sleeps until a frame, and DI then HALT ends the run', () => {
      const m = new Machine()
      m.load(assemble(counter))
      const r = m.run()
      expect(r).toMatchObject({ halted: true, timedOut: false })
      expect(m.cpu.r[0]).toBe(3)
      expect(m.frames).toBe(3)
      expect(r.steps).toBeGreaterThanOrEqual(3 * FRAME_STEPS)
    })
    it('the default handler is EI / RET, so a program with no handler still works', () => {
      const m = new Machine()
      m.load(assemble('EI\nHALT\nHALT\nDI\nHALT'))
      expect(m.run()).toMatchObject({ halted: true, timedOut: false })
      expect(m.frames).toBe(2)
    })
    it('an endless EI / HALT loop times out instead of finishing', () => {
      const m = new Machine()
      m.load(assemble('EI\nloop: HALT\nJR loop'))
      expect(m.run().timedOut).toBe(true)
    })
  })
})

describe('ending and straying', () => {
  const run = (source) => {
    const m = new Machine()
    m.load(assemble(source))
    return { ...m.run(), output: m.output, m }
  }
  it.each([
    ['a final RET', 'LD A,5\nRET'],
    ['RET after a subroutine', 'CALL f\nRET\nf: RET'],
    ['a balanced stack then RET', 'PUSH BC\nPOP BC\nRET'],
    ['RET with interrupts on', 'EI\nHALT\nRET'],
    ['a jump to STACK-BC, which returns to the caller', 'JP 0x2D2B'],
  ])('%s ends the run', (_name, source) => {
    expect(run(source)).toMatchObject({ halted: true, timedOut: false })
  })
  it('CALL 0x0010 and JP to a routine behave like the routine', () => {
    expect(run("LD A,'a'\nCALL 0x0010\nHALT").output).toBe('a')
    expect(run("CALL f\nHALT\nf: LD A,'b'\nJP 0x0010").output).toBe('b')
    expect(run('LD BC,7\nCALL 0x2D2B\nJP 0x2DE3').output).toBe('7')
  })
  it.each([
    ['CALL 0x0DAF', /0x0DAF in the Spectrum ROM/],
    ['CALL 0x1610', /0x1610/],
    ['RST 8', /0x0008/],
    ['RST 0', /restarts/],
    ['JP 0x4000-1', /0x3FFF/],
    ['LD A,1', /0x0000.*missing HALT/],
  ])('%s stops with an explanation', (source, message) => {
    expect(() => run(source)).toThrow(message)
  })
})
