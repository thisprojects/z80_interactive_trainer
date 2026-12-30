import { startWith, startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'subroutine',
    title: 'CALL and RET',
    module: 'Subroutines',
    intro: 'A subroutine is a named block of code you can run again and again.',
    content: [
      { type: 'text', text: 'It saves you writing the same lines twice. `RET` ("return") goes back to the line after the `CALL`.' },
      { type: 'text', text: '1. Write the block after `HALT`, under a label.\n2. End the block with `RET`.\n3. Run it with `CALL` and the label.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        CALL bang
        CALL bang
        HALT            ; the main program ends here
bang:   LD A,'!'        ; a subroutine
        RST 0x10
        RET             ; back to just after the CALL`,
        prints: '!!',
      },
      { type: 'tip', text: 'Keep subroutines after `HALT`, so the main program does not run into them.' },
    ],
    task: ['Write a subroutine `double` that doubles A.', 'Call it three times.'],
    starterCode: '        ORG 0x8000\n\n        ; main program\n\n        HALT\n\n        ; subroutines go after HALT\n',
    requires: { call: { label: 'double', min: 3 } },
    hints: hints(
      ['Doubling is the same as adding a number to itself.', 'Define the subroutine after HALT, with a label named double and a RET at the end. Then CALL double from the main program.'],
      'Three CALLs and one two-instruction subroutine.',
      `        ORG 0x8000
        CALL double
        CALL double
        CALL double
        HALT

double: ADD A,A         ; A = A * 2
        RET`,
    ),
    tests: [
      { name: 'A = 1', setup: { registers: { A: 1 } }, expect: { registers: { A: 8 } } },
      { name: 'A = 3', setup: { registers: { A: 3 } }, expect: { registers: { A: 24 } } },
      { name: 'A = 31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248 } } },
    ],
  },
  {
    id: 'conditional-call',
    title: 'Conditional calls and returns',
    module: 'Subroutines',
    intro: '`CALL` and `RET` can test a flag first, just as a jump can.',
    requires: { words: ['ret', 'nc'] },
    content: [
      { type: 'text', text: 'This saves you jumping around a `CALL`, and lets a subroutine leave as soon as it has nothing more to do. If the condition is false, the program carries on to the next line.' },
      {
        type: 'table',
        head: ['Call', 'Return', 'Happens when'],
        rows: [
          ['`CALL Z` ("call if zero")', '`RET Z` ("return if zero")', 'Zero is set'],
          ['`CALL NZ` ("call if not zero")', '`RET NZ` ("return if not zero")', 'Zero is clear'],
          ['`CALL C` ("call if carry")', '`RET C` ("return if carry")', 'Carry is set'],
          ['`CALL NC` ("call if no carry")', '`RET NC` ("return if no carry")', 'Carry is clear'],
        ],
      },
      { type: 'text', text: '1. Set the flags, for example with `CP`.\n2. Choose the condition that means "do it".\n3. Write it after `CALL` or `RET`, such as `CALL NC,cap` or `RET C`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,0          ; counts the values cut down
        LD A,150
        CP 101          ; Carry is set if A is under 101
        CALL NC,cap     ; 150 is not, so cap is called
        HALT            ; A = 100, B = 1
cap:    LD A,100
        INC B
        RET`,
      },
      { type: 'text', text: 'The same limit can be checked inside the subroutine. Here `RET C` leaves early when there is nothing to change.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,30
        CALL limit      ; A stays 30
        HALT
limit:  CP 101
        RET C           ; under 101: go straight back
        LD A,100
        RET`,
      },
      { type: 'tip', text: 'A subroutine may change the flags. Compare again before a second conditional `CALL`.' },
    ],
    task: ['Write a subroutine `floor` that raises A to 10 if it is under 10.', 'Use `RET NC` to leave A alone otherwise.', 'Call it once.'],
    starterCode: '        ORG 0x8000\n\n        ; A already holds a number\n\n        HALT\n\n        ; subroutines go after HALT\n',
    hints: hints(
      ['Turn the second example round: the value to compare with and to load is 10.', 'After CP 10, Carry is clear when A is 10 or more. Return then with RET NC.'],
      'Compare, return early, or load 10.',
      `        ORG 0x8000
        CALL floor
        HALT

floor:  CP 10
        RET NC          ; 10 or more: leave it
        LD A,10
        RET`,
    ),
    tests: [[0, 10], [9, 10], [10, 10], [11, 11], [200, 200]].map(([a, want]) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { registers: { A: want } },
    })),
  },
  {
    id: 'parameters',
    title: 'Passing values in and out',
    module: 'Subroutines',
    intro: 'Registers carry values into and out of a subroutine.',
    content: [
      { type: 'text', text: 'You choose which registers hold the inputs and which holds the answer. Write your choice in a comment.' },
      { type: 'text', text: '1. Choose the registers.\n2. Load the inputs.\n3. Run the subroutine with `CALL`.\n4. Read the answer.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,10
        LD B,3
        CALL add_twice  ; A = 10 + 3 + 3
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 16
        HALT

; add_twice: A = A + B + B
add_twice:
        ADD A,B
        ADD A,B
        RET`,
        prints: '16',
      },
    ],
    task: ['A and B hold numbers.', 'Write `average`, which leaves (A + B) / 2 in A.', 'Call it once.'],
    starterCode: `        ORG 0x8000

        ; A and B contain numbers
        ; subroutines go after HALT

        HALT
`,
    hints: hints(
      ['Write it like add_twice in the example: a label, the work, then RET.', 'Add B to A, then halve A with SRL A.'],
      'Add, halve and return.',
      `        ORG 0x8000
        CALL average
        HALT

; average: A = (A + B) / 2
average:
        ADD A,B
        SRL A
        RET`,
    ),
    requires: {"call": {"label": "average", "min": 1}},
    tests: [
      {"name": "10 and 20", "setup": {"registers": {"A": 10, "B": 20}}, "expect": {"registers": {"A": 15}}},
      {"name": "0 and 0", "setup": {"registers": {"A": 0, "B": 0}}, "expect": {"registers": {"A": 0}}},
      {"name": "100 and 101", "setup": {"registers": {"A": 100, "B": 101}}, "expect": {"registers": {"A": 100}}},
      {"name": "200 and 55", "setup": {"registers": {"A": 200, "B": 55}}, "expect": {"registers": {"A": 127}}},
    ],
  },
  {
    id: 'stack',
    title: 'The stack',
    module: 'Subroutines',
    intro: '`PUSH` ("push") saves a register pair and `POP` ("pop") gets it back.',
    content: [
      { type: 'text', text: 'The stack is a pile of 16-bit values in memory. The last value pushed is the first one popped.' },
      { type: 'text', text: '1. Save a pair with `PUSH BC`.\n2. Use BC for something else.\n3. Get the value back with `POP BC`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD BC,0x1234
        PUSH BC         ; save it
        LD BC,0         ; BC is free to use for something else
        POP BC          ; BC is 0x1234 again
        HALT`,
      },
      { type: 'tip', text: 'Push BC then DE, and you must pop DE then BC. Inside a subroutine, pop everything you push before `RET`.' },
    ],
    task: ['Swap the values in BC and DE.', 'Use the stack.'],
    starterCode: startWith('BC and DE hold 16-bit values'),
    hints: hints(
      ['The last pair pushed is the first pair popped. PUSH BC then POP DE moves a value between pairs.', 'Push both pairs, then pop them back in the opposite order.'],
      'Push BC and DE, then pop them into each other.',
      `        ORG 0x8000
        PUSH BC
        PUSH DE
        POP BC          ; BC gets the old DE
        POP DE          ; DE gets the old BC
        HALT`,
    ),
    tests: [
      { name: 'distinct values', setup: { registers: { BC: 0x1234, DE: 0xabcd, A: 9, HL: 0x5566 } }, expect: { registers: { BC: 0xabcd, DE: 0x1234, A: 9, HL: 0x5566 } } },
      { name: 'one is zero', setup: { registers: { BC: 0, DE: 0xffff, A: 1, HL: 0x0102 } }, expect: { registers: { BC: 0xffff, DE: 0, A: 1, HL: 0x0102 } } },
    ],
  },
  {
    id: 'preserving',
    title: 'Keeping registers safe',
    module: 'Subroutines',
    intro: 'A subroutine should not change registers its caller still needs.',
    content: [
      { type: 'text', text: 'The main program and the subroutine share the same registers.' },
      { type: 'text', text: '1. At the start, `PUSH` each pair you will change.\n2. Do the work.\n3. `POP` them in reverse order.\n4. End with `RET`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,7
        CALL noisy      ; uses B as a counter inside
        LD C,B
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; still 7, because noisy saved it
        HALT

noisy:  PUSH BC         ; save the caller's B and C
        LD B,3
again:  LD A,'.'
        RST 0x10
        DJNZ again
        POP BC          ; give them back
        RET`,
        prints: '...7',
      },
    ],
    task: ['Write `stars`, which prints B stars.', 'Call it, then print B as a number.', 'B must come back unchanged.'],
    starterCode: startWithScreen('B contains a count from 1 to 5', 'subroutines go after HALT'),
    requires: { call: { label: 'stars', min: 1 } },
    hints: hints(
      ['DJNZ will change B, but the main program needs the original value afterwards.', 'PUSH BC at the start of the subroutine and POP BC just before RET.'],
      'The subroutine saves BC around its loop.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        CALL stars
        LD C,B
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; B must still be the count
        HALT

stars:  PUSH BC         ; save the caller's B
more:   LD A,'*'
        RST 0x10
        DJNZ more       ; this changes B
        POP BC          ; restore it
        RET`,
    ),
    tests: [
      { name: 'B = 3', setup: { registers: { B: 3 } }, expect: { output: '***3' } },
      { name: 'B = 1', setup: { registers: { B: 1 } }, expect: { output: '*1' } },
      { name: 'B = 5', setup: { registers: { B: 5 } }, expect: { output: '*****5' } },
    ],
  },
]
