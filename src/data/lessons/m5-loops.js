import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'loop-counter',
    title: 'Counted loops',
    module: 'Loops',
    intro: 'A loop repeats lines by jumping back to them.',
    content: [
      { type: 'text', text: 'A counter records how many times the loop has run.' },
      { type: 'text', text: '1. Set the counter with `LD B,0`.\n2. Label the first line to repeat.\n3. Do the work.\n4. Add 1 with `INC B`.\n5. Compare with `LD A,B` and `CP 5`.\n6. Jump back with `JR NZ,loop`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,0          ; counter
loop:   LD A,'*'
        RST 0x10        ; the body: print a star
        INC B
        LD A,B
        CP 5            ; done five?
        JR NZ,loop      ; no: go round again
        HALT`,
        prints: '*****',
      },
    ],
    task: ['Print `=` ten times.', 'Count in B, starting at 0.'],
    requires: { words: ['cp'] },
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; print ten = characters

        HALT
`,
    hints: hints(
      ['Use the loop from the example. Two things change.', 'Change the character that is printed and the number B is compared with.'],
      'The loop from the example, with = and 10.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,0          ; counter
loop:   LD A,'='
        RST 0x10
        INC B
        LD A,B
        CP 10
        JR NZ,loop
        HALT`,
    ),
    tests: [
      {"name": "ten of them", "expect": {"output": "=========="}},
    ],
  },
  {
    id: 'djnz',
    title: 'DJNZ loops',
    module: 'Loops',
    intro: '`DJNZ` ("decrement and jump if not zero") counts and jumps back in one instruction.',
    content: [
      { type: 'text', text: 'It takes 1 from B, then jumps to the label if B is not 0.' },
      { type: 'text', text: '1. Put the number of repeats in B.\n2. Label the first line to repeat.\n3. Do the work without changing B.\n4. End with `DJNZ loop`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,5          ; repeat five times
loop:   LD A,'*'
        RST 0x10        ; the body
        DJNZ loop       ; B = B - 1, repeat while B is not 0
        HALT`,
        caption: 'The same output as the previous loop, with no compare and no INC.',
        prints: '*****',
      },
      { type: 'tip', text: 'Start with B at 1 or more. A start of 0 runs the loop 256 times.' },
    ],
    task: ['Print `#` twelve times, using `DJNZ`.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; print twelve # characters

        HALT
`,
    hints: hints(
      ['Use the loop from the example. Two things change.', 'Load B with the number of characters you want.'],
      'The loop from the example, with # and 12.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,12
loop:   LD A,'#'
        RST 0x10
        DJNZ loop
        HALT`,
    ),
    tests: [
      {"name": "twelve of them", "expect": {"output": "############"}},
    ],
  },
  {
    id: 'while-loops',
    title: 'While loops',
    module: 'Loops',
    intro: 'A while loop tests first, so it can run zero times.',
    content: [
      { type: 'text', text: 'Use one when you do not know how many repeats you need. This example counts how often A can be halved before it is 0. `OR A` sets the Zero flag if A is 0.' },
      { type: 'text', text: '1. Label the top of the loop.\n2. Test at the top.\n3. Leave the loop if the test fails.\n4. Do the work.\n5. Jump back to the top with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,20
        LD B,0          ; B counts the halvings
while:  OR A            ; is A zero?
        JR Z,done       ; yes: leave the loop
        SRL A           ; A = A / 2
        INC B
        JR while        ; test again
done:   LD C,B
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 5
        HALT`,
        prints: '5',
      },
    ],
    task: ['A holds a number.', 'Count in B how many times you can halve A while it is 10 or more.'],
    starterCode: startWith('A holds a number', 'count the halvings in B'),
    hints: hints(
      ['Only the test at the top is different from the example.', 'CP 10 sets Carry when A is below 10. Leave the loop then.'],
      'Test with CP 10, halve, count.',
      `        ORG 0x8000
        LD B,0
loop:   CP 10
        JR C,done       ; below 10: stop
        SRL A           ; halve
        INC B
        JR loop
done:   HALT`,
    ),
    tests: [
      { name: '100', setup: { registers: { A: 100 } }, expect: { registers: { B: 4 } } },
      { name: '9 runs no times', setup: { registers: { A: 9 } }, expect: { registers: { B: 0 } } },
      { name: '10 runs once', setup: { registers: { A: 10 } }, expect: { registers: { B: 1 } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { registers: { B: 5 } } },
    ],
  },
  {
    id: 'accumulate',
    title: 'Building a total',
    module: 'Loops',
    intro: 'A loop can build up one answer, a step at a time.',
    content: [
      { type: 'text', text: 'The example doubles A four times. `ADD A,A` adds A to itself, so it doubles A.' },
      { type: 'text', text: '1. Set the starting value, such as 0 for a sum or 1 for a product.\n2. Put the number of repeats in B.\n3. Change the answer once in the loop.\n4. Repeat with `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,1
        LD B,4          ; the exponent: four passes
loop:   ADD A,A         ; multiply by the base, 2
        DJNZ loop
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; 2 to the power 4 = 16
        HALT`,
        prints: '16',
      },
      { type: 'tip', text: 'To multiply A by 3, copy A to C, double A, then add C.' },
    ],
    task: ['B holds a number from 1 to 5.', 'Start A at 1.', 'Multiply A by 3, B times.'],
    starterCode: startWith('B contains the exponent, from 1 to 5'),
    hints: hints(
      ['Start A at 1. The loop needs one pass for each count in B, and each pass multiplies A by the base, 3.', 'To multiply A by 3, copy it to C, double A, then add C.'],
      'A loop of B passes, each one multiplying A by 3.',
      `        ORG 0x8000
        LD A,1
loop:   LD C,A          ; keep a copy of the answer so far
        ADD A,A         ; x2
        ADD A,C         ; x3: one pass has multiplied by the base
        DJNZ loop
        HALT`,
    ),
    tests: [
      { name: '3^1', setup: { registers: { B: 1 } }, expect: { registers: { A: 3 } } },
      { name: '3^2', setup: { registers: { B: 2 } }, expect: { registers: { A: 9 } } },
      { name: '3^4', setup: { registers: { B: 4 } }, expect: { registers: { A: 81 } } },
      { name: '3^5', setup: { registers: { B: 5 } }, expect: { registers: { A: 243 } } },
    ],
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'A loop can sit inside another loop.',
    content: [
      { type: 'text', text: 'The inner loop finishes all its repeats for each repeat of the outer one. This draws rows of stars.' },
      { type: 'text', text: '1. Put the number of rows in C.\n2. Label the start of a row and load B with its length.\n3. Print one star and repeat with `DJNZ`.\n4. Print character 13 to end the row.\n5. Count the row with `DEC C` and jump back with `JR NZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,2          ; 2 rows
row:    LD B,3          ; 3 stars in each row
col:    LD A,'*'
        RST 0x10
        DJNZ col        ; inner loop
        LD A,13
        RST 0x10        ; end of the row
        DEC C
        JR NZ,row       ; outer loop
        HALT`,
        prints: '***\n***\n',
      },
      { type: 'tip', text: 'Load B inside the outer loop, because `DJNZ` leaves it at 0 after each row.' },
    ],
    task: ['Print four rows of five stars.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; RST 0x10 prints the character in A
        ; newline: LD A,13 / RST 0x10

        HALT
`,
    hints: hints(
      ['Use the loops from the example. Only the two numbers change.', 'C counts the rows and B counts the stars in one row.'],
      'The example with 4 rows of 5.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,4          ; rows
row:    LD B,5          ; stars in each row
col:    LD A,'*'
        RST 0x10
        DJNZ col
        LD A,13
        RST 0x10
        DEC C
        JR NZ,row
        HALT`,
    ),
    tests: [
      {"name": "four rows of five", "expect": {"output": "*****\n*****\n*****\n*****"}},
    ],
  },
]
