// Stand-ins for the ZX Spectrum ROM routines the course uses. There is no ROM: each routine is trapped
// at its real address and does what the 48K ROM does, including what it leaves in the registers
// (measured by running the ROM), so a program that relies on a lost value fails here as it would there.
export const ROM = {
  PRINT_A: 0x10, // RST 0x10 (PRINT-A-1): print the character in A. 13 is a newline
  BEEPER: 0x03b5, // sound a note: HL is the pitch, DE the length
  CLS: 0x0daf, // CL-ALL: clear the screen
  CL_SET: 0x0dd9, // set the print position: B = 24 - row, C = 33 - column
  WAIT_KEY: 0x15d4, // wait for a key and return its code, with channel 1 open
  CHAN_OPEN: 0x1601, // open the channel in A: 2 is the main screen, 1 the keyboard
  PR_STRING: 0x203c, // print BC characters starting at DE
  STACK_BC: 0x2d2b, // put BC on the ROM's calculator stack
  PRINT_FP: 0x2de3, // print the number on top of that stack in decimal
}
export const PIXELS = 0x4000
export const ATTRIBUTES = 0x5800
export const DEFAULT_ATTRIBUTE = 0x38 // black ink on white paper, as after CLS
export const BORDCR = 0x5c48 // the system variable holding the border colour, in bits 3 to 5

// RST 0x10 and PR-STRING keep BC, DE, HL and HL', but not BC', DE' or AF'.
function loseShadows(cpu, newline) {
  cpu.alt.r.set(newline ? [0x17, 0x21, 0x00, 0x00] : [0x18, 0x20, 0x00, 0x38])
  if (!newline) {
    cpu.alt.r[7] = 0x00
    cpu.alt.f = 0x44
  }
}

function printA(machine, cpu) {
  const newline = cpu.a === 13
  machine.printSpectrumChar(cpu.a)
  cpu.a = newline ? 0x00 : 0x38
  cpu.f = 0x5c
  loseShadows(cpu, newline)
}

// B, IX, IY and the shadow set survive opening a channel.
function chanOpen(machine, cpu) {
  const channel = cpu.a
  if (channel !== 1 && channel !== 2) throw new Error('CALL 0x1601 supports channel 2 (the main screen) and 1 (the keyboard): load A first')
  machine.channel = channel
  if (channel === 2) machine.screenOpen = true
  cpu.a = 0x00
  cpu.f = 0x44
  cpu.bc = (cpu.bc & 0xff00) | (channel === 2 ? 0x53 : 0x4b)
  cpu.de = channel === 2 ? 0x0012 : 0x0006
  cpu.hl = 0x5c91
}

function cls(machine, cpu) {
  machine.clearScreen()
  cpu.a = 0
  cpu.f = 0x5c
  cpu.bc = 0x1821
  cpu.de = 0
  cpu.hl = PIXELS
}

function clSet(machine, cpu) {
  const row = 24 - cpu.r[0]
  const col = 33 - cpu.r[1]
  if (row < 0 || row > 21 || col < 0 || col > 31) {
    throw new Error('CALL 0x0DD9 needs B = 24 - row and C = 33 - column, with row 0 to 21 and column 0 to 31')
  }
  machine.moveCursor(row, col)
  cpu.a = col
  cpu.f = 0x5c
  cpu.de = col
  cpu.hl = PIXELS + ((row & 0x18) << 8) + ((row & 7) << 5) + col
}

function prString(machine, cpu) {
  const length = cpu.bc
  const start = cpu.de
  for (let i = 0; i < length && !machine.truncated; i++) machine.printSpectrumChar(machine.memory[(start + i) & 0xffff])
  if (length) loseShadows(cpu, false)
  cpu.a = 0
  cpu.f = 0x44
  cpu.bc = 0xffff
  cpu.de = (start + length) & 0xffff
}

function waitKey(machine, cpu) {
  if (machine.channel !== 1) throw new Error('CALL 0x15D4 reads from the current channel: open channel 1 (LD A,1 then CALL 0x1601) first')
  if (!cpu.iff) throw new Error('CALL 0x15D4 needs interrupts on (the ROM reads the keyboard 50 times a second): use EI first')
  cpu.a = machine.waitKey()
  cpu.f = 0x21
  cpu.alt.r.set([0x17, 0x21, 0x00, 0x00])
}

function beeper(machine, cpu) {
  machine.beeps.push([cpu.hl, cpu.de])
  // interrupts are off while the note plays (DE cycles of 8 * (HL + 30.125) T-states), so frames are missed
  machine.skipFrames(cpu.de * (8 * cpu.hl + 241))
  // the routine takes the border colour from BORDCR, so a colour set with OUT is lost
  const border = (machine.memory[BORDCR] >> 3) & 7
  machine.border = border
  machine.speaker = 0
  const low = cpu.hl & 0xff
  cpu.a = 0
  cpu.f = 0x44
  cpu.bc = (cpu.hl & 0xff00) | 0x08 | border
  cpu.de = 0
  cpu.ix = 0x03d4 - (low & 3)
  cpu.hl = (cpu.hl & 0xff00) | (low >> 2)
  cpu.iff = true // the routine ends with EI
}

function stackBc(machine, cpu) {
  machine.stacked = cpu.bc
}

// Printing a number loses A, BC, DE, HL, the flags and the shadows. Zero takes a different path in the ROM.
function printFp(machine, cpu) {
  const value = machine.stacked
  if (value === undefined) throw new Error('CALL 0x2DE3 prints the number on the ROM calculator stack: call 0x2D2B with the number in BC first')
  machine.print(String(value))
  machine.stacked = undefined
  cpu.a = value === 0 ? 0x38 : 0x00
  cpu.f = value === 0 ? 0x5c : 0x54
  cpu.bc = value === 0 ? 0x005c : 0x0000
  cpu.de = value === 0 ? 0x5cce : 0x5c30
  // HL stops after the last digit that is not 0 (the ROM drops trailing zeros and adds them back as it prints)
  cpu.hl = value === 0 ? 0x5cc9 : 0x5ca1 + String(value).replace(/0+$/, '').length
  loseShadows(cpu, false)
}

export const ROUTINES = {
  [ROM.PRINT_A]: printA,
  [ROM.BEEPER]: beeper,
  [ROM.CLS]: cls,
  [ROM.CL_SET]: clSet,
  [ROM.WAIT_KEY]: waitKey,
  [ROM.CHAN_OPEN]: chanOpen,
  [ROM.PR_STRING]: prString,
  [ROM.STACK_BC]: stackBc,
  [ROM.PRINT_FP]: printFp,
}

const hex = (address) => '0x' + address.toString(16).toUpperCase().padStart(4, '0')
export const ROUTINE_LIST = Object.values(ROM).map((a) => (a === ROM.PRINT_A ? `${hex(a)} (RST 0x10)` : hex(a))).join(', ')
