import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'jumps',
    title: 'Labels and jumps',
    module: 'Conditional logic',
    intro: 'A jump makes the program carry on from somewhere else.',
    content: [
      { type: 'text', text: 'Instructions run from top to bottom. A label names a line, and a jump goes to that line.' },
      { type: 'text', text: '1. Put a label on the line to go to, such as `skip:`.\n2. Write `JR skip` ("jump relative") where the jump should happen.\n3. The lines in between do not run.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,1
        JR skip         ; jump over the next line
        LD A,99         ; never runs
skip:   LD B,2
        HALT`,
        caption: 'This finishes with A = 1 and B = 2.',
      },
      { type: 'tip', text: '`JP` ("jump") works like `JR` and can reach further. `JR` is shorter but only reaches nearby lines.' },
    ],
    task: ['Add one jump so that `LD A,99` never runs.'],
    starterCode: `        ORG 0x8000
        LD A,5
        ; add a jump here
        LD A,99
done:   HALT
`,
    hints: hints(
      ['The example jumps over a line in the same way.', 'Jump to the label done.'],
      'Jump over the line.',
      `        ORG 0x8000
        LD A,5
        JR done
        LD A,99
done:   HALT`,
    ),
    tests: [
      {"name": "99 is skipped", "expect": {"registers": {"A": 5}}},
    ],
  },
  {
    id: 'if-equal',
    title: 'If',
    module: 'Conditional logic',
    intro: 'An "if" runs some lines only when a test is true.',
    content: [
      { type: 'text', text: '`CP` ("compare") compares A with a value without changing A. It records the result in flags, which are yes or no bits. The Zero flag means "equal".' },
      { type: 'text', text: '1. Compare with `CP 5`.\n2. Jump past the block with `JR NZ,skip` ("jump relative if not zero"). It jumps if the Zero flag is not set, so the values differ.\n3. Write the lines to run when A is 5.\n4. Put `skip:` after them.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,5
        CP 5            ; is A equal to 5?
        JR NZ,skip      ; no: jump over the body
        LD A,'='
        RST 0x10        ; the body: prints =
skip:   HALT`,
        prints: '=',
      },
      { type: 'tip', text: '`CP`, `ADD`, `SUB`, and `INC` or `DEC` on one register, set the Zero flag. `LD`, and `INC` or `DEC` on a pair, do not change it.' },
    ],
    task: ['Register B starts at 0.', 'If A equals 10, set B to 1.'],
    starterCode: startWith('B starts at 0, A contains a number'),
    hints: hints(
      ['Compare A with 10, then jump over the instruction that sets B when they are not equal.', 'JR NZ,label jumps when the numbers differ.'],
      'Compare, skip on NZ, set B.',
      `        ORG 0x8000
        CP 10           ; is A equal to 10?
        JR NZ,done      ; no: leave B alone
        LD B,1
done:   HALT`,
    ),
    tests: [
      { name: 'A = 10', setup: { registers: { B: 0, A: 10 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 11', setup: { registers: { B: 0, A: 11 } }, expect: { registers: { B: 0 } } },
      { name: 'A = 0', setup: { registers: { B: 0, A: 0 } }, expect: { registers: { B: 0 } } },
      { name: 'A = 255', setup: { registers: { B: 0, A: 255 } }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'if-else',
    title: 'If / else and less than',
    module: 'Conditional logic',
    intro: 'An "if / else" runs one of two blocks.',
    content: [
      { type: 'text', text: 'After `CP`, the Carry flag is set when A is smaller than the value. `JR C` ("jump relative if carry") jumps then, and `JR NC` ("jump relative if no carry") jumps otherwise.' },
      { type: 'text', text: 'The example prints S if the number is less than 50, and B if it is not. It opens the screen first, as before.' },
      { type: 'text', text: '1. Put the number to test in A with `LD A,20`.\n2. Compare it with `CP 50`.\n3. If A is 50 or more, `JR NC,big` jumps to step 6.\n4. Otherwise, choose S with `LD A,\'S\'`.\n5. Jump over step 6 with `JR show`, which always jumps.\n6. At `big:`, choose B with `LD A,\'B\'`.\n7. At `show:`, print the letter with `RST 0x10`.\n8. Stop with `HALT`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD A,20
        CP 50
        JR NC,big       ; 50 or more
        LD A,'S'        ; smaller than 50
        JR show
big:    LD A,'B'
show:   RST 0x10        ; prints S
        HALT`,
        prints: 'S',
      },
    ],
    task: ['If A is less than 100, put 1 in B.', 'Otherwise put 2 in B.'],
    starterCode: startWith('A contains a number'),
    hints: hints(
      ['Compare A with 100 and use the Carry flag to tell which branch to take.', 'One branch ends with a JR that jumps over the other branch.'],
      'CP 100, then a branch for each answer.',
      `        ORG 0x8000
        CP 100          ; carry set if A < 100
        JR C,less
        LD B,2          ; 100 or more
        JR done
less:   LD B,1          ; below 100
done:   HALT`,
    ),
    tests: [
      { name: 'A = 5', setup: { registers: { A: 5 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 99', setup: { registers: { A: 99 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 100', setup: { registers: { A: 100 } }, expect: { registers: { B: 2 } } },
      { name: 'A = 255', setup: { registers: { A: 255 } }, expect: { registers: { B: 2 } } },
    ],
  },
  {
    id: 'ranges',
    title: 'And, or',
    module: 'Conditional logic',
    intro: 'You can join two tests with "and" or "or".',
    content: [
      { type: 'text', text: '`CP` leaves A unchanged, so you can test A again straight away. This example prints Y when A is 3 or 5.' },
      { type: 'text', text: '1. For "or", jump to the block with `JR Z` ("jump relative if zero") as soon as one test passes.\n2. If the last test fails too, jump past the block.\n3. For "and", jump past the block as soon as one test fails.\n4. The block runs only if every test passes.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,5
        CP 3
        JR Z,yes        ; 3 is good enough
        CP 5
        JR NZ,no        ; neither 3 nor 5
yes:    LD A,'Y'
        RST 0x10        ; prints Y
no:     HALT`,
        prints: 'Y',
      },
      { type: 'tip', text: 'To test "20 or less", compare with 21 and jump past with `JR NC`.' },
    ],
    task: ['If A is from 10 to 20, including both, put 1 in B.', 'Otherwise leave B at 0.'],
    starterCode: startWith('B starts at 0, A contains a number'),
    hints: hints(
      ['Two tests: A must not be below 10, and A must be below 21.', 'CP 10 sets Carry when A < 10. CP 21 clears Carry when A >= 21. Either failure should jump past the LD.'],
      'Reject below 10, reject 21 or more, otherwise set B.',
      `        ORG 0x8000
        CP 10
        JR C,done       ; A < 10: out of range
        CP 21
        JR NC,done      ; A >= 21: out of range
        LD B,1
done:   HALT`,
    ),
    tests: [
      { name: 'A = 9', setup: { registers: { B: 0, A: 9 } }, expect: { registers: { B: 0 } } },
      { name: 'A = 10', setup: { registers: { B: 0, A: 10 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 15', setup: { registers: { B: 0, A: 15 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 20', setup: { registers: { B: 0, A: 20 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 21', setup: { registers: { B: 0, A: 21 } }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'testing-bits',
    title: 'Single bits as true or false',
    module: 'Conditional logic',
    intro: 'One bit can record a yes or no answer.',
    content: [
      { type: 'text', text: 'The bits of a byte are numbered 0 on the right to 7 on the left. One byte can hold eight yes or no answers.' },
      { type: 'text', text: '1. Turn a bit on with `SET 0,C` ("set"), or off with `RES 0,C` ("reset").\n2. Test it with `BIT 0,C` ("bit test").\n3. Use `JR Z` to jump if the bit is 0.\n4. Use `JR NZ` to jump if the bit is 1.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD C,0
        SET 0,C         ; turn bit 0 on
        BIT 0,C         ; is it on?
        JR Z,done       ; no: skip
        LD A,'*'
        RST 0x10        ; prints *
done:   HALT`,
        prints: '*',
      },
    ],
    task: ['Register B starts at 0.', 'If bit 7 of A is 1, set bit 0 of B.'],
    starterCode: startWith('B starts at 0, A contains a byte'),
    hints: hints(
      ['BIT 7,A tests the top bit of A.', 'Jump past the SET when the bit is 0.'],
      'Test, skip, set.',
      `        ORG 0x8000
        BIT 7,A
        JR Z,done       ; bit 7 is 0
        SET 0,B
done:   HALT`,
    ),
    tests: [
      { name: 'A = 0x80', setup: { registers: { B: 0, A: 0x80 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 0x7F', setup: { registers: { B: 0, A: 0x7f } }, expect: { registers: { B: 0 } } },
      { name: 'A = 0xFF', setup: { registers: { B: 0, A: 0xff } }, expect: { registers: { B: 1 } } },
      { name: 'A = 0', setup: { registers: { B: 0, A: 0 } }, expect: { registers: { B: 0 } } },
    ],
  },
]
