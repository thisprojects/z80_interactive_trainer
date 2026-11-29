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
  it('prints 0 to 65535 and leaves BC and HL unusable afterwards', () => {
    const m = new Machine()
    m.load(assemble('LD HL,5\nLD BC,0\nCALL 0x2D2B\nCALL 0x2DE3\nLD BC,65535\nCALL 0x2D2B\nCALL 0x2DE3\nHALT'))
    m.run()
    expect(m.output).toBe('065535')
    expect(m.cpu.hl).toBe(0)
    expect(m.cpu.bc).toBe(0)
  })
  it('explains misuse of the number and channel routines', () => {
    const early = new Machine()
    early.load(assemble('CALL 0x2DE3\nHALT'))
    expect(() => early.run()).toThrow(/0x2D2B/)
    const chan = new Machine()
    chan.load(assemble('LD A,1\nCALL 0x1601\nHALT'))
    expect(() => chan.run()).toThrow(/channel 2/)
    const ok = new Machine()
    ok.load(assemble('LD A,2\nLD HL,7\nCALL 0x1601\nHALT'))
    ok.run()
    expect(ok.cpu.hl).toBe(7)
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
    expect(m.run(50)).toEqual({ halted: false, steps: 50, timedOut: true })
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
