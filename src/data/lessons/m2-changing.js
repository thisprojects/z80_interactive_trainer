import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Changing values',
    intro: '`ADD` adds a number or a register to A.',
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
    intro: '`SUB` takes a number or a register away from A.',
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
    intro: '`INC` adds one and `DEC` takes one away.',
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
      { type: 'text', text: '1. Put the number in a register.\n2. Double it with `SLA A`.\n3. Halve it with `SRL A`, which drops any remainder.\n4. Repeat to double or halve again.' },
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
    title: 'Changing bits with masks',
    module: 'Changing values',
    intro: '`AND`, `OR` and `XOR` change chosen bits of A.',
    content: [
      { type: 'text', text: 'A mask is a number whose 1 bits pick out the bits you want to change.' },
      { type: 'text', text: '1. Put the byte in A.\n2. Keep only the picked bits with `AND`.\n3. Turn the picked bits on with `OR`.\n4. Flip the picked bits with `XOR`.\n5. Flip every bit with `CPL`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,%11001010
        AND %00001111   ; keep the low 4 bits:  00001010
        OR  %10000000   ; switch bit 7 on:      10001010
        XOR %00000010   ; toggle bit 1:         10001000
        CPL             ; flip everything:      01110111
        HALT`,
      },
      { type: 'tip', text: '`XOR A` sets A to 0. You will often see it used that way.' },
    ],
    task: ['Keep only the low four bits of A.', 'Then turn bit 7 on.', 'Then flip every bit.'],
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
