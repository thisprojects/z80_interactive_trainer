import { Z80Cpu } from './cpu.js'

// Stand-ins for the ZX Spectrum ROM routines the course uses, each trapped here instead of running
// ROM code (there is no ROM). All are real, and are the ones the reference book uses:
//  - CALL 0x1601 (CHAN-OPEN) opens the channel numbered in A. Channel 2 is the main screen. Of the main
//    registers only B comes through it unchanged.
//  - RST 0x10 (PRINT-A-1) prints the character whose code is in A. Code 13 is a newline.
//  - CALL 0x2D2B (STACK-BC) puts the number in BC on the ROM's calculator stack, then
//    CALL 0x2DE3 (PRINT-FP) prints the number on top of that stack as decimal digits.
export const ROM = { PRINT_A: 0x10, CHAN_OPEN: 0x1601, STACK_BC: 0x2d2b, PRINT_FP: 0x2de3 }
export const DEFAULT_MAX_STEPS = 200000
// A program is started the way BASIC's USR starts one: a RET with nothing of its own on the stack
// returns to the caller, which ends the run. The 48K ROM's return address there is STACK-BC (0x2D2B).
export const STACK_TOP = 0xf000
const ROM_END = 0x4000
// The frame interrupt. A real Spectrum raises one every 20 ms; here it comes every FRAME_STEPS
// instructions, so a run is repeatable. Interrupts are off until the program executes EI.
export const FRAME_STEPS = 1000
export const MAX_OUTPUT = 20000 // characters kept; a runaway print loop cannot flood the page
export const TRUNCATED_MARK = '\n[output truncated]'

const REG_NAMES = ['B', 'C', 'D', 'E', 'H', 'L', null, 'A']

// The real print routines do not preserve registers. These leave what the 48K ROM leaves behind
// (measured by running it), so a program that relies on a lost value fails here as it would there.
// BC, DE, HL and HL' survive RST 0x10; A, the flags, BC', DE' and AF' do not.
function clobberShadows(cpu, newline) {
  const [b, c, d, e] = newline ? [0x17, 0x21, 0x00, 0x00] : [0x18, 0x20, 0x00, 0x38]
  cpu.alt.r.set([b, c, d, e])
  if (!newline) {
    cpu.alt.r[7] = 0x00
    cpu.alt.f = 0x44
  }
}

function clobberAfterPrint(cpu, newline) {
  cpu.a = newline ? 0x00 : 0x38
  cpu.f = 0x5c
  clobberShadows(cpu, newline)
}

// Opening the screen channel loses A, the flags, C, DE and HL. B, IX, IY and the shadow set survive.
function clobberAfterOpen(cpu) {
  cpu.a = 0x00
  cpu.f = 0x44
  cpu.bc = (cpu.bc & 0xff00) | 0x53
  cpu.de = 0x0012
  cpu.hl = 0x5c91
}

