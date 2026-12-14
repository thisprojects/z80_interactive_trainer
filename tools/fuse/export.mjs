// Writes every test case and worked example as JSON for run.py: node export.mjs <out.json>
// The solutions are the ones the unit tests use; the trainer's own emulator says which HALT ends each run.
import { writeFileSync } from 'node:fs'
import lessons from '../../src/data/lessons.js'
import challenges from '../../src/data/challenges.js'
import solutions from '../../src/data/solutions.js'
import { runProgram } from '../../src/z80/runner.js'
import { assemble } from '../../src/z80/assembler.js'
import { TextScreen } from '../../src/z80/textScreen.js'

// the text as the lines a Spectrum screen would show
function screenRows(text) {
  const screen = new TextScreen()
  screen.write(text.replace(/\s+$/, ''))
  return screen.visibleRows()
}

function makeCase(kind, id, name, source, setup = {}, expect = {}) {
  const program = assemble(source)
  const address = (key) => (/^\d+$/.test(key) ? Number(key) : program.symbols.get(key.toLowerCase()))
  const run = runProgram(source, setup, undefined, { leftovers: kind !== 'example' })
  return {
    kind, id, name, source,
    entry: program.entry,
    segments: program.segments.map((s) => [s.addr, s.bytes.length]),
    end: run.halted && !run.returned ? run.machine.cpu.pc - 1 : null, // null: the program ends with RET
    regs: setup.registers ?? {},
    mem: Object.entries(setup.memory ?? {}).map(([key, bytes]) => [address(key), bytes]),
    keys: setup.keys ?? [],
    expect: {
      ...expect,
      rows: expect.output === undefined ? undefined : screenRows(expect.output),
      memory: Object.entries(expect.memory ?? {}).map(([key, bytes]) => [address(key), bytes, key]),
    },
  }
}

const cases = []
for (const lesson of lessons) {
  for (const t of lesson.tests) cases.push(makeCase('lesson', lesson.id, t.name, solutions[lesson.id], t.setup, t.expect))
  lesson.content.forEach((block, i) => {
    if (block.type !== 'code' || block.fragment) return
    cases.push(makeCase('example', lesson.id, `example ${i}`, block.code, {}, block.prints === undefined ? {} : { output: block.prints }))
  })
}
for (const c of challenges) {
  for (const t of c.tests) cases.push(makeCase('challenge', c.id, t.name, solutions[c.id], t.setup, t.expect))
}
writeFileSync(process.argv[2], JSON.stringify(cases))
