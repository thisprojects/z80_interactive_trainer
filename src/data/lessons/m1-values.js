import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'registers-and-ld',
    title: 'Registers and LD',
    module: 'Values and variables',
    intro: 'A register is a small box inside the processor that holds a number. `LD` ("load") puts a number in one.',
    content: [
      { type: 'text', text: 'The registers you will use are `A B C D E H L`. Each holds a whole number from 0 to 255, because it is made of 8 bits.' },
      { type: 'text', text: '1. Write `LD`.\n2. Name the register, such as `B`.\n3. Add a comma and the number, such as `LD B,7`.\n4. End the program with `HALT` ("halt").' },
      {
        type: 'code',
        code: `        ORG 0x8000      ; where the program is placed in memory
        LD B,7          ; B = 7
        LD C,200        ; C = 200
        HALT            ; stop the processor`,
        caption: 'Anything after a `;` is a comment for humans. Every program starts with `ORG 0x8000` ("origin", where the program sits in memory) and ends with `HALT` (stop the processor).',
      },
      { type: 'tip', text: 'Every program starts with `ORG 0x8000`, which says where it goes in memory. `HALT` stops the processor. Anything after `;` is a comment.' },
    ],
    task: ['Make register A hold 42.', 'Make register D hold 9.'],
    starterCode: START,
    hints: hints(
      ['Each register needs its own LD instruction: LD destination,value.', 'The order of the two instructions does not matter.'],
      'One LD per register.',
      `        ORG 0x8000
        LD A,42         ; A = 42
        LD D,9          ; D = 9
        HALT`,
    ),
    tests: [{ name: 'A = 42 and D = 9', expect: { registers: { A: 42, D: 9 } } }],
  },
  {
    id: 'copying-registers',
    title: 'Copying between registers',
    module: 'Values and variables',
    intro: '`LD` can also copy one register into another.',
    content: [
      { type: 'text', text: 'You copy a value when you need it in a second place.' },
      { type: 'text', text: '1. Load the first register with a number.\n2. Write `LD` and the register that receives the copy.\n3. Add a comma and the register to copy from, as in `LD C,B`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,10         ; A = 10
        LD B,A          ; B = A, so B = 10
        LD C,B          ; C = B, so C = 10
        HALT            ; A, B and C all hold 10`,
      },
      { type: 'tip', text: 'It is a copy, not a move. The register you copy from keeps its value.' },
      { type: 'tip', text: 'The tests start with leftover values in the registers. Set every register your program relies on.' },
    ],
    task: ['Register B already holds a number.', 'Copy it into C and into D.'],
    starterCode: startWith('B already contains a value'),
    hints: hints(
      ['You need two copies, so two LD instructions.', 'Copy from B each time. B is never changed by being copied.'],
      'Two copies, both taken from B.',
      `        ORG 0x8000
        LD C,B          ; C = B
        LD D,B          ; D = B
        HALT`,
    ),
    tests: [
      { name: 'B = 7', setup: { registers: { B: 7 } }, expect: { registers: { B: 7, C: 7, D: 7 } } },
      { name: 'B = 200', setup: { registers: { B: 200 } }, expect: { registers: { B: 200, C: 200, D: 200 } } },
    ],
  },
  {
    id: 'number-forms',
    title: 'Ways to write a number',
    module: 'Values and variables',
    intro: 'You can write the same number in four ways.',
    content: [
      { type: 'text', text: 'Pick the form that is clearest to read. The processor stores the same byte each time. Each row of this table means 65.' },
      { type: 'text', text: '1. Write digits alone for decimal: `65`.\n2. Start with `0x` for hexadecimal: `0x41`.\n3. Start with `%` for binary: `%01000001`.\n4. Use single quotes for a character: `\'A\'`.' },
      {
        type: 'table',
        head: ['Form', 'How to mark it', 'Example: 65'],
        rows: [
          ['Decimal', 'nothing, just the digits', '65'],
          ['Hexadecimal', 'start with 0x or $, or end with h', '0x41   $41   41h'],
          ['Binary', 'start with %', '%01000001'],
          ['Character', 'one character in single quotes', "'A'"],
        ],
      },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,65         ; decimal
        LD B,0x41       ; hexadecimal
        LD C,%01000001  ; binary
        LD D,'A'        ; the character code for A
        HALT            ; all four hold 65`,
      },
    ],
    task: ['Put the hexadecimal number 7F in register A.', 'Put the binary number 10101010 in register B.', 'Put the character Q in register C.'],
    starterCode: START,
    hints: hints(
      ['A hexadecimal number starts with 0x (or $), a binary number with %, and a character goes in quotes.', 'You can write the number directly in the LD instruction in whichever form you like.'],
      'Three loads, each written in the form the task used.',
      `        ORG 0x8000
        LD A,0x7F       ; hexadecimal
        LD B,%10101010  ; binary
        LD C,'Q'        ; character
        HALT`,
    ),
    tests: [{ name: 'A = 0x7F, B = %10101010, C = "Q"', expect: { registers: { A: 0x7f, B: 0xaa, C: 0x51 } } }],
  },
  {
    id: 'memory',
    title: 'Variables in memory',
    module: 'Values and variables',
    intro: 'A variable is a named byte in memory.',
    content: [
      { type: 'text', text: 'There are only a few registers, so most values live in memory. A label is a name for a place. `DB` ("define byte") makes a byte with a starting value. Brackets mean "the byte at this place".' },
      { type: 'text', text: '1. Make the variable after `HALT`, such as `score: DB 10`.\n2. Read it with `LD A,(score)`.\n3. Put a new value in A.\n4. Store it with `LD (score),A`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,(score)    ; A = 10
        LD (copy),A     ; copy now holds 10
        LD A,25
        LD (score),A    ; score now holds 25
        HALT
score:  DB 10
copy:   DB 0`,
      },
      { type: 'tip', text: 'Put variables after `HALT`, so the processor never runs them as instructions. A byte in memory can only be read or written through A, or a pointer as you will see later.' },
    ],
    task: ['Make two variables after `HALT`: `lives` holding 3 and `saved` holding 0.', 'Copy `lives` into `saved`.', 'Then store 5 in `lives`.'],
    starterCode: startWith('make lives and saved with DB after HALT'),
    hints: hints(
      ['Each variable is a label, then DB, then the starting value.', 'Read lives into A and store it in saved. Then load 5 into A and store it in lives.'],
      'Copy first, then change lives.',
      `        ORG 0x8000
        LD A,(lives)
        LD (saved),A    ; keep the old value
        LD A,5
        LD (lives),A    ; the new value
        HALT
lives:  DB 3
saved:  DB 0`,
    ),
    tests: [
      { name: 'lives 3', expect: { memory: { lives: [5], saved: [3] } } },
      { name: 'lives 9', setup: { memory: { lives: [9] } }, expect: { memory: { lives: [5], saved: [9] } } },
    ],
  },
  {
    id: 'constants',
    title: 'Named constants',
    module: 'Values and variables',
    intro: 'A constant is a name for a number that never changes.',
    content: [
      { type: 'text', text: 'A name such as `LIVES` tells the reader what a number means. The assembler swaps the name for the number before the program runs.' },
      { type: 'text', text: '1. Write the name, then `EQU` ("equate"), then the number.\n2. Use the name wherever you would write the number.\n3. To change the value, edit the `EQU` line only.' },
      {
        type: 'code',
        code: `LIVES   EQU 3
        ORG 0x8000
        LD A,LIVES      ; A = 3
        LD B,LIVES+1    ; B = 4
        HALT`,
      },
      { type: 'tip', text: '`LIVES+1` is a sum that the assembler works out. The next lesson explains these.' },
    ],
    task: ['Make a constant `PRICE` equal to 25 and a constant `TAX` equal to 3.', 'Load A with `PRICE+TAX`.', 'Load B with `PRICE*2`.'],
    starterCode: '        ORG 0x8000\n\n        ; define PRICE and TAX here, then use them\n\n        HALT\n',
    hints: hints(
      ['Write each constant as name EQU value, usually before the ORG line or just after it.', 'In LD you can write an expression such as PRICE*2.'],
      'Two constants and two loads that use them.',
      `PRICE   EQU 25
TAX     EQU 3
        ORG 0x8000
        LD A,PRICE+TAX
        LD B,PRICE*2
        HALT`,
    ),
    tests: [{ name: 'A = 28, B = 50', expect: { registers: { A: 28, B: 50 } } }],
  },
  {
    id: 'expressions',
    title: 'Constant expressions',
    module: 'Values and variables',
    intro: 'The assembler can do sums for you, using values it knows before the program runs.',
    content: [
      { type: 'text', text: 'A constant expression is a sum such as `LIVES+1`. The assembler works it out at assembly time, which is when it turns your code into bytes. The program only holds the answer.' },
      { type: 'text', text: 'It knows the numbers you write, `EQU` names and labels. A label stands for an address, which is fixed before the program runs. It cannot know what a register or a byte in memory will hold, as those change while the program runs.' },
      { type: 'text', text: '1. Check that every part is a number, an `EQU` name or a label.\n2. Write the sum where the number would go, using `+`, `-` or `*`.\n3. To reach the byte after a label, write `label+1` inside the brackets, as in `LD A,(scores+1)`.' },
      {
        type: 'code',
        code: `STEP    EQU 10
        ORG 0x8000
        LD A,STEP*3     ; A = 30
        LD (total),A
        LD A,(scores+1) ; A = 20, the second byte
        HALT
scores: DB 10,20,30
total:  DB 0`,
        caption: '`DB` can take several values, which are stored one after another.',
      },
      { type: 'tip', text: '`(scores+1)` is the next address. It does not add 1 to the value stored there.' },
      { type: 'tip', text: '`(scores+B)` is not possible, because B only has a value while the program runs. You will use pointers for that later.' },
    ],
    task: ['After `HALT`, make `prices` holding 4, 6 and 9, and `chosen` holding 0.', 'Copy the third price into `chosen`.', 'Make a constant `TAX` equal to 2, and load B with `TAX*5`.'],
    starterCode: startWith('make prices and chosen with DB after HALT'),
    hints: hints(
      ['The first price is at prices, so the third is two bytes further on.', 'Read the third price into A and store it in chosen. Then let the assembler work out TAX*5.'],
      'One copy from a label plus an offset, then one load of a sum.',
      `TAX     EQU 2
        ORG 0x8000
        LD A,(prices+2) ; the third price
        LD (chosen),A
        LD B,TAX*5      ; B = 10
        HALT
prices: DB 4,6,9
chosen: DB 0`,
    ),
    tests: [
      { name: 'third price 9', expect: { registers: { B: 10 }, memory: { chosen: [9] } } },
      { name: 'third price 7', setup: { memory: { prices: [1, 2, 7] } }, expect: { registers: { B: 10 }, memory: { chosen: [7] } } },
    ],
  },
  {
    id: 'sixteen-bit',
    title: 'Register pairs',
    module: 'Values and variables',
    intro: 'Two registers joined together hold a number up to 65535.',
    content: [
      { type: 'text', text: 'One register is one byte, so it stops at 255. A register pair uses two registers for one bigger number. The pairs are `BC`, `DE` and `HL`.' },
      { type: 'text', text: 'The number is split into two bytes. The high byte counts the whole lots of 256. The low byte holds what is left over. The first letter of a pair holds the high byte and the second holds the low byte. In HL, think H for high and L for low.' },
      { type: 'text', text: 'To split `1000` into its two bytes:\n1. Count the whole lots of 256 that fit in it. There are 3, which make `768`.\n2. Take these away: `1000 - 768` leaves `232`.\n3. The high byte 3 goes in H and the low byte `232` goes in L.' },
      {
        type: 'table',
        head: ['Number in HL', 'H (high byte)', 'L (low byte)', 'H x 256 + L'],
        rows: [
          ['`200`', '`0`', '`200`', '`0 + 200`'],
          ['`255`', '`0`', '`255`', '`0 + 255`'],
          ['`256`', '`1`', '`0`', '`256 + 0`'],
          ['`1000`', '`3`', '`232`', '`768 + 232`'],
          ['`65535`', '`255`', '`255`', '`65280 + 255`'],
        ],
      },
      { type: 'text', text: '`LD HL,1000` does this split for you. You can then read H or L on its own. No single instruction copies one pair to another, so you copy each half.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,1000      ; H = 3 and L = 232
        LD B,H          ; copy the high byte: B = 3
        LD C,L          ; copy the low byte: C = 232, so BC = 1000
        LD D,3          ; high byte of DE
        LD E,232        ; low byte of DE, so DE = 1000
        HALT`,
      },
      { type: 'tip', text: 'H and L are the two halves of HL, not copies of it. Changing either one changes HL. BC and DE work the same way.' },
    ],
    task: ['Load HL with 5000.', 'Copy HL into DE, one half at a time.'],
    starterCode: START,
    hints: hints(
      ['Load the pair HL in one instruction.', 'D is the high half of DE and E is the low half.'],
      'Load, then copy each half.',
      `        ORG 0x8000
        LD HL,5000
        LD D,H          ; high half
        LD E,L          ; low half
        HALT`,
    ),
    tests: [{ name: 'HL and DE hold 5000', expect: { registers: { HL: 5000, DE: 5000 } } }],
  },
  {
    id: 'words',
    title: '16-bit variables',
    module: 'Values and variables',
    intro: 'A word is a variable made of two bytes, for numbers up to 65535.',
    content: [
      { type: 'text', text: '`DW` ("define word") makes a word. You move it to and from a register pair in one instruction. In memory the low byte comes first.' },
      { type: 'text', text: '1. Make the word after `HALT`, such as `score: DW 1000`.\n2. Read it with `LD HL,(score)`.\n3. Store a pair with `LD (best),HL`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,(score)   ; HL = 1000
        LD (best),HL    ; best now holds 1000
        HALT
score:  DW 1000
best:   DW 0`,
      },
    ],
    task: ['Make two words after `HALT`: `count` holding 300 and `total` holding 0.', 'Copy `count` into `total`.'],
    starterCode: startWith('make count and total with DW after HALT'),
    hints: hints(
      ['Each word is a label, then DW, then the starting value.', 'Use HL to carry the value from count to total.'],
      'Read one word, write the other.',
      `        ORG 0x8000
        LD HL,(count)
        LD (total),HL
        HALT
count:  DW 300
total:  DW 0`,
    ),
    tests: [
      { name: '300', expect: { memory: { count: [44, 1], total: [44, 1] } } },
      { name: '0x1234', setup: { memory: { count: [0x34, 0x12] } }, expect: { memory: { total: [0x34, 0x12] } } },
    ],
  },
]
