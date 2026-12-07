import { startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'halt-wait',
    title: 'HALT: sleeping until the next frame',
    module: 'Waiting for the frame',
    intro: '`HALT` does not stop the machine. With interrupts on it sleeps until the next one, which makes it the simplest way to wait.',
    content: [
      { type: 'text', text: 'Until now `HALT` has meant "the program is finished". What it really does is pause the processor until an interrupt arrives, and then carry on with the next instruction. The Spectrum\'s display hardware raises an interrupt 50 times a second, at the start of every screen frame, and `EI` ("enable interrupts") lets it through. With interrupts on, `HALT` sleeps until the next frame begins. The first one may wait for only part of a frame, but after that a `HALT` in a short loop wakes once every 1/50 of a second. A counter and a `HALT` make a delay: 25 frames is about half a second.' },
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
      { type: 'text', text: 'Each frame interrupt runs the Spectrum ROM\'s own handler (it scans the keyboard), which then returns to your program. `DI` ("disable interrupts") switches them off again. With interrupts off, a `HALT` would never wake up on a real Spectrum, and only a reset gets out. In the trainer a `HALT` with interrupts off simply ends the program, which is how every earlier lesson finished. So in this trainer a program that has used `EI` ends with `DI` followed by `HALT`. On a real Spectrum you would leave interrupts on and end with `RET`.' },
      { type: 'tip', text: 'When BASIC starts a machine-code program, interrupts are already on, so on a real Spectrum you only need `EI` after a `DI`. The trainer starts with them off, so every program here that waits must say `EI`.' },
      { type: 'tip', text: 'A `HALT` that never ends is a classic bug. If your program waits forever, check that you used `EI` before the loop, and that the program has a way out.' },
    ],
    task: ['Print five * characters, one per frame, then stop.', 'Do the waiting with HALT, so that the program passes exactly five frames, and finish with DI and HALT.'],
    starterCode: startWithScreen('print 5 stars, waiting one frame after each'),
    hints: hints(
      ['Turn interrupts on with EI before the first HALT, and count the five stars with B and DJNZ.', 'Inside the loop: print a star, then HALT. After the loop, DI and a last HALT.'],
      'EI, then a counted loop that prints and halts, then DI and HALT.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        EI
        LD B,5
more:   LD A,'*'
        RST 0x10
        HALT            ; wait one frame
        DJNZ more
        DI              ; no more interrupts
        HALT            ; finished`,
    ),
    tests: [{ name: 'five stars, five frames', expect: { output: '*****', frames: 5 } }],
  },
]
