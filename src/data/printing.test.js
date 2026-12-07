import { describe, it, expect } from 'vitest'
import lessons from './lessons.js'
import challenges from './challenges.js'
import { PARADIGMS } from './cheatsheet.js'

// The emulator prints without it, but a real Spectrum only sends output to the main screen once the
// channel is open, so every complete program shown to a learner that prints must open it.
const programs = [
  ...PARADIGMS.map((p) => [`cheat sheet: ${p.id}`, p.code]),
  ...lessons.flatMap((l) => l.content.filter((b) => b.type === 'code' && !b.fragment).map((b, i) => [`${l.id} example ${i + 1}`, b.code])),
  ...[...lessons, ...challenges].flatMap((x) => x.hints.filter((h) => h.code).map((h) => [`${x.id} spoiler`, h.code])),
]
const prints = ([, code]) => /\bRST\s+(0x10|16)\b|\b0x2DE3\b/i.test(code)

describe('programs that print', () => {
  it.each(programs.filter(prints))('%s opens the screen channel', (_name, code) => {
    expect(code).toMatch(/CALL\s+0x1601/i)
  })
})
