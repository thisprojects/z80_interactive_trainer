import { Z80Cpu } from './cpu.js'
import { keyTimeline, keysDownAt, readHalfRows, keyCode } from './keyboard.js'
import { TextScreen } from './textScreen.js'
import { ROM, ROUTINES, ROUTINE_LIST, PIXELS, ATTRIBUTES, DEFAULT_ATTRIBUTE, BORDCR } from './rom.js'

export { ROM }
export const FRAMES_VAR = 0x5c78 // the ROM's three-byte frame counter
export const DEFAULT_MAX_STEPS = 200000
// A program is started the way BASIC's USR starts one: a RET with nothing of its own on the stack
// returns to the caller, which ends the run. The 48K ROM's return address there is STACK-BC (0x2D2B).
export const STACK_TOP = 0xf000
const ROM_END = 0x4000
// The frame interrupt. A 48K Spectrum raises one every 69,888 T-states (about 20 ms). Memory
// contention is not modelled. Interrupts are off until the program executes EI.
export const FRAME_TSTATES = 69888
export const HALT_STEPS = 1000 // what a sleeping HALT counts towards the step limit, so a HALT loop still ends
export const MAX_OUTPUT = 20000 // characters kept; a runaway print loop cannot flood the page
export const TRUNCATED_MARK = '\n[output truncated]'

const REG_NAMES = ['B', 'C', 'D', 'E', 'H', 'L', null, 'A']

// The byte that fills free memory when a task is tested.
export const LEFTOVER = 0xa9

// A CPU + 64K RAM with the trainer's console I/O attached.
export class Machine {
  constructor() {
    this.output = ''
    this.truncated = false
    this.screenOpen = false // CALL 0x1601 has opened the main screen
    this.printedUnopened = false // something was printed before that
    this.callCounts = new Map() // CALL target address -> times called
    this.memory = new Uint8Array(0x10000)
    this.memory[BORDCR] = DEFAULT_ATTRIBUTE
    this.screen = new TextScreen()
    this.clearScreen()
    this.channel = 2 // the stream printing goes to once a channel is opened
    this.positioned = false // CL-SET has been used, so the text is not simply top to bottom
    this.border = 7
    this.speaker = 0
    this.speakerChanges = 0
    this.beeps = [] // [pitch (HL), duration (DE)] for each BEEPER call
    this.keys = keyTimeline()
    this.lastKey = null
    // Stands in for the ROM's interrupt handler at 0x0038, which scans the keyboard and ends with EI / RET.
    this.memory.set([0xfb, 0xc9], 0x38)
    // the return address a program finds if it ends with RET (see STACK_TOP)
    this.memory.set([ROM.STACK_BC & 0xff, ROM.STACK_BC >> 8], STACK_TOP)
    this.segments = [] // where the loaded program is
    this.frames = 0 // frame interrupts raised so far in this run
    this.nextFrame = FRAME_TSTATES
    this.cpu = new Z80Cpu({
      memory: this.memory,
      onOut: (port, value) => this.handleOut(port, value),
      onIn: (port) => this.handleIn(port),
      onCall: (target) => this.callCounts.set(target, (this.callCounts.get(target) ?? 0) + 1),
      onRst: (target, cpu) => target === ROM.PRINT_A && this.romCall(target, cpu),
      onRom: (target, cpu) => this.romCall(target, cpu),
    })
  }

  // Text is shown even if the channel was never opened, so the learner can see it, but the run is
  // marked: on a Spectrum it need not reach the main screen.
  print(text) {
    if (this.channel === 1) throw new Error('Channel 1 (the lower screen) is open, and printing there is not emulated: open channel 2 again first')
    if (!this.screenOpen) this.printedUnopened = true
    if (this.truncated) return
    this.screen.write(text)
    if (this.output.length + text.length > MAX_OUTPUT) {
      this.output = this.output.slice(0, MAX_OUTPUT) + TRUNCATED_MARK
      this.truncated = true
    } else this.output += text
  }

