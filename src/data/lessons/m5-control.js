import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'jumps',
    title: 'Labels and jumps',
    module: 'Control flow',
    intro: 'Instructions normally run top to bottom. A jump sends the processor somewhere else.',
    content: [
      { type: 'text', text: 'A label is a name for a place in your program, written at the start of a line with a colon: `skip:`. A jump instruction moves the processor to a label instead of the next line.\n`JP label` ("jump") can reach anywhere. `JR label` ("jump relative") is one byte shorter, but only reaches about 128 bytes either way. That is plenty for most loops and decisions. Shorter is not always faster: a `JR` that jumps takes slightly longer than a `JP`.' },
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
    task: ['Without moving any lines, add jumps so that the line at three runs first, then one, then two, then the program stops.', 'A must end as 13.'],
    starterCode: `        ORG 0x8000
        ; add a jump here
one:    ADD A,A
two:    ADD A,3
        ; and here
three:  LD A,5
        ; and here
done:   HALT
`,
    hints: hints(
      ['You need three jumps: to three at the start, to done after two, and back to one after three.', 'JR label goes to the line with that label. Lines with no jump between them run in order.'],
      'Jump to three, back to one, and finally to done.',
      `        ORG 0x8000
        JR three
one:    ADD A,A
two:    ADD A,3
        JR done
three:  LD A,5
        JR one
done:   HALT`,
    ),
    tests: [{ name: 'runs in the order three, one, two', expect: { registers: { A: 13 } } }],
  },
  {
    id: 'if-equal',
    title: 'Flags, compare and if',
    module: 'Control flow',
    intro: 'The flags record what the last instruction produced. `CP` ("compare") sets them for a comparison and `JR Z` or `JR NZ` acts on them.',
    content: [
      { type: 'text', text: 'Most arithmetic instructions leave behind a few one-bit flags. The Zero flag (Z) is set when the result was 0. `CP x` ("compare") works out `A - x` only to set the flags, then throws the answer away, so A is not changed. After `CP`, Z is set if A equals x.' },
      { type: 'text', text: '`JR Z,label` jumps only if Z is set, and `JR NZ,label` jumps only if it is clear. To run some code only when a condition is true, jump over it when the condition is false:' },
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
      { type: 'text', text: '`JR C,label` jumps if A was less, `JR NC,label` if it was not. For an if/else, jump over one branch to reach the other, and end the first branch with a `JR` that skips the second:' },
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
      { type: 'text', text: 'Bit 7 is special for signed numbers: it is 1 exactly when the number is negative.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-5
        BIT 7,A         ; is the top bit set?
        JR Z,done       ; zero flag set: bit 7 is 0, so skip
        LD A,'-'
        RST 0x10        ; prints -
done:   HALT`,
        prints: '-',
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
    id: 'overflow',
    title: 'Signed numbers and overflow',
    module: 'Control flow',
    intro: 'Read a byte as -128 to 127 and the Carry flag no longer says when an answer is wrong. The P/V flag does.',
    content: [
      { type: 'text', text: 'Add 100 and 100. As unsigned bytes the answer, 200, fits, so Carry stays clear. But 200 is the same pattern of bits as -56, so as signed numbers the answer is wrong. This is called overflow, and after `ADD` or `SUB` the P/V flag reports it. P/V stands for parity/overflow: one flag with more than one job.' },
      { type: 'text', text: '`JP PE,label` jumps if there was overflow and `JP PO,label` jumps if there was none. These two conditions work with `JP` but not with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,100
        ADD A,100       ; signed, the answer does not fit
        JP PE,bad       ; P/V set: overflow
        LD A,'Y'
        JR show
bad:    LD A,'N'
show:   RST 0x10        ; prints N
        HALT`,
        prints: 'N',
      },
      { type: 'tip', text: 'After logic instructions such as `OR A` the same flag means something else: parity. You will meet that soon.' },
    ],
    task: ['A and B hold signed numbers from -128 to 127.', 'Add B to A, leaving the answer in A. Set C to 1 if the signed answer is wrong, or 0 if it is right.'],
    starterCode: startWith('A and B contain signed numbers'),
    hints: hints(
      ['Load C with 0 first, then do the ADD.', 'JP PO jumps when there was no overflow, so use it to skip the line that sets C to 1.'],
      'Assume it is right, and change C only on overflow.',
      `        ORG 0x8000
        LD C,0
        ADD A,B
        JP PO,done      ; no overflow
        LD C,1
done:   HALT`,
    ),
    tests: [
      { name: '5 + 3', setup: { registers: { A: 5, B: 3 } }, expect: { registers: { A: 8, C: 0 } } },
      { name: '100 + 100', setup: { registers: { A: 100, B: 100 } }, expect: { registers: { A: 200, C: 1 } } },
      { name: '-100 + -100', setup: { registers: { A: 156, B: 156 } }, expect: { registers: { A: 56, C: 1 } } },
      { name: '100 + -100', setup: { registers: { A: 100, B: 156 } }, expect: { registers: { A: 0, C: 0 } } },
    ],
  },
  {
    id: 'signed-overflow',
    title: 'Comparing signed numbers',
    module: 'Control flow',
    intro: 'Is one signed number less than another? Subtract, and see whether the answer is negative.',
    content: [
      { type: 'text', text: 'To find out whether A is less than B, subtract B from A and see whether the answer is negative. For example, 3 - 5 = -2, which is negative, so 3 is less than 5.' },
      { type: 'text', text: 'After `SUB`, `JP M,label` jumps if the answer was negative (M for "minus"), and `JP P,label` jumps if it was zero or positive (P for "plus"). Like `JP PE`, these work with `JP` but not with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-3
        SUB 5           ; -3 - 5 = -8
        JP M,less       ; negative, so -3 is less than 5
        LD A,'N'
        JR show
less:   LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT`,
        prints: 'Y',
      },
      { type: 'text', text: 'Why not use `JR C`, as for unsigned numbers? Carry compares bytes as unsigned numbers. It reads -3 as 253, so it would say -3 is bigger than 5.' },
      { type: 'text', text: 'There is one catch. If the true answer does not fit between -128 and 127, the subtraction overflows and the sign comes out backwards. -100 - 100 should be -200, but the byte left behind is 56, which looks positive. So check for overflow with `JP PO`, and if there was some, use `XOR 0x80` to flip bit 7 and put the sign right.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-100
        SUB 100         ; overflows: A = 56, which looks positive
        JP PO,sign_ok   ; no overflow: leave the sign alone
        XOR 0x80        ; overflow: flip the sign
sign_ok:
        JP M,less
        LD A,'N'
        JR show
less:   LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT`,
        prints: 'Y',
      },
    ],
    task: ['A and B hold signed numbers from -128 to 127. C is 0 to start with.', 'If A is less than B, put 1 in C. Otherwise leave C alone.'],
    starterCode: startWith('C starts at 0, A and B contain signed numbers'),
    hints: hints(
      ['CP B followed by JR C compares unsigned numbers, which is wrong for negative ones.', 'Subtract B from A, then use JP PO to skip the correction. If there was overflow, XOR 0x80 turns the sign round.', 'After that, JP P means A was not less than B.'],
      'Subtract, correct the sign if there was overflow, then test it.',
      `        ORG 0x8000
        SUB B
        JP PO,sign_ok   ; no overflow: the sign is right
        XOR 0x80        ; overflow: flip the sign
sign_ok:
        JP P,done       ; plus: A was not less than B
        LD C,1
done:   HALT`,
    ),
    tests: [
      { name: '5 < 10', setup: { registers: { C: 0, A: 5, B: 10 } }, expect: { registers: { C: 1 } } },
      { name: '-5 < 3', setup: { registers: { C: 0, A: 251, B: 3 } }, expect: { registers: { C: 1 } } },
      { name: '3 is not below -5', setup: { registers: { C: 0, A: 3, B: 251 } }, expect: { registers: { C: 0 } } },
      { name: '-100 < 100', setup: { registers: { C: 0, A: 156, B: 100 } }, expect: { registers: { C: 1 } } },
      { name: '100 is not below -100', setup: { registers: { C: 0, A: 100, B: 156 } }, expect: { registers: { C: 0 } } },
      { name: 'equal', setup: { registers: { C: 0, A: 7, B: 7 } }, expect: { registers: { C: 0 } } },
    ],
  },
  {
    id: 'sign-extend',
    title: 'Widening a signed byte: SBC A,A',
    module: 'Control flow',
    intro: 'A signed byte needs care when you turn it into a 16-bit number.',
    content: [
      { type: 'text', text: 'The byte for -5 is 251. Put it in L with H = 0 and HL holds 251, not -5. As a 16-bit number -5 is `0xFFFB`: the high byte must be 255 for a negative number and 0 for a positive one. Filling the high byte this way is called sign extension.' },
      { type: 'text', text: '`SBC A,x` subtracts `x` and also the Carry flag from A. `SBC A,A` is A minus A minus Carry, so it leaves 0 if Carry was clear and 255 if it was set. `RLA` first puts the sign bit (bit 7) into Carry.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,-5         ; 251
        LD L,A          ; low byte of the answer
        RLA             ; the sign bit goes into Carry
        SBC A,A         ; 0 if positive, 255 if negative
        LD H,A          ; HL = 0xFFFB, which is -5
        HALT`,
      },
      { type: 'tip', text: '`SBC A,A` works for any flag you can get into Carry. It is the usual way to make a byte that is all ones or all zeros.' },
    ],
    task: ['HL holds a 16-bit number and B a signed byte.', 'Add B to HL, so that a negative B makes HL smaller.'],
    starterCode: startWith('HL holds a number, B a signed byte'),
    hints: hints(
      ['ADD HL,DE needs B widened to 16 bits in DE first.', 'E is B. Make D from the sign bit of B with RLA and SBC A,A.'],
      'Widen B into DE, then add.',
      `        ORG 0x8000
        LD E,B
        LD A,B
        RLA             ; sign bit into Carry
        SBC A,A         ; 0 or 255
        LD D,A
        ADD HL,DE
        HALT`,
    ),
    tests: [[1000, 5, 1005], [1000, 251, 995], [100, 128, 65508], [300, 127, 427]].map(([hl, b, sum]) => ({
      name: `${hl} and byte ${b}`,
      setup: { registers: { HL: hl, BC: b << 8 } },
      expect: { registers: { HL: sum } },
    })),
  },
  {
    id: 'parity',
    title: 'Parity: an even or odd number of 1 bits',
    module: 'Control flow',
    intro: 'After a logic instruction the P/V flag says whether the number of 1 bits is even.',
    content: [
      { type: 'text', text: 'After `AND`, `OR` or `XOR` the P/V flag is set when the result has an even number of 1 bits. `JP PE` ("parity even") jumps then, and `JP PO` ("parity odd") jumps when the count is odd. `OR A` tests A without changing it.' },
      { type: 'text', text: 'Data sent over a noisy line often uses this. The character takes 7 bits and the sender sets the top bit when needed, so that every byte has an even number of 1s. A byte that arrives with an odd number was damaged.' },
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
