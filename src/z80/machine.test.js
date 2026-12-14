import { describe, it, expect } from 'vitest'
import { Machine, ROM, MAX_OUTPUT, TRUNCATED_MARK, HALT_STEPS } from './machine.js'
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
    chan.load(assemble('LD A,3\nCALL 0x1601\nHALT'))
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
      expect(r.steps).toBeGreaterThanOrEqual(3 * HALT_STEPS)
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
    ['CALL 0x0D6B', /0x0D6B in the Spectrum ROM/],
    ['CALL 0x1610', /0x1610/],
    ['RST 8', /0x0008/],
    ['RST 0', /restarts/],
    ['JP 0x4000-1', /0x3FFF/],
    ['LD A,1', /0x0000.*missing HALT/],
  ])('%s stops with an explanation', (source, message) => {
    expect(() => run(source)).toThrow(message)
  })
})

describe('screen, keyboard, sound and ROM routines', () => {
  const start = (source, keys) => {
    const m = new Machine()
    m.load(assemble(source))
    m.setKeys(keys)
    return m
  }
  const finish = (source, keys) => {
    const m = start(source, keys)
    m.run()
    return m
  }

  it('starts with white paper, black ink and a white border', () => {
    const m = new Machine()
    expect([m.memory[0x5800], m.memory[0x5aff], m.memory[0x4000], m.border]).toEqual([0x38, 0x38, 0, 7])
  })
  it('CALL 0x0DAF clears pixels, colours and text, and leaves what the ROM leaves', () => {
    const m = finish("LD A,2\nCALL 0x1601\nLD A,'x'\nRST 0x10\nLD A,9\nLD (0x4000),A\nLD (0x5800),A\nCALL 0x0DAF\nHALT")
    expect([m.memory[0x4000], m.memory[0x5800], m.output, m.screenRows()]).toEqual([0, 0x38, '', []])
    expect(m.getRegisters()).toMatchObject({ A: 0, BC: 0x1821, DE: 0, HL: 0x4000 })
  })
  it('CALL 0x0DD9 sets the print position and leaves the screen address in HL', () => {
    const m = finish("LD A,2\nCALL 0x1601\nLD BC,0x0E1C\nCALL 0x0DD9\nLD A,'X'\nRST 0x10\nHALT")
    expect(m.screenRows()[10]).toBe('     X')
    expect(m.positioned).toBe(true)
    expect(() => finish('LD BC,0\nCALL 0x0DD9\nHALT')).toThrow(/row 0 to 21/)
    expect(finish('LD BC,0x0E1C\nCALL 0x0DD9\nHALT').getRegisters()).toMatchObject({ BC: 0x0e1c, DE: 5, HL: 0x4845 })
  })
  it('CALL 0x203C prints BC characters from DE', () => {
    const m = finish('LD A,2\nCALL 0x1601\nLD DE,msg\nLD BC,3\nCALL 0x203C\nHALT\nmsg: DB "Hello"')
    expect(m.output).toBe('Hel')
    expect(m.getRegisters()).toMatchObject({ A: 0, BC: 0xffff })
    expect(finish('LD BC,0\nCALL 0x203C\nHALT').output).toBe('')
  })
  it('wraps and scrolls the character screen', () => {
    const m = finish("LD A,2\nCALL 0x1601\nLD B,40\nloop: LD A,'a'\nRST 0x10\nDJNZ loop\nLD B,30\nnl: LD A,13\nRST 0x10\nDJNZ nl\nLD A,'z'\nRST 0x10\nHALT")
    expect(m.screenRows().at(-1)).toBe('z')
    expect(m.screenRows()).toHaveLength(22)
  })
  it('reads the keyboard half-rows, a pressed key as a 0 bit', () => {
    const read = (row, keys) => finish(`LD A,${row}\nIN A,(0xFE)\nHALT`, keys).cpu.a
    expect(read(0xfd, [])).toBe(0xbf)
    expect(read(0xfd, ['a'])).toBe(0xbe)
    expect(read(0xfb, ['a'])).toBe(0xbf)
    expect(read(0x00, ['SPACE', 'G'])).toBe(0xbf & ~1 & ~16)
    expect(finish('LD BC,0xF7FE\nIN D,(C)\nHALT', ['5']).cpu.r[2]).toBe(0xaf)
    expect(() => finish('IN A,(0x1F)\nHALT')).toThrow(/keyboard is port 0xFE/)
    expect(() => start('HALT', ['F1'])).toThrow(/Unknown key/)
  })
  it('CALL 0x15D4 waits for a new key with channel 1 open and interrupts on', () => {
    const wait = 'EI\nLD A,1\nCALL 0x1601\nCALL 0x15D4\nDI\nHALT'
    expect(finish(wait, ['A']).cpu.a).toBe(97)
    expect(finish(wait, ['CAPS', 'A']).cpu.a).toBe(65)
    expect(finish(wait, ['SPACE']).cpu.a).toBe(32)
    expect(finish(wait, ['ENTER']).cpu.a).toBe(13)
    const later = finish(wait, [{ frame: 0, down: [] }, { frame: 4, down: ['7'] }])
    expect([later.cpu.a, later.frames]).toEqual([55, 4])
    expect(() => finish(wait)).toThrow(/waiting for a key/)
    expect(() => finish('CALL 0x15D4', ['A'])).toThrow(/channel 1/)
    expect(() => finish('LD A,1\nCALL 0x1601\nCALL 0x15D4', ['A'])).toThrow(/EI/)
    expect(() => finish("LD A,1\nCALL 0x1601\nRST 0x10\nHALT")).toThrow(/channel 1/i)
  })
  it('sets the border and counts speaker changes through port 0xFE', () => {
    const m = finish('LD A,0x12\nOUT (0xFE),A\nLD A,0x02\nOUT (0xFE),A\nHALT')
    expect([m.border, m.speakerChanges]).toEqual([2, 2])
  })
  it('CALL 0x03B5 records the note, overwrites IX and leaves interrupts on', () => {
    const m = finish('LD HL,0x00C0\nLD DE,0x0040\nCALL 0x03B5\nDI\nHALT')
    expect(m.beeps).toEqual([[0xc0, 0x40]])
    expect(m.cpu.t).toBeGreaterThan(100000)
    expect(m.cpu.ix).toBe(0x03d4)
  })
  it.each([
    [0x00c1, 0x000f, 0x0030, 0x03d3], [0x0137, 0x010f, 0x010d, 0x03d1], [0x02fe, 0x020f, 0x023f, 0x03d2],
  ])('CALL 0x03B5 with HL=%i leaves what the 48K ROM leaves, and restores the border', (hl, bc, hlAfter, ix) => {
    const m = finish(`LD A,4\nOUT (0xFE),A\nLD HL,${hl}\nLD DE,2\nCALL 0x03B5\nDI\nHALT`)
    expect([m.cpu.bc, m.cpu.hl, m.cpu.ix, m.border]).toEqual([bc, hlAfter, ix, 7])
  })
  it('counts frames in FRAMES, about every 69888 T-states', () => {
    const m = finish('EI\nHALT\nHALT\nHALT\nDI\nHALT')
    expect(m.memory[0x5c78]).toBe(3)
    expect(m.cpu.t).toBeGreaterThanOrEqual(3 * 69888)
  })
  it('calls your own handler in interrupt mode 2', () => {
    const m = finish([
      'LD HL,0x9000', 'LD DE,0x9001', 'LD BC,256', 'LD (HL),0x91', 'LDIR', 'LD A,0xC3', 'LD (0x9191),A', 'LD HL,tick', 'LD (0x9192),HL',
      'LD A,0x90', 'LD I,A', 'IM 2', 'EI', 'HALT', 'HALT', 'DI', 'HALT',
      'tick: PUSH HL', 'LD HL,count', 'INC (HL)', 'POP HL', 'EI', 'RETI', 'count: DB 0',
    ].join('\n'))
    expect(m.memory[m.memory[0x9192] | (m.memory[0x9193] << 8)]).toBe(0xe5)
    expect(m.output).toBe('')
    expect(m.frames).toBe(2)
  })
})
