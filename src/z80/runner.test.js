import { missingWords, runChallenge as runWords } from './runner.js'
import { LEFTOVER } from './machine.js'
import { describe, it, expect } from 'vitest'
import { runProgram, runChallenge } from './runner.js'

const challenge = (tests) => ({ tests })

describe('runProgram', () => {
  it('keeps the output already printed when the program dies part-way', () => {
    const src = "ORG 0x8000\nLD A,2\nCALL 0x1601\nLD A,'H'\nRST 0x10\nLD A,3\nCALL 0x1601\nHALT"
    let caught
    try { runProgram(src) } catch (err) { caught = err }
    expect(caught).toBeInstanceOf(Error)
    expect(caught.output).toBe('H')
  })
  it('runs with setup registers and memory', () => {
    const r = runProgram('LD A,(0x9000)\nADD A,B\nHALT', { registers: { B: 2 }, memory: { 0x9000: [40] } })
    expect(r.machine.getRegisters().A).toBe(42)
    expect(r.halted).toBe(true)
  })
  it('respects a custom step limit', () => {
    expect(runProgram('x: JR x', {}, 10).timedOut).toBe(true)
  })
})

describe('runChallenge requires.call', () => {
  const req = { requires: { call: { label: 'double', min: 3 } }, tests: [{ name: 't', setup: { registers: { A: 1 } }, expect: { registers: { A: 8 } } }] }
  const good = 'CALL double\nCALL double\nCALL double\nHALT\ndouble: ADD A,A\nRET'
  it('passes when the subroutine is defined and called enough', () => {
    expect(runChallenge(req, good).passed).toBe(true)
  })
  it('fails when the right answer is reached without the subroutine', () => {
    const r = runChallenge(req, 'ADD A,A\nADD A,A\nADD A,A\nHALT')
    expect(r.passed).toBe(false)
    expect(r.results[0].failures[0]).toMatchObject({ what: 'subroutine "double"', actual: 'no such label' })
  })
  it('reports how many calls were made', () => {
    const r = runChallenge(req, 'CALL double\nADD A,A\nADD A,A\nHALT\ndouble: ADD A,A\nRET')
    expect(r.results[0].failures[0].actual).toBe('called 1 time')
  })
  it('pluralises the requirement and the count', () => {
    const one = { requires: { call: { label: 'f', min: 1 } }, tests: [{ name: 't', expect: { registers: { A: 0 } } }] }
    expect(runChallenge(one, 'NOP\nHALT\nf: RET').results[0].failures[0]).toMatchObject({ expected: 'defined, and called at least 1 time', actual: 'called 0 times' })
  })
})

describe('printing without opening the screen', () => {
  const printing = [{ name: 'p', expect: { output: 'A' } }]
  const body = "LD A,'A'\nRST 0x10\nHALT"
  it('fails a task that checks output, and says why', () => {
    const r = runChallenge(challenge(printing), body)
    expect(r.passed).toBe(false)
    expect(r.results[0].failures.map((f) => f.what)).toEqual(['screen channel'])
    expect(r.results[0].output).toBe('A')
  })
  it('passes once the channel is opened', () => {
    expect(runChallenge(challenge(printing), `LD A,2\nCALL 0x1601\n${body}`).passed).toBe(true)
  })
  it('counts printing that comes before the channel is opened', () => {
    expect(runProgram("LD A,'A'\nRST 0x10\nLD A,2\nCALL 0x1601\nHALT").machine.printedUnopened).toBe(true)
    expect(runProgram('LD BC,1\nCALL 0x2D2B\nCALL 0x2DE3\nHALT').machine.printedUnopened).toBe(true)
  })
  it('does not matter to a task that checks no output', () => {
    expect(runChallenge(challenge([{ name: 'r', expect: { registers: { B: 1 } } }]), `LD B,1\n${body}`).passed).toBe(true)
  })
})

