import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'jumps',
    title: 'Labels and jumps',
    module: 'Control flow',
    intro: 'Instructions normally run top to bottom. A jump sends the processor somewhere else.',
    content: [
      { type: 'text', text: 'A label names a place in your program, such as `skip:`. A jump moves the processor there.\n`JP label` can reach anywhere. `JR label` ("jump relative") is one byte shorter but only reaches about 128 bytes. A taken `JR` is slightly slower than `JP`.' },
      { type: 'text', text: 'To skip some instructions:\n1. Put a label on the line where you want to carry on.\n2. Before the lines to skip, write `JR` or `JP` and that label.' },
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
      { type: 'tip', text: 'Every decision and every loop in assembly is built from labels and jumps. The next lessons add a condition to the jump, so it happens only sometimes.' },
    ],
    task: ['Add one jump so that `LD A,99` never runs.', 'A must end as 5.'],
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
    title: 'Flags, compare and if',
    module: 'Control flow',
    intro: 'The flags record what the last instruction produced. `CP` ("compare") sets them for a comparison and `JR Z` or `JR NZ` acts on them.',
    content: [
      { type: 'text', text: 'Most arithmetic instructions leave behind a few one-bit flags. The Zero flag (Z) is set when the result was 0. `CP x` ("compare") works out `A - x` only to set the flags, then throws the answer away, so A is not changed. After `CP`, Z is set if A equals x.' },
      { type: 'text', text: '`JR Z,label` jumps only if Z is set, and `JR NZ,label` only if it is clear.' },
      { type: 'text', text: 'To run code only if A equals a value:\n1. Compare with `CP`.\n2. Jump over the code with `JR NZ,skip` if they differ.\n3. Write the code to run.\n4. Put the label `skip:` after it.' },
      { type: 'compare', high: 'if a == 5:\n    b = 1', z80: 'CP 5\nJR NZ,skip\nLD B,1\nskip:' },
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
      { type: 'text', text: '`CP` accepts the same operands as `ADD` and `SUB`: a number, a register, or `(HL)` to compare with the byte in memory that HL points at.' },
      { type: 'tip', text: 'Test for the opposite of what you want, then jump over the body. "If A is 5, do X" becomes "if A is not 5, skip X".' },
    ],
    task: ['Register B is 0 to start with.', 'If A equals 10, set B to 1. Otherwise leave B alone.'],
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
    title: 'If / else and less-than',
    module: 'Control flow',
    intro: 'After `CP` the Carry flag says whether A was smaller. Use it for less-than and greater-than, and for two-way choices.',
    content: [
      { type: 'text', text: 'The Carry flag (C) is set by `CP x` when A is less than x. Put together with Zero, a compare answers every question:' },
      {
        type: 'table',
        head: ['After CP x', 'Z', 'C'],
        rows: [['A = x', 'set', 'clear'], ['A < x', 'clear', 'set'], ['A > x', 'clear', 'clear']],
      },
      { type: 'text', text: '`JR C,label` jumps if A was less, and `JR NC,label` if it was not.' },
      { type: 'text', text: 'To choose between two branches:\n1. Compare with `CP`.\n2. Jump to the first branch with `JR C` if A is smaller.\n3. Write the other branch next, and end it with `JR`.\n4. Write the first branch under its label.\n5. Put the second label after both.' },
      { type: 'compare', high: 'if a < 50:\n    show("S")\nelse:\n    show("B")', z80: 'CP 50\nJR C,small\n; else branch\nJR done\nsmall: ; then branch\ndone:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,20
        CP 50           ; compare with 50
        JR C,small      ; carry set: A < 50
        LD A,'B'        ; else: big
        JR show
small:  LD A,'S'        ; then: small
show:   RST 0x10        ; prints S
        HALT`,
        prints: 'S',
      },
    ],
    task: ['If A is less than 100, put 1 in register B.', 'Otherwise (100 or more) put 2 in B.'],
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
    id: 'testing-bits',
    title: 'Testing a bit',
    module: 'Control flow',
    intro: '`BIT` tests one bit and sets the Zero flag, so a decision can depend on a single bit.',
    content: [
      { type: 'text', text: '`BIT b,r` looks at bit `b` of a register without changing it. If the bit is 0, the Zero flag is set. If the bit is 1, Zero is clear. So `JR Z` jumps when the bit is off. This is how programs read flags and switches stored in a byte.' },
      { type: 'text', text: 'Bit 7 is the top bit of a byte, worth 128. It is 1 for every value from 128 to 255, and 0 for every value below that.' },
      { type: 'text', text: 'To act only if a bit is on:\n1. Test it with `BIT b,r`.\n2. Jump past the code with `JR Z` if the bit is off.\n3. Write the code to run.\n4. Put the label after it.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,200        ; %11001000
        BIT 7,A         ; is the top bit set?
        JR Z,done       ; zero flag set: bit 7 is 0, so skip
        LD A,'*'
        RST 0x10        ; prints *
done:   HALT`,
        prints: '*',
      },
      { type: 'tip', text: '`LD` does not change flags, so you can load a result into a register between the `BIT` and the jump if you need to.' },
    ],
    task: ['Register B is 0 to start with.', 'If bit 7 of A is set, put 1 in B. Otherwise leave B alone.'],
    starterCode: startWith('B starts at 0, A contains a byte'),
    hints: hints(
      ['BIT 7,A sets the Zero flag when the bit is clear.', 'Jump over the load when Zero is set.'],
      'Test the bit, skip when it is clear, set B.',
      `        ORG 0x8000
        BIT 7,A         ; Z is set if bit 7 is 0
        JR Z,done
        LD B,1
done:   HALT`,
    ),
    tests: [
      { name: 'A = 0x80', setup: { registers: { B: 0, A: 0x80 } }, expect: { registers: { B: 1 } } },
      { name: 'A = 0x7F', setup: { registers: { B: 0, A: 0x7f } }, expect: { registers: { B: 0 } } },
      { name: 'A = 0xFF', setup: { registers: { B: 0, A: 0xff } }, expect: { registers: { B: 1 } } },
      { name: 'A = 0', setup: { registers: { B: 0, A: 0 } }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'ranges',
    title: 'Combining conditions: and, or',
    module: 'Control flow',
    intro: 'Chain several tests: all must pass for "and", any one is enough for "or".',
    content: [
      { type: 'text', text: '`CP` leaves A unchanged, so you can test the same value again straight away. For "and", every test is a gate that sends you past the body if it fails. For "or", any test that succeeds sends you straight to the body.' },
      { type: 'text', text: 'To run code if A matches either of two values:\n1. Compare the first with `CP`, then `JR Z,yes`.\n2. Compare the second with `CP`.\n3. Skip the code with `JR NZ,no`.\n4. Put `yes:` before the code and `no:` after it.' },
      { type: 'compare', high: 'if a == 3 or a == 5:\n    show("Y")', z80: 'CP 3\nJR Z,yes\nCP 5\nJR NZ,no\nyes: ; body\nno:' },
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
      { type: 'tip', text: 'An "and" such as `low <= A <= high` is two tests. Compare against low and bail out if A is smaller. Then compare against high + 1 and bail out if A is not smaller.' },
    ],
    task: ['Register B is 0 to start with.', 'If A is from 10 to 20 inclusive, put 1 in B. Otherwise leave B alone.'],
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
    id: 'parity',
    title: 'Parity: an even or odd number of 1 bits',
    module: 'Control flow',
    intro: 'After a logic instruction the P/V flag says whether the number of 1 bits is even.',
    content: [
      { type: 'text', text: 'P/V is another flag. After `AND`, `OR` or `XOR` it is set when the result has an even number of 1 bits. `JP PE` ("parity even") jumps then, and `JP PO` ("parity odd") jumps when the count is odd. These two work with `JP` but not with `JR`. `OR A` tests A without changing it.' },
      { type: 'text', text: 'Data sent over a noisy line often uses this. The character takes 7 bits and the sender sets the top bit when needed, so that every byte has an even number of 1s. A byte that arrives with an odd number was damaged.' },
      { type: 'text', text: 'To check the parity of a byte:\n1. Put the byte in A.\n2. Set the flags with `OR A`.\n3. Use `JP PE` for an even count, or `JP PO` for an odd one.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,0x43       ; three 1 bits
        OR A            ; set the flags from A
        JP PE,even
        LD A,'O'
        JR show
even:   LD A,'E'
show:   RST 0x10
        HALT`,
        prints: 'O',
      },
    ],
    task: ['Register A holds a byte that was sent with even parity. Set B to 1 if it arrived intact (an even number of 1 bits) and to 0 if not.'],
    starterCode: startWith('A holds a received byte'),
    hints: hints(
      ['Set the flags from A, then choose with a parity jump.', 'Load B with 0 first, then OR A and JP PO past the line that makes B 1.'],
      'Assume damaged, and change the answer only when parity is even.',
      `        ORG 0x8000
        LD B,0
        OR A            ; P/V = parity of A
        JP PO,done      ; odd: leave B at 0
        LD B,1
done:   HALT`,
    ),
    tests: [
      { name: '0xC3 is even', setup: { registers: { A: 0xc3 } }, expect: { registers: { B: 1 } } },
      { name: '0x43 is odd', setup: { registers: { A: 0x43 } }, expect: { registers: { B: 0 } } },
      { name: '0 is even', setup: { registers: { A: 0 } }, expect: { registers: { B: 1 } } },
    ],
  },
]
