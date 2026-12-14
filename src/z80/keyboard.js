// The Spectrum keyboard. The eight half-rows are in the order of the high-byte bit (bit 0 first) that
// selects them; within a half-row the first key is bit 0.
export const KEY_ROWS = [
  ['CAPS', 'Z', 'X', 'C', 'V'], ['A', 'S', 'D', 'F', 'G'], ['Q', 'W', 'E', 'R', 'T'], ['1', '2', '3', '4', '5'],
  ['0', '9', '8', '7', '6'], ['P', 'O', 'I', 'U', 'Y'], ['ENTER', 'L', 'K', 'J', 'H'], ['SPACE', 'SYM', 'M', 'N', 'B'],
]
const KEY_NAMES = new Set(KEY_ROWS.flat())

// `keys` is either a list of names held for the whole run, or a timeline
// [{ frame: 0, down: [] }, { frame: 3, down: ['A'] }] in which each entry holds from its frame on.
export function keyTimeline(keys = []) {
  const timeline = keys.every((k) => typeof k === 'string') ? [{ frame: 0, down: keys }] : keys
  return timeline.map(({ frame, down }) => ({
    frame,
    down: down.map((k) => {
      const name = String(k).toUpperCase()
      if (!KEY_NAMES.has(name)) throw new Error(`Unknown key "${k}" (keys are letters, digits, CAPS, SYM, ENTER and SPACE)`)
      return name
    }),
  }))
}

export const keysDownAt = (timeline, frame) => timeline.filter((k) => k.frame <= frame).at(-1)?.down ?? []

// A read of port 0xFE: the high byte picks half-rows (a 0 bit selects one) and a pressed key reads as 0.
// Bits 5 and 7 read 1; bit 6 is the tape input, 0 here.
export function readHalfRows(high, down) {
  let value = 0xbf
  KEY_ROWS.forEach((row, r) => {
    if (high & (1 << r)) return
    row.forEach((key, bit) => { if (down.includes(key)) value &= ~(1 << bit) })
  })
  return value
}

// The character code the ROM gives for the keys held, or null when there is none.
export function keyCode(down) {
  const key = down.find((k) => k !== 'CAPS' && k !== 'SYM')
  if (!key) return null
  if (key === 'SPACE') return 32
  if (key === 'ENTER') return 13
  return (down.includes('CAPS') ? key : key.toLowerCase()).charCodeAt(0)
}
