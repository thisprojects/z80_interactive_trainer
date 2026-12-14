// The text of the Spectrum's main screen: 32 columns by 22 lines. Lines that scroll off the top are
// kept, so the app can say how many there were. Used by the emulator and by the screen component.
export const COLS = 32
export const ROWS = 22

export class TextScreen {
  constructor() {
    this.clear()
  }

  clear() {
    this.lines = ['']
    this.row = 0 // index into lines
    this.col = 0
  }

  write(text) {
    for (const ch of text) {
      if (ch === '\n') this.moveToLine(this.row + 1, 0)
      else {
        if (this.col >= COLS) this.moveToLine(this.row + 1, 0)
        const line = this.lines[this.row].padEnd(this.col)
        this.lines[this.row] = line.slice(0, this.col) + ch + line.slice(this.col + 1)
        this.col++
      }
    }
  }

  // Row 0 is the top line now on the screen.
  moveTo(row, col) {
    this.moveToLine(Math.max(0, this.lines.length - ROWS) + row, col)
  }

  moveToLine(row, col) {
    while (this.lines.length <= row) this.lines.push('')
    this.row = row
    this.col = col
  }

  // What is on the screen now, without trailing blanks.
  visibleRows() {
    const rows = this.lines.slice(-ROWS).map((line) => line.trimEnd())
    while (rows.length && !rows.at(-1)) rows.pop()
    return rows
  }
}
