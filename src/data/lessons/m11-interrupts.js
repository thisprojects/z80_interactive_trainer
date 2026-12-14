import { startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'halt-wait',
    title: 'HALT: sleeping until the next frame',
    module: 'Waiting for the frame',
    intro: '`HALT` does not stop the machine. With interrupts on it sleeps until the next one, which makes it the simplest way to wait.',
    content: [
      { type: 'text', text: 'Until now `HALT` has meant "the program is finished". What it really does is pause the processor until an interrupt arrives, then carry on.\nThe display hardware raises an interrupt 50 times a second, at the start of each screen frame. `EI` ("enable interrupts") lets it through. A `HALT` in a loop then wakes once every 1/50 of a second, so 25 of them take about half a second.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        EI              ; HALT only wakes up if interrupts are on
        LD B,3
again:  LD A,'.'
        RST 0x10
        HALT            ; sleep until the next frame
        DJNZ again
        DI
        HALT            ; the end`,
        prints: '...',
      },
      { type: 'text', text: 'Each interrupt runs the ROM\'s own handler, which scans the keyboard and returns. `DI` ("disable interrupts") switches them off again.\nOn a real Spectrum, a `HALT` with interrupts off never wakes. In the trainer it ends the program, so here finish with `DI` then `HALT`. On a real Spectrum, leave interrupts on and end with `RET`.' },
      { type: 'tip', text: 'BASIC starts your program with interrupts on. The trainer starts with them off, so every program here that waits must say `EI`.' },
      { type: 'tip', text: 'If a program waits forever, check that you used `EI` before the loop.' },
    ],
    task: ['Write a subroutine called pause that waits for the number of frames in B.', 'Print R, wait 25 frames, print G, wait 50 frames, then print B. Finish with DI and HALT.'],
    starterCode: startWithScreen('print R, G and B with pauses between them'),
    hints: hints(
      ['pause is a DJNZ loop with only a HALT inside it, followed by RET.', 'Turn interrupts on with EI first. RST 0x10 keeps B, but load the frame count just before each CALL.'],
      'One pause routine, called twice.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        EI
        LD A,'R'
        RST 0x10
        LD B,25
        CALL pause
        LD A,'G'
        RST 0x10
        LD B,50
        CALL pause
        LD A,'B'
        RST 0x10
        DI
        HALT
pause:  HALT
        DJNZ pause
        RET`,
    ),
    requires: { call: { label: 'pause', min: 2 } },
    tests: [{ name: 'three letters, 75 frames', expect: { output: 'RGB', frames: 75 } }],
  },
]
