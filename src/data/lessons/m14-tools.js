import { startWith, START, startWithScreen, hints } from './helpers.js'

const TOOLS = 'Assembler and tools'

export default [
  {
    id: 'high-low',
    title: 'HIGH and LOW',
    module: TOOLS,
    intro: 'Let the assembler split an address into its two bytes.',
    content: [
      { type: 'text', text: '`HIGH` and `LOW` take the two halves of a 16-bit value while assembling, so you can load one register of a pair. If the value includes a sum, put brackets round all of it, as in `HIGH (table + 2)`. The task also has a second `ORG` line, which tells the assembler to put what follows it at a different address.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD H,HIGH text
        LD L,LOW text   ; HL = text
        LD A,(HL)       ; 'h'
        HALT
text:   DB "hello"`,
      },
      { type: 'tip', text: 'A table that starts where the low byte is 0 can be indexed by changing L alone, with H left at `HIGH table`.' },
    ],
    task: ['squares is given at an address whose low byte is 0. A holds a number from 0 to 5: leave its square in B.', 'Make HL point at the answer using HIGH for H and A for L.'],
    starterCode: `        ORG 0x8000
        ; A = 0 to 5

        HALT

        ORG 0x8100
squares: DB 0,1,4,9,16,25
`,
    hints: hints(
      ['The low byte of squares is 0, so the address of entry A is HIGH squares, then A.', 'LD H,HIGH squares, then LD L,A, then read (HL).'],
      'Two loads make the address.',
      `        ORG 0x8000
        LD H,HIGH squares
        LD L,A
        LD B,(HL)
        HALT

        ORG 0x8100
squares: DB 0,1,4,9,16,25`,
    ),
    requires: { words: ['high'] },
    tests: [0, 3, 5].map((n) => ({ name: `${n} squared`, setup: { registers: { A: n } }, expect: { registers: { B: n * n } } })),
  },
  {
    id: 'macros',
    title: 'Macros',
    module: TOOLS,
    intro: 'A macro is a named block of lines the assembler copies in.',
    content: [
      { type: 'text', text: 'Write `name MACRO params`, the lines, then `ENDM`. Each use of the name copies the lines, with the parameters replaced. Unlike a subroutine there is no CALL or RET: the code is repeated every time, which is faster but longer. A parameter cannot be named after a register. A label inside a macro is defined again on every use, so keep labels out of it.' },
      {
        type: 'code',
        code: `        ORG 0x8000
show    MACRO code
        LD A,code
        RST 0x10
        ENDM

        LD A,2
        CALL 0x1601
        show 'O'
        show 'K'
        HALT`,
        prints: 'OK',
      },
    ],
    task: ['Write a macro store that puts a value at an address. Use it to store 1 at 0x9000, 2 at 0x9001 and 3 at 0x9002.'],
    starterCode: START,
    hints: hints(
      ['The macro needs two parameters: the address and the value.', 'Inside it: LD A,value then LD (address),A.'],
      'Define once, use three times.',
      `        ORG 0x8000
store   MACRO address, value
        LD A,value
        LD (address),A
        ENDM
        store 0x9000, 1
        store 0x9001, 2
        store 0x9002, 3
        HALT`,
    ),
    requires: { words: ['macro', 'endm'] },
    tests: [{ name: 'three bytes', expect: { memory: { 0x9000: [1, 2, 3] } } }],
  },
  {
    id: 'conditional-assembly',
    title: 'IF: assembling some lines only',
    module: TOOLS,
    intro: 'Choose which lines get assembled.',
    content: [
      { type: 'text', text: '`IF value` … `ELSE` … `ENDIF` assembles the first part when the value is not 0, and otherwise the part after `ELSE`. The test happens while assembling, so the other part takes no space at all. It is handy for debug prints you can switch off.' },
      {
        type: 'code',
        code: `        ORG 0x8000
DEBUG   EQU 1
        LD A,2
        CALL 0x1601
        IF DEBUG
        LD A,'D'        ; only in a debug build
        RST 0x10
        ENDIF
        HALT`,
        prints: 'D',
      },
    ],
    task: ['Print LIVE when DEBUG is 0 and TEST otherwise, using IF, with DEBUG set to 0.'],
    starterCode: startWithScreen('DEBUG EQU 0, then IF / ELSE / ENDIF around the message'),
    hints: hints(
      ['Define two different messages, one in each branch, under the same label.', 'IF DEBUG … ELSE … ENDIF can wrap the DB lines.'],
      'The message is chosen at assembly time.',
      `        ORG 0x8000
DEBUG   EQU 0
        LD A,2
        CALL 0x1601
        LD HL,message
next:   LD A,(HL)
        OR A
        JR Z,done
        RST 0x10
        INC HL
        JR next
done:   HALT
        IF DEBUG
message: DB "TEST",0
        ELSE
message: DB "LIVE",0
        ENDIF`,
    ),
    requires: { words: ['if', 'else', 'endif'] },
    tests: [{ name: 'live build', expect: { output: 'LIVE' } }],
  },
  {
    id: 'defl',
    title: 'DEFL: a value that changes while assembling',
    module: TOOLS,
    intro: '`DEFL` names a value that you can change further down the source.',
    content: [
      { type: 'text', text: '`EQU` gives a name a value once. `DEFL` gives a name a value that a later `DEFL` can replace, even with a sum that uses the old value.\nThe change happens while assembling, from the top of the source down. It costs nothing when the program runs.' },
      {
        type: 'code',
        code: `        ORG 0x8000
n       DEFL 1
        LD B,n          ; B = 1
n       DEFL n + 1
        LD C,n          ; C = 2
        HALT`,
      },
    ],
    task: ['Create a block called table holding 5, 10, 20 and 40.', 'Use one name defined with DEFL, and double it between the DB lines.'],
    starterCode: startWith('define table after HALT, using DEFL'),
    hints: hints(
      ['Start with v DEFL 5, then DB v gives the first byte.', 'v DEFL v * 2 doubles it before the next DB.'],
      'One name, doubled three times.',
      `        ORG 0x8000
        HALT
v       DEFL 5
table:  DB v
v       DEFL v * 2
        DB v
v       DEFL v * 2
        DB v
v       DEFL v * 2
        DB v`,
    ),
    requires: { words: ['defl'] },
    tests: [{ name: 'the four values', expect: { memory: { table: [5, 10, 20, 40] } } }],
  },
  {
    id: 'real-toolchain',
    title: 'Tape files for a real Spectrum',
    module: TOOLS,
    intro: 'Assemble with Pasmo, then load the result in an emulator or on the machine.',
    content: [
      { type: 'text', text: 'Outside this trainer you write source in a text file and assemble it with a program. `pasmo` is a common free one. `END start` on the last line says where running begins, and `--tapbas` makes a tape file with a small BASIC loader:' },
      { type: 'text', text: '`pasmo --tapbas game.asm game.tap`' },
      { type: 'text', text: 'Open `game.tap` in an emulator such as Fuse, type `LOAD ""`, and it loads and runs. Large programs are split into files and joined with `INCLUDE "file.asm"`. This trainer has one editor and no files, so it cannot do that.' },
      { type: 'text', text: 'Two differences matter on the real machine. Your program is called from BASIC, so end with `RET`, not `HALT`, and keep IY and the shadow HL as you found them. And keep interrupts on, or the keyboard stops being read.' },
      {
        type: 'code',
        code: `        ORG 0x8000
start:  LD A,2
        CALL 0x1601
        LD A,'!'
        RST 0x10
        HALT            ; RET on a real Spectrum
        END start`,
        prints: '!',
      },
    ],
    task: ['Write a complete program: a label start at 0x8000 that prints OK, and END start as the last line. Finish with HALT here.'],
    starterCode: startWithScreen('a start label, your code, and END start'),
    hints: hints(
      ['Open channel 2, print two characters, HALT.', 'END start goes after everything else.'],
      'A label, the program, END.',
      `        ORG 0x8000
start:  LD A,2
        CALL 0x1601
        LD A,'O'
        RST 0x10
        LD A,'K'
        RST 0x10
        HALT
        END start`,
    ),
    requires: { words: ['end'] },
    tests: [{ name: 'prints OK', expect: { output: 'OK' } }],
  },
]