  clearScreen() {
    this.memory.fill(0, PIXELS, ATTRIBUTES)
    this.memory.fill(DEFAULT_ATTRIBUTE, ATTRIBUTES, ATTRIBUTES + 768)
    this.screen.clear()
    this.output = ''
    this.truncated = false
  }

  moveCursor(row, col) {
    this.screen.moveTo(row, col)
    this.positioned = true
  }

  // The text screen as rows of text, without trailing blanks.
  screenRows() {
    return this.screen.visibleRows()
  }

  // The picture, or null when the program has not touched screen memory or the border.
  display() {
    const pixels = this.memory.slice(PIXELS, ATTRIBUTES)
    const attributes = this.memory.slice(ATTRIBUTES, ATTRIBUTES + 768)
    if (this.border === 7 && pixels.every((b) => b === 0) && attributes.every((b) => b === DEFAULT_ATTRIBUTE)) return null
    return { pixels, attributes, border: this.border }
  }

  // The text to show: what was printed, or the character screen once CL-SET has moved about on it.
  shownText() {
    return this.positioned ? this.screenRows().join('\n') : this.output
  }

  setKeys(keys) {
    this.keys = keyTimeline(keys)
  }

  handleIn(port) {
    if ((port & 0xff) !== 0xfe) throw new Error(`IN from port ${port & 0xff} is not emulated (the keyboard is port 0xFE)`)
    return readHalfRows(port >> 8, keysDownAt(this.keys, this.frames))
  }

  // WAIT-KEY returns a newly pressed key. Sleeps through the key timeline until there is one.
  waitKey() {
    const later = this.keys.filter((k) => k.frame > this.frames).map((k) => k.frame)
    for (const frame of [this.frames, ...later]) {
      const found = keyCode(keysDownAt(this.keys, frame))
      if (found === null) this.lastKey = null
      else if (found !== this.lastKey) {
        this.cpu.t += (frame - this.frames) * FRAME_TSTATES
        this.nextFrame += (frame - this.frames) * FRAME_TSTATES
        this.frames = frame
        this.lastKey = found
        return found
      }
    }
    throw new Error('CALL 0x15D4 is waiting for a key press, but no new key is held down. In the Sandbox, type the keys to hold before you run')
  }

  // Time passes with interrupts off: any frames due meanwhile are missed.
  skipFrames(tstates) {
    this.cpu.t += tstates
    while (this.cpu.t >= this.nextFrame) this.nextFrame += FRAME_TSTATES
  }

  // RST 0x10. The real routine also handles colour and cursor control codes; here code 13 is a newline,
  // 32 to 126 are the printable ASCII characters and anything else prints a "?".
  printSpectrumChar(code) {
    if (code === 13) this.print('\n')
    else if (code >= 32 && code <= 126) this.print(String.fromCharCode(code))
    else this.print('?')
  }

  // A CALL to a ROM address. Returns true when the routine is emulated (so no real call is made).
  romCall(target, cpu) {
    const routine = ROUTINES[target]
    routine?.(this, cpu)
    return routine !== undefined
  }

  // The program counter has reached the ROM by something other than a CALL or RST 0x10 (those are
  // handled as they execute): a jump to a routine, the interrupt handler, or a mistake.
  romStep() {
    const cpu = this.cpu
    const at = cpu.pc
    if (this.romCall(at, cpu)) cpu.pc = cpu.pop() // JP to a routine: its RET uses the caller's address
    else if (at === 0x38 || at === 0x39) {
      if (at === 0x38) { // the handler counts the frame
        for (let i = 0; i < 3; i++) {
          this.memory[FRAMES_VAR + i]++
          if (this.memory[FRAMES_VAR + i] !== 0) break
        }
      }
      cpu.step()
    }
    else if (at === 0) {
      throw new Error('The program reached address 0x0000, which restarts a Spectrum. Check for a missing HALT (after EI, end with DI then HALT), or a jump or RET to a wrong address')
    } else {
      const hex = '0x' + at.toString(16).toUpperCase().padStart(4, '0')
      throw new Error(`The program reached ${hex} in the Spectrum ROM, which is not emulated here. The ROM routines available are ${ROUTINE_LIST}`)
    }
  }

