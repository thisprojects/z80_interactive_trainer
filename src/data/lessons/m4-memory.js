import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'memory',
    title: 'Memory: numbered boxes',
    module: 'Memory and data types',
    intro: 'Registers are few. Memory is a long row of numbered bytes you can read and write.',
    content: [
      { type: 'text', text: 'The Z80 can address 65,536 bytes of memory, numbered 0 to 65535. The number of a byte is its address. Your program lives in memory too, starting at the `ORG` address, so use addresses well away from it for data: this trainer is happy with `0x9000` and above.' },
      { type: 'text', text: 'Brackets mean "the byte at this address". `LD A,(0x9000)` reads memory into A, and `LD (0x9000),A` writes A out to memory. Without the brackets a number is just a number.' },
      { type: 'compare', high: 'score = 10\nscore = score + 5', z80: 'LD A,10\nLD (0x9000),A\nADD A,5\nLD (0x9000),A' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,10
        LD (0x9000),A   ; write 10 to address 0x9000
        LD A,(0x9000)   ; read it back
        ADD A,5
        LD (0x9001),A   ; write 15 to the next address
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 15
        HALT`,
        prints: '15',
      },
      { type: 'text', text: 'Remembering raw addresses gets tedious. A label names a spot in the program, and `DB` ("define byte") reserves a byte there with a starting value. Put data after `HALT` so the processor never tries to run it:' },
      { type: 'text', text: 'To change a variable in memory:\n1. Name it with a label and `DB`, after `HALT`.\n2. Read it with `LD A,(score)`.\n3. Change the value in A.\n4. Write it back with `LD (score),A`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,(score)
        ADD A,5
        LD (score),A
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 15
        HALT
score:  DB 10           ; one byte, starting at 10`,
        prints: '15',
      },
    ],
    task: ['Create a one-byte variable called ammo that starts at 6.', 'Add 4 to it and store the answer back in ammo.', 'Put the variable after HALT, so the processor never runs it as an instruction.'],
    starterCode: startWith('define ammo with DB after HALT, then add 4 to it'),
    hints: hints(
      ['Put the variable after HALT: a label, then DB and its starting value.', 'Memory can only be reached through A for this: read it with LD A,(ammo), add 4 with ADD A,4, then write it back with LD (ammo),A.'],
      'Define the variable, then read, add, write back.',
      `        ORG 0x8000
        LD A,(ammo)     ; read
        ADD A,4         ; change
        LD (ammo),A     ; write back
        HALT
ammo:   DB 6            ; the variable, starting at 6`,
    ),
    tests: [
      { name: '6 becomes 10', expect: { memory: { ammo: [10] } } },
      { name: '250 becomes 254', setup: { memory: { ammo: [250] } }, expect: { memory: { ammo: [254] } } },
      { name: '0 becomes 4', setup: { memory: { ammo: [0] } }, expect: { memory: { ammo: [4] } } },
    ],
  },
  {
    id: 'pointers',
    title: 'Pointers: HL and (HL)',
    module: 'Memory and data types',
    intro: 'Put an address in HL and `(HL)` means the byte at that address. Move HL to reach the next byte.',
    content: [
      { type: 'text', text: 'A pointer is a memory address kept so that you can reach the byte stored there. On the Z80, you usually keep it in `HL`.' },
      { type: 'text', text: '`DB` can list several numbers with commas between them, and they are stored side by side, one byte each. `LD HL,numbers` points HL at the first one.' },
      { type: 'text', text: 'To add up a list with a pointer:\n1. Point HL at the first byte with `LD HL,numbers`.\n2. Load it with `LD A,(HL)`.\n3. Move on with `INC HL`.\n4. Add the next byte with `ADD A,(HL)`.\n5. Repeat steps 3 and 4 for the rest.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,numbers   ; HL points at the 10
        LD A,(HL)       ; A = 10
        INC HL          ; HL points at the 20
        ADD A,(HL)      ; A = 30
        INC HL          ; HL points at the 30
        ADD A,(HL)      ; A = 60
        HALT
numbers: DB 10,20,30`,
      },
      { type: 'tip', text: '`LD HL,numbers` loads the address of the first number. `(HL)` is the byte stored at the address in HL.' },
    ],
    task: ['Create a list called `prices` with `DB`, holding 5, 10, 15 and 20.', 'Use HL as a pointer to add all four together.', 'Leave the total in register A.'],
    starterCode: startWith('define prices with DB after HALT'),
    requires: { words: ['hl', 'inc'] },
    hints: hints(
      ['This is the example with one more number.', 'Point HL at prices and load the first byte into A. Then use INC HL and ADD A,(HL) for each of the others.'],
      'Load the first number, then step and add three times.',
      `        ORG 0x8000
        LD HL,prices    ; HL points at the first price
        LD A,(HL)
        INC HL
        ADD A,(HL)      ; 5 + 10
        INC HL
        ADD A,(HL)      ; + 15
        INC HL
        ADD A,(HL)      ; + 20
        HALT
prices: DB 5,10,15,20`,
    ),
    tests: [
      { name: '5,10,15,20 gives 50', expect: { registers: { A: 50 }, memory: { prices: [5, 10, 15, 20] } } },
      { name: '1,2,3,4 gives 10', setup: { memory: { prices: [1, 2, 3, 4] } }, expect: { registers: { A: 10 } } },
      { name: '100,0,100,55 gives 255', setup: { memory: { prices: [100, 0, 100, 55] } }, expect: { registers: { A: 255 } } },
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays: choosing an element',
    module: 'Memory and data types',
    intro: 'An array is a list of bytes side by side. Add an index to its start address to reach any element.',
    content: [
      { type: 'text', text: 'Each entry in an array is called an element, and its index is its position, counting from 0. The address of an element is the start address plus its index.' },
      { type: 'text', text: '`INC HL` only works if you know the index as you write the program. An index in a register must be added to HL as a pair.' },
      { type: 'text', text: 'To change the element at an index:\n1. Copy the index into E and set D to 0.\n2. Point HL at the start with `LD HL,table`.\n3. Add the index with `ADD HL,DE`.\n4. Read the element with `LD A,(HL)`.\n5. Change it, then store it with `LD (HL),A`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,(choice)   ; A = 2, the index we want
        LD E,A
        LD D,0          ; DE = 2
        LD HL,table     ; HL = start of the array
        ADD HL,DE       ; HL = table + 2
        LD A,(HL)       ; A = 30
        ADD A,1         ; A = 31, memory still holds 30
        LD (HL),A       ; the array now holds 10,20,31,40
        HALT
choice: DB 2
table:  DB 10,20,30,40`,
      },
      { type: 'text', text: '`LD A,(HL)` only copies the byte, so changing A leaves the array alone until you store it.' },
      { type: 'tip', text: 'An array of 4 elements has indexes 0 to 3. Nothing stops you using a bigger index, which reads whatever byte comes after the array.' },
    ],
    task: ['Create an array called `scores` holding 10, 20, 30, 40 and 50.', 'Register A holds an index from 0 to 4.', 'Add 5 to the element at that index, and store it back in the array.'],
    starterCode: startWith('A holds the index, from 0 to 4', 'define scores with DB after HALT'),
    hints: hints(
      ['Turn the index into a 16-bit number in DE before you change A.', 'Point HL at scores and use ADD HL,DE. Then read through HL, add 5 and write it back.'],
      'Index into DE, add it to the start, then read, add and write.',
      `        ORG 0x8000
        LD E,A
        LD D,0          ; DE = the index
        LD HL,scores
        ADD HL,DE       ; HL points at the chosen element
        LD A,(HL)       ; read it
        ADD A,5
        LD (HL),A       ; write it back
        HALT
scores: DB 10,20,30,40,50`,
    ),
    tests: [
      { name: 'index 2', setup: { registers: { A: 2 } }, expect: { memory: { scores: [10, 20, 35, 40, 50] } } },
      { name: 'index 0, the first', setup: { registers: { A: 0 } }, expect: { memory: { scores: [15, 20, 30, 40, 50] } } },
      { name: 'index 4, the last', setup: { registers: { A: 4 } }, expect: { memory: { scores: [10, 20, 30, 40, 55] } } },
      { name: 'other scores', setup: { registers: { A: 3 }, memory: { scores: [1, 2, 3, 4, 5] } }, expect: { memory: { scores: [1, 2, 3, 9, 5] } } },
    ],
  },
  {
    id: 'words',
    title: 'Words: 16-bit values in memory',
    module: 'Memory and data types',
    intro: 'A 16-bit value takes two bytes of memory, low byte first.',
    content: [
      { type: 'text', text: 'Numbers bigger than 255 take two bytes in memory. `DW` ("define word") stores a 16-bit value, and the Z80 stores it little-endian: the low byte first, then the high byte. So `DW 0x1234` puts `0x34` at the label and `0x12` at the next address.' },
      { type: 'text', text: '`LD HL,(address)` reads both bytes into HL and `LD (address),HL` writes them back, handling the byte order for you.' },
      { type: 'text', text: 'To change a word in memory:\n1. Store it with `DW`, after `HALT`.\n2. Read both bytes with `LD HL,(value)`.\n3. Change HL.\n4. Write it back with `LD (value),HL`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,(value)   ; HL = 0x1234
        INC HL          ; HL = 0x1235
        LD (value),HL   ; store it back, low byte first
        LD BC,(value)   ; read the new value into BC
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 4661, which is 0x1235
        HALT
value:  DW 0x1234`,
        prints: '4661',
      },
    ],
    task: ['Create two words: count holding 255 and total holding 0.', 'Store count + 1 in total. Do not change count.'],
    starterCode: startWith('define the words count and total with DW after HALT'),
    hints: hints(
      ['Each word is a label followed by DW and its value, placed after HALT.', 'LD HL,(count) reads the whole word at once. INC HL adds one to all 16 bits, and LD (total),HL writes it out.'],
      'Define both words, then read, add one, write to the other.',
      `        ORG 0x8000
        LD HL,(count)   ; read the word
        INC HL
        LD (total),HL   ; write the result to the other word
        HALT
count:  DW 255
total:  DW 0`,
    ),
    tests: [
      { name: '255 + 1 carries into the high byte', expect: { memory: { count: [0xff, 0x00], total: [0x00, 0x01] } } },
      { name: '0x1234', setup: { memory: { count: [0x34, 0x12] } }, expect: { memory: { count: [0x34, 0x12], total: [0x35, 0x12] } } },
      { name: '0xFFFF wraps to 0', setup: { memory: { count: [0xff, 0xff] } }, expect: { memory: { total: [0x00, 0x00] } } },
    ],
  },
  {
    id: 'sum-32',
    title: '32-bit numbers: chaining ADD and ADC',
    module: 'Memory and data types',
    intro: 'A 16-bit register tops out at 65535. For bigger numbers, store two words and add them with `ADD HL,DE` then `ADC HL,DE`.',
    content: [
      { type: 'text', text: 'Scores, timers and frame counters often outgrow 16 bits (65535). A 32-bit number takes four bytes, which is two words: the low word first, then the high word, each stored low byte first like any word. 70000 is 1 × 65536 + 4464, so its low word is 4464 and its high word is 1.' },
      { type: 'text', text: 'The Z80 has no 32-bit add, so the words are added in turn and Carry passes the overflow between them. Loading and storing with `LD` keeps Carry unchanged.' },
      { type: 'text', text: 'In the example, `total+2` is the address two bytes after `total`, where the high word is.' },
      { type: 'text', text: 'To add one 32-bit number to another:\n1. Load both low words into HL and DE.\n2. Add them with `ADD HL,DE` and store the result.\n3. Load both high words.\n4. Add them and the Carry with `ADC HL,DE`.\n5. Store the high word.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,(total)       ; low word of the total
        LD DE,(amount)      ; low word of the amount
        ADD HL,DE           ; add the low words, may set carry
        LD (total),HL
        LD HL,(total+2)     ; high word of the total
        LD DE,(amount+2)    ; high word of the amount
        ADC HL,DE           ; add the high words plus the carry
        LD (total+2),HL
        HALT                ; total = 70000 + 80000 = 150000
total:  DW 4464, 1          ; 70000 = 1 x 65536 + 4464
amount: DW 14464, 1         ; 80000 = 1 x 65536 + 14464`,
      },
      { type: 'tip', text: 'Use `ADD` for the low word and `ADC` for the high word, exactly as with bytes.' },
    ],
    task: ['Create `total` as `DW 34464,1`, which is the 32-bit number 100000.', 'Create `amount` as `DW 50000,0`, which is 50000.', 'Add `amount` to `total`.'],
    starterCode: `        ORG 0x8000

        ; define total and amount with DW after HALT

        HALT
`,
    hints: hints(
      ['Only the numbers differ from the example. The low word comes first.', 'Add the low words first with ADD, then the high words with ADC so the carry is included.'],
      'The loop-free add from the example with new numbers.',
      `        ORG 0x8000
        LD HL,(total)
        LD DE,(amount)
        ADD HL,DE       ; low words
        LD (total),HL
        LD HL,(total+2)
        LD DE,(amount+2)
        ADC HL,DE       ; high words and the carry
        LD (total+2),HL
        HALT
total:  DW 34464, 1     ; 100000
amount: DW 50000, 0     ; 50000`,
    ),
    tests: [
      {"name": "100000 + 50000", "expect": {"memory": {"total": [240, 73, 2, 0]}}},
      {"name": "a carry between the words", "setup": {"memory": {"total": [255, 255, 0, 0], "amount": [1, 0, 0, 0]}}, "expect": {"memory": {"total": [0, 0, 1, 0]}}},
    ],
  },
  {
    id: 'constants',
    title: 'Named constants with EQU',
    module: 'Memory and data types',
    intro: 'Give numbers names so a program says what it means.',
    content: [
      { type: 'text', text: '`name EQU value` ("equate") defines a constant. It costs nothing at run time: the assembler replaces the name with the value everywhere. You can do arithmetic on constants, and a single `EQU` at the top lets you change a value in one place.' },
      { type: 'text', text: 'To use a constant:\n1. Name it above the program with `EQU`.\n2. Write the name wherever you would write the number.\n3. To change the value, edit the `EQU` line only.' },
      { type: 'compare', high: 'WIDTH = 4\nHEIGHT = 3\narea = WIDTH * HEIGHT', z80: 'WIDTH   EQU 4\nHEIGHT  EQU 3\n        LD A,WIDTH*HEIGHT' },
      {
        type: 'code',
        code: `WIDTH   EQU 4
HEIGHT  EQU 3
        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,WIDTH*HEIGHT
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 12
        HALT`,
        prints: '12',
      },
      { type: 'tip', text: 'Constants are for values known when you write the program. They are not registers or memory, so they cannot change while it runs.' },
      { type: 'tip', text: 'The `*` in `WIDTH*HEIGHT` is the assembler multiplying two numbers while it builds your program, and it writes the answer (12) into the instruction. The Z80 has no multiply instruction, so something like `LD A,B*C` does not work: registers only have values when the program runs.' },
    ],
    task: ['Define a constant PRICE equal to 25 and a constant TAX equal to 3.', 'Load register A with PRICE + TAX and register B with PRICE * 2.'],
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
    id: 'fetch',
    title: 'Instructions are bytes too',
    module: 'Memory and data types',
    intro: 'Your program sits in the same memory as its data.',
    content: [
      { type: 'text', text: 'The assembler turns each instruction into one or more bytes and puts them in memory. A register called the program counter, PC, holds the address of the next one. The processor reads the bytes there, moves PC past them and does what they say. A jump just puts a new address in PC.' },
      { type: 'text', text: 'Because instructions are bytes, you can read them like any other data. `HALT` is the single byte `0x76`.' },
      { type: 'text', text: 'To read an instruction as data:\n1. Put a label on the instruction, such as `start:`.\n2. Load its first byte with `LD A,(start)`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
start:  LD A,(start)    ; this instruction's own first byte
        HALT`,
        caption: 'A ends as 0x3A, the byte that means LD A,(address).',
      },
    ],
    task: ['Label your `HALT` as `stop`, and load the byte stored there into A.'],
    starterCode: `        ORG 0x8000

        ; your code here

        HALT
`,
    hints: hints(
      ['Write stop: at the start of the HALT line.', 'LD A,(stop) reads the byte at that label, as the example does with start.'],
      'One load from the label.',
      `        ORG 0x8000
        LD A,(stop)
stop:   HALT`,
    ),
    tests: [
      {"name": "the HALT byte", "expect": {"registers": {"A": 118}}},
    ],
  },
  {
    id: 'memory-map',
    title: 'The Spectrum memory map',
    module: 'Memory and data types',
    intro: 'Different parts of memory have different jobs.',
    content: [
      { type: 'text', text: 'A Spectrum address is from 0 to 65535, and not all of them are yours to use.' },
      {
        type: 'table',
        head: ['Addresses', 'What is there on a 48K Spectrum'],
        rows: [
          ['0x0000 to 0x3FFF', 'ROM: BASIC and its routines. Writing here has no effect'],
          ['0x4000 to 0x57FF', 'the pixels on the screen'],
          ['0x5800 to 0x5AFF', 'the colours on the screen'],
          ['0x5B00 to 0x5CB5', 'printer buffer, and system variables (where BASIC keeps its own notes)'],
          ['above that', 'BASIC, then free memory, with the stack (explained later) at the top'],
        ],
      },
      { type: 'text', text: 'That is why programs here use `ORG 0x8000`: it is well clear of the ROM, the screen and BASIC.' },
      { type: 'text', text: 'To use a part of memory:\n1. Find its first address in the table.\n2. Put a value in A with `LD`.\n3. Store it with `LD (address),A`, or read it with `LD A,(address)`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,(0x5800)   ; the colour of the top left square
        LD (0x9000),A   ; keep a copy in free memory
        HALT`,
      },
    ],
    task: ['Store 1 at the first address of the screen pixels and 2 at the first address of the screen colours.', 'Use the table to find the addresses.'],
    starterCode: START,
    hints: hints(
      ['Load each number into A, then store A at the address with brackets round it.', 'The pixels start at 0x4000 and the colours at 0x5800.'],
      'Two stores, one into each screen area.',
      `        ORG 0x8000
        LD A,1
        LD (0x4000),A   ; first byte of the pixels
        LD A,2
        LD (0x5800),A   ; first byte of the colours
        HALT`,
    ),
    tests: [{ name: 'both bytes stored', expect: { memory: { 0x4000: [1], 0x5800: [2] } } }],
  },
  {
    id: 'lengths',
    title: 'Letting the assembler count: $',
    module: 'Memory and data types',
    intro: '`$` means "the address here", so the assembler can measure your data for you.',
    content: [
      { type: 'text', text: 'While it builds the program, the assembler knows the address it has reached and calls it `$`. So it can count bytes for you, and the count follows any change to the list. `DB` also takes text in quotes, one byte per character.' },
      { type: 'text', text: 'To measure a list:\n1. Put a label on the first byte.\n2. Write the list with `DB`.\n3. On the next line, write `name EQU $ - label`.\n4. Use the name with `LD` as a number.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,primes_len ; 5, counted by the assembler
        HALT
primes: DB 2,3,5,7,11
primes_len EQU $ - primes`,
      },
      { type: 'tip', text: 'The `EQU` line must come straight after the list, or whatever is in between gets counted too.' },
    ],
    task: ['Use `DB` to store the text `"Stay curious"` and give it the label `motto`.', 'Put the length of the text in register B, and let the assembler count it.'],
    starterCode: START,
    hints: hints(
      ['Define motto after HALT, then an EQU line using $ straight after it.', 'motto_len EQU $ - motto, then LD B,motto_len.'],
      'Measure with $ and load the constant.',
      `        ORG 0x8000
        LD B,motto_len  ; worked out by the assembler
        HALT
motto:  DB "Stay curious"
motto_len EQU $ - motto`,
    ),
    requires: { words: ['$'] },
    tests: [{ name: 'length 12', expect: { registers: { B: 12 }, memory: { motto: [83, 116, 97, 121, 32, 99, 117, 114, 105, 111, 117, 115] } } }],
  },
]
