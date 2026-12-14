import { assemble } from './assembler.js'
import { Machine } from './machine.js'

const hex = (n, w = 2) => '0x' + n.toString(16).toUpperCase().padStart(w, '0')

// A memory key in a test is either an address (9000, 0x9000) or the name of a label the
// learner's program defines, so a task can say "make an array called scores" and check it.
function resolveAddress(key, program) {
  if (/^\d+$/.test(String(key))) return Number(key)
  return program.symbols.get(String(key).toLowerCase())
}

// Assemble and run source once with an optional setup ({ registers, memory }). With `leftovers`,
// registers and free memory the setup does not name start with junk rather than 0.
export function runProgram(source, setup = {}, maxSteps, { leftovers = false } = {}) {
  const program = assemble(source)
  const machine = new Machine()
  if (leftovers) machine.leaveLeftovers()
  machine.load(program)
  machine.setKeys(setup.keys)
  machine.setRegisters(setup.registers)
  for (const [where, bytes] of Object.entries(setup.memory || {})) {
    const addr = resolveAddress(where, program)
    if (addr === undefined) throw new Error(`The test needs a label called "${where}", but your program does not define one`)
    machine.poke(addr, bytes)
  }
  let result
  try {
    result = machine.run(maxSteps)
  } catch (err) {
    // the program died part-way (e.g. an unsupported port): keep what it had already printed
    err.output = machine.output
    throw err
  }
  return { machine, program, ...result, output: machine.output }
}

const LIST_BYTES = 16 // longer memory checks report only the first wrong byte

const normalise = (s) => s.replace(/\s+$/, '')

const showBeeps = (list) => list.map(([hl, de]) => `HL=${hl} DE=${de}`).join(', ') || 'none'

// Test expectations that compare one thing about the machine: [key, name shown, how to read it, how to show it]
const MACHINE_CHECKS = [
  ['frames', 'frames waited', (m) => m.frames],
  ['screen', 'screen', (m) => m.screenRows(), (rows) => rows.join('\n')],
  ['border', 'border colour', (m) => m.border],
  ['beeps', 'beeps', (m) => m.beeps, showBeeps],
  ['speakerChanges', 'speaker changes', (m) => m.speakerChanges],
]

// The words in `required` that the source never uses outside comments and quoted text.
export function missingWords(source, required) {
  const code = source.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])'|;.*$/gm, ' ')
  const used = new Set(code.toLowerCase().match(/\$|\b[a-z_]\w*/g))
  return required.filter((w) => !used.has(w.toLowerCase()))
}

function checkTest(challenge, source, test) {
  const failures = []
  let run
  try {
    run = runProgram(source, test.setup, undefined, { leftovers: true })
  } catch (err) {
    return { name: test.name, passed: false, error: err.message, failures: [] }
  }
  if (run.timedOut) {
    return {
      name: test.name, passed: false, output: run.output,
      error: 'Program did not finish (missing HALT, an infinite loop, or interrupts left on: after EI, end with DI then HALT)', failures: [],
    }
  }
  const { expect = {} } = test
  if (expect.output !== undefined && normalise(run.output) !== normalise(expect.output)) {
    failures.push({ what: 'output', expected: expect.output, actual: run.output })
  }
  if (expect.output !== undefined && run.machine.printedUnopened) {
    failures.push({ what: 'screen channel', expected: 'LD A,2 and CALL 0x1601 before the first print', actual: 'printed without opening the main screen' })
  }
  const call = challenge.requires?.call
  if (call) {
    const target = run.program.symbols.get(call.label.toLowerCase())
    const made = target === undefined ? 0 : run.machine.callCounts.get(target) ?? 0
    if (made < call.min) {
      failures.push({
        what: `subroutine "${call.label}"`,
        expected: `defined, and called at least ${call.min} time${call.min === 1 ? '' : 's'}`,
        actual: target === undefined ? 'no such label' : `called ${made} time${made === 1 ? '' : 's'}`,
      })
    }
  }
  const { machine } = run
  for (const [key, what, read, show = String] of MACHINE_CHECKS) {
    if (expect[key] === undefined) continue
    const actual = read(machine)
    if (show(actual) !== show(expect[key])) failures.push({ what, expected: show(expect[key]), actual: show(actual) })
  }
  if (expect.tstates !== undefined) {
    const { min, max } = expect.tstates
    if (machine.cpu.t < min || machine.cpu.t > max) failures.push({ what: 'T-states taken', expected: `${min} to ${max}`, actual: String(machine.cpu.t) })
  }
  const missing = missingWords(source, challenge.requires?.words ?? [])
  if (missing.length) {
    failures.push({ what: 'the feature being practised', expected: `your code uses ${missing.map((w) => w.toUpperCase()).join(', ')}`, actual: 'not used' })
  }
  const regs = machine.getRegisters()
  // A final RET takes the return address off the stack. SP is checked as it was before that, so ending
  // with RET and ending with HALT are judged alike.
  if (run.returned) regs.SP = (regs.SP - 2) & 0xffff
  for (const [name, want] of Object.entries(expect.registers || {})) {
    const got = regs[name.toUpperCase()]
    if (got !== want) failures.push({ what: `register ${name.toUpperCase()}`, expected: String(want), actual: String(got) })
  }
  for (const [where, bytes] of Object.entries(expect.memory || {})) {
    const addr = resolveAddress(where, run.program)
    if (addr === undefined) {
      failures.push({ what: `label "${where}"`, expected: 'defined in your program', actual: 'no such label' })
      continue
    }
    const got = Array.from(run.machine.memory.slice(addr, addr + bytes.length))
    if (got.some((v, i) => v !== bytes[i])) {
      const named = /^\d+$/.test(String(where)) ? hex(addr, 4) : `${where} (${hex(addr, 4)})`
      if (bytes.length <= LIST_BYTES) {
        failures.push({ what: `memory at ${named}`, expected: bytes.join(', '), actual: got.join(', ') })
      } else {
        // too many to list: report the first byte that is wrong
        const i = got.findIndex((v, n) => v !== bytes[n])
        failures.push({ what: `memory at ${hex(addr + i, 4)} (byte ${i + 1} of ${bytes.length} checked from ${named})`, expected: String(bytes[i]), actual: String(got[i]) })
      }
    }
  }
  return {
    name: test.name, passed: failures.length === 0, output: run.output, failures,
    text: machine.shownText(), display: machine.display(), beeps: machine.beeps.length,
  }
}

// Run every test case of a challenge against the user's source.
export function runChallenge(challenge, source) {
  try {
    assemble(source)
  } catch (err) {
    return { ok: false, error: err.message, results: [], passed: false }
  }
  const results = challenge.tests.map((t) => checkTest(challenge, source, t))
  return { ok: true, results, passed: results.every((r) => r.passed) }
}