  // Port 0xFE: bits 0 to 2 are the border colour and bit 4 drives the speaker.
  // Nothing else is emulated, so other ports stop the program rather than being silently ignored.
  handleOut(port, value) {
    if ((port & 0xff) !== 0xfe) throw new Error(`OUT to port ${port} is not emulated (print with RST 0x10, as on the ZX Spectrum)`)
    this.border = value & 7
    const speaker = (value >> 4) & 1
    if (speaker !== this.speaker) this.speakerChanges++
    this.speaker = speaker
  }

  load(program) {
    for (const seg of program.segments) this.memory.set(seg.bytes, seg.addr)
    this.segments = program.segments
    this.cpu.pc = program.entry
  }

  // A real program cannot count on registers or free memory being 0, so tests start with leftovers
  // in both. Call this before load().
  leaveLeftovers() {
    this.memory.fill(LEFTOVER, 0x8000, STACK_TOP)
    this.memory.fill(LEFTOVER, STACK_TOP + 2)
    this.setRegisters({ A: LEFTOVER, F: 0xff, BC: 0xb5c3, DE: 0xd7e9, HL: 0x6a5b, IX: 0x7c4d })
  }

  poke(addr, bytes) {
    this.memory.set(bytes, addr)
  }

  setRegisters(regs = {}) {
    const cpu = this.cpu
    for (const [name, value] of Object.entries(regs)) {
      const key = name.toUpperCase()
      if (key === 'BC') cpu.bc = value
      else if (key === 'DE') cpu.de = value
      else if (key === 'HL') cpu.hl = value
      else if (key === 'SP') cpu.sp = value
      else if (key === 'F') cpu.f = value & 0xff
      else if (key === 'IX') cpu.ix = value & 0xffff
      else if (key === 'IY') cpu.iy = value & 0xffff
      else if (REG_NAMES.includes(key)) cpu.r[REG_NAMES.indexOf(key)] = value & 0xff
      else throw new Error(`Unknown register "${name}"`)
    }
  }

  getRegisters() {
    const cpu = this.cpu
    const out = {}
    REG_NAMES.forEach((n, i) => { if (n) out[n] = cpu.r[i] })
    return { ...out, BC: cpu.bc, DE: cpu.de, HL: cpu.hl, IX: cpu.ix, IY: cpu.iy, SP: cpu.sp, F: cpu.f, PC: cpu.pc }
  }

  // Runs until HALT, a final RET or the step limit. Returns { halted, returned, steps, timedOut }.
  // A HALT with interrupts off ends the run. With interrupts on, HALT sleeps until the next frame
  // interrupt, whose handler then runs, so the run goes on until the program does DI and HALT.
  run(maxSteps = DEFAULT_MAX_STEPS) {
    const cpu = this.cpu
    let steps = 0
    let returned = false
    const outsideProgram = (a) => !this.segments.some((s) => a >= s.addr && a < s.addr + s.bytes.length)
    while (steps < maxSteps) {
      if (cpu.halted) {
        if (!cpu.iff) break
        steps += HALT_STEPS
        cpu.t = Math.max(cpu.t, this.nextFrame) // the CPU sleeps, so skip ahead to the next frame
      } else {
        if (cpu.pc < ROM_END && outsideProgram(cpu.pc)) {
          if (cpu.pc === ROM.STACK_BC && cpu.sp === STACK_TOP + 2) {
            returned = true
            break
          }
          this.romStep()
        } else cpu.step()
        steps++
      }
      if (cpu.t >= this.nextFrame) {
        this.nextFrame += FRAME_TSTATES
        this.frames++
        cpu.interrupt()
      }
    }
    const ended = returned || (cpu.halted && !cpu.iff)
    return { halted: ended, returned, steps, timedOut: !ended }
  }
}
