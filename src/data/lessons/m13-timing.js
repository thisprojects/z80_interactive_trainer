import { START, hints } from './helpers.js'

const TIMING = 'Time and interrupts'

export default [
  {
    id: 't-states',
    title: 'How long instructions take',
    module: TIMING,
    intro: 'Every instruction takes a fixed number of clock ticks, called T-states.',
    content: [
      { type: 'text', text: 'The Spectrum\'s Z80 ticks 3.5 million times a second. Each instruction takes a set number of these T-states, so you can work out how long a piece of code takes. A taken jump costs more than one that falls through.' },
      {
        type: 'table',
        head: ['instruction', 'T-states'],
        rows: [['LD A,B', '4'], ['LD B,n', '7'], ['LD BC,nn', '10'], ['DEC B', '4'], ['DEC BC', '6'], ['DJNZ', '13 taken, 8 not'], ['JR NZ', '12 taken, 7 not'], ['RET', '10'], ['CALL', '17']],
      },
      { type: 'text', text: 'To work out how long code takes:\n1. Look up each instruction in the table.\n2. Multiply by the number of times it runs.\n3. For `DJNZ`, count the last pass separately.\n4. Add the results together.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,100        ; 7
loop:   DJNZ loop       ; 99 x 13, then 8
        NOP             ; does nothing: 4
        HALT            ; 1306 T-states so far`,
      },
      { type: 'tip', text: 'On a real 48K Spectrum, code and data below 0x8000 run slower while the screen is being drawn, because the video circuit shares that memory. This is memory contention. Keep timing loops at 0x8000 or above. It is not modelled here.' },
    ],
    task: ['Write a delay that takes between 3400 and 3600 T-states in total, up to the HALT. 3500 T-states is one millisecond.'],
    starterCode: START,
    hints: hints(
      ['A DJNZ loop costs about 13 T-states per turn.', '3500 / 13 is about 269 turns, too many for B. Put a NOP (4 T-states) inside the loop: each turn then costs 17, so about 205 turns will do.'],
      'One DJNZ loop with a NOP inside.',
      `        ORG 0x8000
        LD B,205        ; 7
loop:   NOP             ; 4
        DJNZ loop       ; 13, or 8 the last time
        HALT`,
    ),
    tests: [{ name: 'one millisecond', expect: { tstates: { min: 3400, max: 3600 } } }],
  },
  {
    id: 'frame-delays',
    title: 'Timing with the FRAMES counter',
    module: TIMING,
    intro: 'The Spectrum counts screen frames for you.',
    content: [
      { type: 'text', text: 'The display hardware sends the Z80 a signal, called an interrupt, 50 times a second: once for each screen frame. `EI` ("enable interrupts") lets it through, and `DI` ("disable interrupts") blocks it. With interrupts on, `HALT` does not end the program. It pauses until the next interrupt, so it waits for a frame.' },
      { type: 'text', text: 'Each interrupt runs a ROM routine called a handler. It adds one to a three-byte counter at `0x5C78`, called FRAMES. Its low byte measures up to 255 fiftieths of a second.' },
      { type: 'text', text: 'To time a job:\n1. Turn interrupts on with `EI`.\n2. Read the counter with `LD A,(0x5C78)` and keep it.\n3. Do the job.\n4. Read the counter again.\n5. Take the first reading away with `SUB`, then use `DI`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        EI
        LD A,(0x5C78)
        LD D,A          ; the time at the start
        HALT
        HALT
        HALT
        LD A,(0x5C78)
        SUB D           ; A = 3 frames
        DI
        HALT`,
      },
      { type: 'tip', text: 'The trainer starts with interrupts off and ends at a `HALT` with them off, so finish with `DI` then `HALT`. A real Spectrum starts your program with them on, and you would end with `RET`.' },
    ],
    task: ['work is a subroutine that takes a while. Time it: leave in C the number of frames it took.', 'It changes A and B.'],
    starterCode: `        ORG 0x8000
        EI
        ; time the call to work
        CALL work
        DI
        HALT

work:   LD A,(length)
        LD B,A
busy:   HALT
        DJNZ busy
        RET
length: DB 40
`,
    hints: hints(
      ['Read the counter into D before the CALL. work leaves D alone.', 'After the CALL, read it again, subtract D and copy the result to C.'],
      'Read, call, read, subtract.',
      `        ORG 0x8000
        EI
        LD A,(0x5C78)
        LD D,A
        CALL work
        LD A,(0x5C78)
        SUB D
        LD C,A
        DI
        HALT

work:   LD A,(length)
        LD B,A
busy:   HALT
        DJNZ busy
        RET
length: DB 40`,
    ),
    tests: [
      { name: '40 frames', expect: { registers: { C: 40 } } },
      { name: '7 frames', setup: { memory: { length: [7] } }, expect: { registers: { C: 7 } } },
    ],
  },
  {
    id: 'im2',
    title: 'Your own interrupt handler',
    module: TIMING,
    intro: 'Interrupt mode 2 lets the frame interrupt call a routine of yours.',
    content: [
      { type: 'text', text: 'Normally (mode 1) the interrupt runs the ROM\'s handler. In mode 2 the Z80 builds an address from two bytes. The high byte comes from register I. The low byte comes from the data bus, the wires that carry bytes around the machine.\nThe Z80 reads the handler\'s address from there. A Spectrum does not promise what the bus byte is, so fill 257 bytes with one value. Then any address read from the table is the same.' },
      { type: 'text', text: 'Below, the table at `0x9000` is filled with `0x91`, so the CPU jumps to `0x9191`, where a `JP` leads on to the handler. A handler must save every register it uses, turn interrupts back on with `EI`, and return with `RETI` ("return from interrupt"). In mode 2 the ROM\'s handler no longer runs.' },
      { type: 'text', text: 'With interrupts off, set it up in this order:\n1. Fill the table.\n2. Put a `JP` to the handler at `0x9191`.\n3. Load register I with the high byte of the table, using `LD I,A`.\n4. Switch mode with `IM 2` ("interrupt mode"), then `EI`.\n`IM 1` switches back.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        DI
        LD HL,0x9000    ; fill the 257-byte table
        LD DE,0x9001
        LD BC,256
        LD (HL),0x91
        LDIR
        LD A,0xC3       ; the opcode of JP
        LD (0x9191),A
        LD HL,tick
        LD (0x9192),HL
        LD A,0x90
        LD I,A
        IM 2
        EI
        HALT
        HALT            ; two frames
        DI
        LD A,(count)    ; A = 2
        IM 1
        HALT

tick:   PUSH HL
        LD HL,count
        INC (HL)
        POP HL
        EI
        RETI
count:  DB 0`,
      },
    ],
    task: ['Set up mode 2 with a handler that adds 3 to the byte labelled score every frame. Wait five frames, then copy score to B, go back to IM 1 and finish with DI then HALT.'],
    starterCode: START,
    hints: hints(
      ['Reuse the set-up from the example. Only the handler and the waiting change.', 'The handler uses A, so save AF. Restore IM 1 before the end.'],
      'Same table, a new handler.',
      `        ORG 0x8000
        DI
        LD HL,0x9000
        LD DE,0x9001
        LD BC,256
        LD (HL),0x91
        LDIR
        LD A,0xC3
        LD (0x9191),A
        LD HL,tick
        LD (0x9192),HL
        LD A,0x90
        LD I,A
        IM 2
        EI
        LD B,5
wait:   HALT
        DJNZ wait
        DI
        LD A,(score)
        LD B,A
        IM 1
        HALT

tick:   PUSH AF
        LD A,(score)
        ADD A,3
        LD (score),A
        POP AF
        EI
        RETI
score:  DB 0`,
    ),
    requires: { words: ['reti'] },
    tests: [{ name: '15 after five frames', expect: { registers: { B: 15 } } }],
  },
]