describe('memory keyed by label', () => {
  const src = 'LD HL,(nums)\nINC HL\nLD (nums),HL\nHALT\nnums: DW 5'
  it('setup and expect can name a label the program defines', () => {
    const r = runProgram(src, { memory: { nums: [9, 0] } })
    expect(r.machine.memory[r.program.symbols.get('nums')]).toBe(10)
    const ok = runChallenge(challenge([{ name: 'label', setup: { memory: { NUMS: [9, 0] } }, expect: { memory: { nums: [10, 0] } } }]), src)
    expect(ok.passed).toBe(true)
  })
  it('fails clearly when the label is missing or the bytes differ', () => {
    const missing = runChallenge(challenge([{ name: 'm', expect: { memory: { total: [1] } } }]), src)
    expect(missing.results[0].failures[0]).toMatchObject({ what: 'label "total"', actual: 'no such label' })
    const wrong = runChallenge(challenge([{ name: 'w', expect: { memory: { nums: [7, 0] } } }]), src)
    expect(wrong.results[0].failures[0].what).toMatch(/^memory at nums \(0x/)
    const noLabelSetup = runChallenge(challenge([{ name: 's', setup: { memory: { total: [1] } }, expect: { registers: { A: 0 } } }]), src)
    expect(noLabelSetup.results[0].error).toMatch(/needs a label called "total"/)
  })
})

describe('runChallenge', () => {
  const src = 'LD A,2\nCALL 0x1601\nLD A,5\nLD C,A\nLD B,0\nCALL 0x2D2B\nCALL 0x2DE3\nLD A,5\nLD (0x9000),A\nHALT'
  it('passes when everything matches', () => {
    const r = runChallenge(challenge([{ name: 'ok', expect: { output: '5', registers: { A: 5 }, memory: { 0x9000: [5] } } }]), src)
    expect(r).toMatchObject({ ok: true, passed: true })
    expect(r.results[0].output).toBe('5')
  })
  it('ignores trailing whitespace in output', () => {
    const r = runChallenge(challenge([{ name: 'ws', expect: { output: '5\n\n' } }]), src)
    expect(r.passed).toBe(true)
  })
  it('reports each kind of mismatch', () => {
    const r = runChallenge(challenge([{ name: 'bad', expect: { output: '6', registers: { A: 9 }, memory: { 0x9000: [1, 2] } } }]), src)
    expect(r.passed).toBe(false)
    expect(r.results[0].failures.map((f) => f.what)).toEqual(['output', 'register A', 'memory at 0x9000'])
  })
  it('reports assembly errors', () => {
    const r = runChallenge(challenge([{ name: 'x', expect: { output: '' } }]), '  BOGUS')
    expect(r).toMatchObject({ ok: false, passed: false })
    expect(r.error).toMatch(/Unknown instruction/)
  })
  it('reports runtime errors per test', () => {
    const r = runChallenge(challenge([{ name: 'x', expect: { output: '' } }]), '  DB 0xdd, 0x00')
    expect(r.ok).toBe(true)
    expect(r.results[0]).toMatchObject({ passed: false })
    expect(r.results[0].error).toMatch(/Unsupported opcode DD/)
  })
  it('detects programs that never halt', () => {
    const r = runChallenge(challenge([{ name: 'x', expect: { output: '' } }]), 'x: JR x')
    expect(r.results[0].error).toMatch(/did not finish/)
    expect(r.passed).toBe(false)
  })
  it('tests with no expectations pass trivially', () => {
    expect(runChallenge(challenge([{ name: 'x' }]), 'HALT').passed).toBe(true)
  })
})

describe('runChallenge frames', () => {
  const wait = 'EI\nLD B,3\nloop: HALT\nDJNZ loop\nDI\nHALT'
  const ch = (frames) => ({ tests: [{ name: 't', expect: { frames } }] })
  it('passes when the program waited the expected number of frames', () => {
    expect(runChallenge(ch(3), wait).passed).toBe(true)
  })
  it('fails, naming the count, when it did not', () => {
    const r = runChallenge(ch(5), wait)
    expect(r.passed).toBe(false)
    expect(r.results[0].failures[0]).toMatchObject({ what: 'frames waited', expected: '5', actual: '3' })
  })
  it('explains a program that left interrupts on', () => {
    const r = runChallenge(ch(0), 'EI\nHALT')
    expect(r.results[0].error).toMatch(/DI then HALT/)
  })
})

describe('long memory checks', () => {
  it('report only the first wrong byte', () => {
    const want = Array(20).fill(1)
    const r = runChallenge({ tests: [{ name: 't', setup: { memory: { 0x9000: [1, 1, 1] } }, expect: { memory: { 0x9000: want } } }] }, 'HALT')
    expect(r.results[0].failures[0]).toEqual({ what: 'memory at 0x9003 (byte 4 of 20 checked from 0x9000)', expected: '1', actual: String(LEFTOVER) })
  })
})

describe('a final RET', () => {
  it('is judged like HALT when a test checks SP', () => {
    const task = { tests: [{ name: 't', expect: { registers: { SP: 0xf000 } } }] }
    expect(runChallenge(task, 'PUSH BC\nPOP BC\nHALT').passed).toBe(true)
    expect(runChallenge(task, 'PUSH BC\nPOP BC\nRET').passed).toBe(true)
    expect(runChallenge(task, 'PUSH BC\nHALT').passed).toBe(false)
  })
})

describe('what a test starts with', () => {
  const task = (expect) => ({ tests: [{ name: 't', expect }] })
  it('does not let a program count on registers or free memory being 0', () => {
    expect(runChallenge(task({ registers: { B: 0 } }), 'HALT').passed).toBe(false)
    expect(runChallenge(task({ registers: { A: 0 } }), 'LD A,(0x9000)\nHALT').passed).toBe(false)
    expect(runChallenge(task({ registers: { A: 0 } }), 'LD A,0\nADC A,0\nHALT').passed).toBe(false) // carry starts set
  })
  it('still loads the program and still lets it end with RET', () => {
    expect(runChallenge(task({ registers: { A: 7 } }), 'LD A,(n)\nRET\nn: DB 7').passed).toBe(true)
  })
  it('leaves runs outside the tests (examples and the sandbox) starting from 0', () => {
    expect(runProgram('HALT').machine.getRegisters()).toMatchObject({ A: 0, BC: 0, DE: 0, HL: 0 })
  })
})

describe('requires.words', () => {
  it('ignores words that only appear in comments and quoted text', () => {
    expect(missingWords('; macro\n DB "endm"\n LD A,\';\' ; if', ['macro', 'endm', 'if'])).toEqual(['macro', 'endm', 'if'])
    expect(missingWords('m MACRO\n ENDM\nn EQU $ - x', ['macro', 'endm', '$'])).toEqual([])
  })
  it('fails a test that gets the result without the feature', () => {
    const task = { requires: { words: ['rld'] }, tests: [{ name: 't', expect: { registers: { A: 0 } } }] }
    const without = runWords(task, 'LD A,0\nHALT')
    expect(without.passed).toBe(false)
    expect(without.results[0].failures[0].expected).toBe('your code uses RLD')
    expect(runWords(task, 'LD HL,0x9000\nRLD\nLD A,0\nHALT').passed).toBe(true)
  })
})
