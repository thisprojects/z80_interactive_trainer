import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Changing values',
    intro: '`ADD` ("add") adds a number or a register to A.',
    content: [
      { type: 'text', text: 'Most sums happen in register A. The answer replaces the old value of A.' },
      { type: 'text', text: '1. Put the first number in A with `LD`.\n2. Add the second with `ADD A,B` or `ADD A,8`.\n3. Read the answer from A.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,20
        LD B,22
        ADD A,B         ; A = 20 + 22 = 42
        ADD A,8         ; A = 42 + 8 = 50
        HALT`,
      },
    ],
    task: ['Registers A and B hold numbers.', 'Add B to A, then add 10 more.'],
    starterCode: startWith('A and B contain numbers'),
    hints: hints(
      ['ADD A,B adds B to A.', 'A second ADD can add a plain number.'],
      'One ADD with a register, one with a number.',
      `        ORG 0x8000
        ADD A,B         ; A = A + B
        ADD A,10        ; A = A + 10
        HALT`,
    ),
    tests: [
      { name: '3 + 4 + 10', setup: { registers: { A: 3, B: 4 } }, expect: { registers: { A: 17 } } },
      { name: '100 + 55 + 10', setup: { registers: { A: 100, B: 55 } }, expect: { registers: { A: 165 } } },
      { name: '0 + 0 + 10', setup: { registers: { A: 0, B: 0 } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'subtracting',
    title: 'Subtracting numbers',
    module: 'Changing values',
    intro: '`SUB` ("subtract") takes a number or a register away from A.',
    content: [
      { type: 'text', text: 'Like adding, this happens in register A. You write only the value to take away.' },
      { type: 'text', text: '1. Put the starting number in A with `LD`.\n2. Take away with `SUB B` or `SUB 2`.\n3. Read the answer from A.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,50
        LD B,8
        SUB B           ; A = 50 - 8 = 42
        SUB 2           ; A = 42 - 2 = 40
        HALT`,
      },
      { type: 'tip', text: 'If the answer would be below 0, the byte wraps round to the top. For example, 0 minus 1 gives 255.' },
    ],
    task: ['Take B away from A.', 'Then take away 1 more.'],
    starterCode: startWith('A and B contain numbers, A > B'),
    hints: hints(
      ['SUB B subtracts register B from A.', 'A second SUB takes away the extra 1.'],
      'One SUB with a register and one with a number.',
      `        ORG 0x8000
        SUB B           ; A = A - B
        SUB 1           ; A = A - 1
        HALT`,
    ),
    tests: [
      { name: '10 - 3 - 1', setup: { registers: { A: 10, B: 3 } }, expect: { registers: { A: 6 } } },
      { name: '50 - 49 - 1', setup: { registers: { A: 50, B: 49 } }, expect: { registers: { A: 0 } } },
      { name: '200 - 100 - 1', setup: { registers: { A: 200, B: 100 } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'inc-dec',
    title: 'Adding and taking away one',
    module: 'Changing values',
    intro: '`INC` ("increment") adds one and `DEC` ("decrement") takes one away.',
    content: [
      { type: 'text', text: 'Counting by one is very common. These work on any register, not only A.' },
      { type: 'text', text: '1. Choose the register.\n2. Use `INC B` to add 1.\n3. Use `DEC B` to take away 1.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,5
        INC B           ; B = 6
        INC B           ; B = 7
        DEC B           ; B = 6
        HALT`,
      },
      { type: 'tip', text: 'These change the register itself. Copy it first if you still need the old value.' },
    ],
    task: ['Register B holds a number.', 'Put B + 1 in C and B - 1 in D.', 'Keep B unchanged.'],
    starterCode: startWith('B contains a number from 1 to 254'),
    hints: hints(
      ['INC and DEC change the register in place, so copy B first.', 'Copy B into C and into D, then change the copies.'],
      'Copy first, then adjust each copy.',
      `        ORG 0x8000
        LD C,B
        INC C           ; C = B + 1
        LD D,B
        DEC D           ; D = B - 1
        HALT`,
    ),
    tests: [
      { name: 'B = 5', setup: { registers: { B: 5 } }, expect: { registers: { B: 5, C: 6, D: 4 } } },
      { name: 'B = 100', setup: { registers: { B: 100 } }, expect: { registers: { B: 100, C: 101, D: 99 } } },
    ],
  },
  {
    id: 'doubling-halving',
    title: 'Doubling and halving',
    module: 'Changing values',
    intro: 'Shifting the bits of a register doubles or halves it.',
    content: [
      { type: 'text', text: 'The Z80 has no multiply or divide instruction. In binary, moving every bit one place left doubles a number.' },
      { type: 'text', text: '1. Put the number in a register.\n2. Double it with `SLA A` ("shift left arithmetic").\n3. Halve it with `SRL A` ("shift right logical"), which drops any remainder.\n4. Repeat to double or halve again.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,5
        SLA A           ; 10
        SLA A           ; 20
        SRL A           ; 10
        HALT`,
      },
    ],
    task: ['Register A holds a number from 0 to 31.', 'Multiply it by 8.'],
    starterCode: `        ORG 0x8000

        ; A contains a number from 0 to 31

        HALT
`,
    hints: hints(
      ['Each SLA doubles the number.', '8 is 2 x 2 x 2, so you need three shifts.'],
      'Three left shifts.',
      `        ORG 0x8000
        SLA A           ; x2
        SLA A           ; x4
        SLA A           ; x8
        HALT`,
    ),
    tests: [
      {"name": "A = 5", "setup": {"registers": {"A": 5}}, "expect": {"registers": {"A": 40}}},
      {"name": "A = 31", "setup": {"registers": {"A": 31}}, "expect": {"registers": {"A": 248}}},
      {"name": "A = 0", "setup": {"registers": {"A": 0}}, "expect": {"registers": {"A": 0}}},
    ],
  },
  {
    id: 'masks',
    title: 'Keeping bits with a mask',
    module: 'Changing values',
    intro: '`AND` ("logical AND") is an instruction that compares the bits in two binary numbers, A and a mask. It keeps only the bits you want.',
    content: [
      { type: 'text', text: 'A byte is 8 bits, and each bit is 0 or 1. They are numbered 7 on the left down to 0 on the right. A bit that is 1 is called on, and a bit that is 0 is called off.' },
      {
        type: 'table',
        head: ['Bit', '7', '6', '5', '4', '3', '2', '1', '0'],
        rows: [
          ['Worth', '`128`', '`64`', '`32`', '`16`', '`8`', '`4`', '`2`', '`1`'],
          ['Byte', '`1`', '`1`', '`0`', '`0`', '`1`', '`0`', '`1`', '`0`'],
        ],
      },
      { type: 'text', text: 'The byte in the table is `%11001010`. Add up what the on bits are worth: `128 + 64 + 8 + 2 = 202`.' },
      { type: 'text', text: 'Sometimes you want only some of the bits. For that you use a mask: a second number that says which bits to keep. A 1 in the mask means keep, and a 0 means switch off.' },
      { type: 'text', text: 'The `AND` instruction lines up A and the mask, one bit above the other. A result bit is 1 only if both bits are 1. The answer goes back into A.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`1 1 0 0 1 0 1 0`', '`202`'],
          ['Mask', '`0 0 0 0 1 1 1 1`', '`15`'],
          ['New A', '`0 0 0 0 1 0 1 0`', '`10`'],
        ],
      },
      { type: 'text', text: 'Bits 7 to 4 are now off, because the mask has 0 there. Bits 3 to 0 are unchanged. These two halves are called the high four bits and the low four bits.' },
      { type: 'text', text: 'To use a mask:\n1. Put the byte in A.\n2. Write the mask in binary, with a 1 under each bit you want to keep.\n3. Run `AND` with the mask.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,%11001010  ; the byte to change
        AND %00001111   ; A = %00001010
        HALT`,
        caption: 'The same sum as the table above.',
      },
    ],
    task: ['Register A holds a byte.', 'Keep its high four bits (bits 7 to 4) and switch off the rest.'],
    starterCode: '        ORG 0x8000\n\n        ; A contains a byte\n\n        HALT\n',
    hints: hints(
      ['Write a mask with a 1 under each bit you want to keep.', 'The mask has four ones on the left and four zeros on the right.'],
      'One AND with the right mask.',
      `        ORG 0x8000
        AND %11110000   ; keep bits 7 to 4
        HALT`,
    ),
    tests: [
      { name: 'A = 0xA5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0xa0 } } },
      { name: 'A = 0xFF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0xf0 } } },
      { name: 'A = 0x0F', setup: { registers: { A: 0x0f } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'setting-flipping-bits',
    title: 'Setting and flipping bits',
    module: 'Changing values',
    intro: '`OR` ("logical OR") switches chosen bits on. `XOR` ("exclusive OR") and `CPL` ("complement") flip bits.',
    content: [
      { type: 'text', text: '`AND` can only switch bits off. To flip a bit means to turn 0 into 1, or 1 into 0.' },
      { type: 'text', text: '`OR` and `XOR` leave a bit alone where the mask has 0. They differ when the mask has 1 and the bit is already on.' },
      { type: 'text', text: '`OR` switches bits on. A result bit is 1 if either bit is 1, or both.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`0 0 0 0 1 0 1 0`', '`10`'],
          ['`OR` mask', '`1 0 0 0 0 0 1 0`', '`130`'],
          ['New A', '`1 0 0 0 1 0 1 0`', '`138`'],
        ],
      },
      { type: 'text', text: '`XOR` flips bits. A result bit is 1 only if the two bits are different.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`0 0 0 0 1 0 1 0`', '`10`'],
          ['`XOR` mask', '`1 0 0 0 0 0 1 0`', '`130`'],
          ['New A', '`1 0 0 0 1 0 0 0`', '`136`'],
        ],
      },
      { type: 'text', text: 'Both tables start the same. Bit 7 was off, so both turn it on. Bit 1 was on, so `OR` keeps it on and `XOR` turns it off.' },
      { type: 'text', text: '`CPL` flips all 8 bits of A, so it needs no mask.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`1 0 0 0 1 0 0 0`', '`136`'],
          ['New A', '`0 1 1 1 0 1 1 1`', '`119`'],
        ],
      },
      { type: 'text', text: 'To change bits:\n1. Put the byte in A.\n2. Write a mask with a 1 under each bit to change.\n3. Use `OR` to switch those bits on, or `XOR` to flip them.\n4. Use `CPL` to flip every bit.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,%00001010
        OR  %10000010   ; A = %10001010
        LD A,%00001010  ; start again
        XOR %10000010   ; A = %10001000
        CPL             ; A = %01110111
        HALT`,
        caption: 'The same steps as the three tables above.',
      },
      { type: 'tip', text: '`XOR A` uses A as its own mask. Every 1 in A meets a 1 and flips to 0, so A becomes 0. You will often see it used that way.' },
    ],
    task: ['Use `AND` to keep the low four bits of A.', 'Then turn bit 7 on.', 'Then flip every bit.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['A mask of %00001111 with AND keeps the low four bits.', 'OR with %10000000 switches bit 7 on. CPL flips all the bits.'],
      'AND, then OR, then CPL.',
      `        ORG 0x8000
        AND %00001111   ; keep the low four bits
        OR  %10000000   ; bit 7 on
        CPL             ; flip every bit
        HALT`,
    ),
    tests: [
      { name: 'A = 0xA5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0x7a } } },
      { name: 'A = 0xFF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0x70 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x7f } } },
    ],
  },
]