// Printing a number loses A, BC, DE, HL and the flags as well. Zero takes a different path in the ROM.
function clobberAfterNumber(cpu, value) {
  cpu.a = value === 0 ? 0x38 : 0x00
  cpu.f = value === 0 ? 0x5c : 0x54
  cpu.bc = value === 0 ? 0x005c : 0x0000
  cpu.de = value === 0 ? 0x5cce : 0x5c30
  // HL stops after the last digit that is not 0 (the ROM drops trailing zeros and adds them back as it prints)
  cpu.hl = value === 0 ? 0x5cc9 : 0x5ca1 + String(value).replace(/0+$/, '').length
  clobberShadows(cpu, false)
}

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
    // Stands in for the ROM's interrupt handler at 0x0038, which scans the keyboard and ends with EI / RET.
    this.memory.set([0xfb, 0xc9], 0x38)
    // the return address a program finds if it ends with RET (see STACK_TOP)
    this.memory.set([ROM.STACK_BC & 0xff, ROM.STACK_BC >> 8], STACK_TOP)
    this.segments = [] // where the loaded program is
    this.frames = 0 // frame interrupts raised so far in this run
    this.sinceFrame = 0
    this.cpu = new Z80Cpu({
      memory: this.memory,
      onOut: (port, value) => this.handleOut(port, value),
      onIn: (port) => {
        throw new Error(`IN from port ${port} is not supported (the console is output-only)`)
      },
      onCall: (target) => this.callCounts.set(target, (this.callCounts.get(target) ?? 0) + 1),
      onRst: (target, cpu) => target === ROM.PRINT_A && this.romCall(target, cpu),
      onRom: (target, cpu) => this.romCall(target, cpu),
    })
  }

  // Text is shown even if the channel was never opened, so the learner can see it, but the run is
  // marked: on a Spectrum it need not reach the main screen.
  print(text) {
    if (!this.screenOpen) this.printedUnopened = true
    if (this.truncated) return
    if (this.output.length + text.length > MAX_OUTPUT) {
      this.output = this.output.slice(0, MAX_OUTPUT) + TRUNCATED_MARK
      this.truncated = true
    } else this.output += text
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
    if (target === ROM.PRINT_A) {
      const newline = cpu.a === 13
      this.printSpectrumChar(cpu.a)
      clobberAfterPrint(cpu, newline)
      return true
    }
    if (target === ROM.CHAN_OPEN) {
      if (cpu.a !== 2) throw new Error('CALL 0x1601 only supports channel 2 (the main screen): load A with 2 first')
      this.screenOpen = true
      clobberAfterOpen(cpu)
      return true
    }
    if (target === ROM.STACK_BC) {
      this.stacked = cpu.bc
      return true
    }
    if (target === ROM.PRINT_FP) {
      if (this.stacked === undefined) throw new Error('CALL 0x2DE3 prints the number on the ROM calculator stack: call 0x2D2B with the number in BC first')
      const digits = String(this.stacked)
      this.print(digits)
      clobberAfterNumber(cpu, this.stacked)
      this.stacked = undefined
      return true
    }
    return false
  }

  // The program counter has reached the ROM by something other than a CALL or RST 0x10 (those are
  // handled as they execute): a jump to a routine, the interrupt handler, or a mistake.
  romStep() {
    const cpu = this.cpu
    const at = cpu.pc
    if (this.romCall(at, cpu)) cpu.pc = cpu.pop() // JP to a routine: its RET uses the caller's address
    else if (at === 0x38 || at === 0x39) cpu.step()
    else if (at === 0) {
      throw new Error('The program reached address 0x0000, which restarts a Spectrum. Check for a missing HALT (after EI, end with DI then HALT), or a jump or RET to a wrong address')
    } else {
      const hex = '0x' + at.toString(16).toUpperCase().padStart(4, '0')
      throw new Error(`The program reached ${hex} in the Spectrum ROM, which is not emulated here. The ROM routines available are 0x0010 (RST 0x10), 0x1601, 0x2D2B and 0x2DE3`)
    }
  }

  // Port 0xFE is the Spectrum's border colour and speaker port. It has no effect here, but it is a real port.
  // Nothing else is emulated, so other ports stop the program rather than being silently ignored.
  handleOut(port) {
    if ((port & 0xff) !== 0xfe) throw new Error(`OUT to port ${port} is not emulated (print with RST 0x10, as on the ZX Spectrum)`)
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
        steps += FRAME_STEPS - this.sinceFrame // the CPU sleeps, so skip ahead to the next frame
        this.sinceFrame = FRAME_STEPS
      } else {
        if (cpu.pc < ROM_END && outsideProgram(cpu.pc)) {
          if (cpu.pc === ROM.STACK_BC && cpu.sp === STACK_TOP + 2) {
            returned = true
            break
          }
          this.romStep()
        } else cpu.step()
        steps++
        this.sinceFrame++
      }
      if (this.sinceFrame >= FRAME_STEPS) {
        this.sinceFrame = 0
        this.frames++
        cpu.interrupt()
      }
    }
    const ended = returned || (cpu.halted && !cpu.iff)
    return { halted: ended, returned, steps, timedOut: !ended }
  }
}
