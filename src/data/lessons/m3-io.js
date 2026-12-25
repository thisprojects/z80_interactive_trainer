import { startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Printing to the screen',
    intro: 'The Z80 has no print command, but the ZX Spectrum has printing routines built in.',
    content: [
      { type: 'text', text: 'The routines live in the ROM, the built-in program that comes with the machine. A routine is a piece of code you can run from your own program, which then carries on where it left off.\n`CALL` ("call subroutine") followed by an address runs the routine there. You will write routines of your own later. `RST` ("restart") is a one-byte call to a fixed address, and `RST 0x10` calls the ROM routine that prints the character whose code is in A.' },
      { type: 'text', text: 'The ROM must first be told where to print. Channel 2 is the main screen.' },
      { type: 'tip', text: 'Opening the channel is a ROM routine too, and it uses the registers. Of A, B, C, D, E, H and L only B keeps its value, so open the channel before you load your own values.' },
      { type: 'text', text: 'To print a character:\n1. Open the screen once with `LD A,2` and `CALL 0x1601`.\n2. Load the character into A, such as `LD A,\'H\'`.\n3. Print it with `RST 0x10`.\n4. Repeat steps 2 and 3 for each character.' },
      { type: 'compare', high: 'print("H")', z80: "LD A,'H'\nRST 0x10" },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen (once)
        LD A,'H'
        RST 0x10        ; prints H
        LD A,'i'
        RST 0x10        ; prints i
        HALT`,
        prints: 'Hi',
      },
      { type: 'tip', text: 'Each character needs its own load into A and its own `RST 0x10`.' },
    ],
    task: ['Print the text Z80 on the screen (three characters, no spaces).'],
    starterCode: startWithScreen('RST 0x10 prints the character in A'),
    hints: hints(
      ['RST 0x10 prints the character in A.', 'Load each character into A in quotes, for example LD A,\'Z\'.'],
      'Three loads and three RST 0x10s.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,'Z'
        RST 0x10
        LD A,'8'
        RST 0x10
        LD A,'0'
        RST 0x10
        HALT`,
    ),
    tests: [{ name: 'prints Z80', expect: { output: 'Z80' } }],
  },
  {
    id: 'print-number',
    title: 'Printing a number',
    module: 'Printing to the screen',
    intro: 'Two more ROM routines turn the number in BC into decimal digits and print them.',
    content: [
      { type: 'text', text: '`RST 0x10` treats a byte as a character, so 65 prints `A`. Printing the digits 6 and 5 takes two other ROM routines, which work for 0 to 65535.' },
      { type: 'text', text: 'To print a number:\n1. Open the screen with `CALL 0x1601`, as before.\n2. Put the number in BC.\n3. Use `CALL 0x2D2B` to hand it to the ROM.\n4. Use `CALL 0x2DE3` to print it.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,65
        RST 0x10        ; prints the character A
        LD BC,65
        CALL 0x2D2B     ; ROM: hand BC to the number printer
        CALL 0x2DE3     ; ROM: print it as decimal digits
        HALT`,
        caption: '`LD BC,65` puts 65 in the pair: B (the high byte) becomes 0 and C (the low byte) becomes 65.',
        prints: 'A65',
      },
      { type: 'tip', text: 'The ROM number routines use the registers freely, so treat A, BC, DE, HL and the flags as changed afterwards. `RST 0x10` is gentler: it keeps BC, DE and HL, but still changes A and the flags. If you need a value later, keep a copy in memory or reload it. You can also save it with `PUSH` ("push onto the stack") and `POP` ("pop off the stack"), which you will meet later.' },
    ],
    task: ['Register B holds a number. Print it as a decimal number.'],
    starterCode: startWithScreen('B holds a number', 'CALL 0x2D2B then CALL 0x2DE3 print BC as a number'),
    hints: hints(
      ['The ROM reads the number from the pair BC. C is the low byte and B the high byte.', 'Copy the number into C first, then set B to 0. After that, call the two number routines one after the other.'],
      'Move the number from B to C, clear B, then call the two ROM routines.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,B          ; the number is now the low byte of BC
        LD B,0          ; and the high byte is 0
        CALL 0x2D2B     ; hand BC to the number printer
        CALL 0x2DE3     ; print it
        HALT`,
    ),
    tests: [
      { name: 'B = 42', setup: { registers: { B: 42 } }, expect: { output: '42' } },
      { name: 'B = 0', setup: { registers: { B: 0 } }, expect: { output: '0' } },
      { name: 'B = 255', setup: { registers: { B: 255 } }, expect: { output: '255' } },
    ],
  },
  {
    id: 'newlines',
    title: 'Building up output',
    module: 'Printing to the screen',
    intro: 'Character 13 starts a new line, so a program can print several lines of results.',
    content: [
      { type: 'text', text: 'Print character code 13 with `RST 0x10` and the screen moves to the start of the next line. Together with characters and numbers you can build up readable output a piece at a time: text, then a number, then a new line.' },
      { type: 'text', text: 'To print on two lines:\n1. Print the first line.\n2. Load A with 13 and use `RST 0x10`.\n3. Print the next line.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD BC,1
        CALL 0x2D2B
        CALL 0x2DE3     ; 1
        LD A,13
        RST 0x10        ; new line
        LD BC,2
        CALL 0x2D2B
        CALL 0x2DE3     ; 2
        HALT`,
        prints: '1\n2',
      },
      { type: 'tip', text: 'The trainer ignores blank space at the very end of the output when it checks your answer, but newlines in the middle matter.' },
    ],
    task: ['Print the letters OK on the first line.', 'Then print the number held in register B on the second line.'],
    starterCode: startWithScreen('B holds a number'),
    hints: hints(
      ['Print O, then K with RST 0x10. Then print character 13 to start the next line.', 'RST 0x10 leaves B alone, so print the letters and the newline first, then move the number into C and set B to 0.'],
      'Text, newline, then the number.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,'O'
        RST 0x10
        LD A,'K'
        RST 0x10
        LD A,13
        RST 0x10        ; new line
        LD C,B          ; B still holds the number
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3
        HALT`,
    ),
    tests: [
      { name: 'B = 3', setup: { registers: { B: 3 } }, expect: { output: 'OK\n3' } },
      { name: 'B = 250', setup: { registers: { B: 250 } }, expect: { output: 'OK\n250' } },
    ],
  },
  {
    id: 'print-string',
    title: 'Printing text in one call',
    module: 'Printing to the screen',
    intro: 'A ROM routine can print a whole piece of text, so you do not need a `RST 0x10` for every character.',
    content: [
      { type: 'text', text: '`CALL 0x203C` prints a run of characters from memory.' },
      { type: 'text', text: '`DB` ("define byte") stores bytes in your program. `DB "Hello"` stores five, one character code each. A label is a name ending in a colon, such as `msg:`. It stands for the address at that point, so `LD DE,msg` puts the address of the H in DE.' },
      { type: 'text', text: 'Data goes after `HALT`, so it never runs as instructions. Labels also mark places to jump to, in the control flow lessons.' },
      { type: 'text', text: 'To print a piece of text:\n1. Store it after `HALT` with `DB`, under a label.\n2. Put its address in DE with `LD DE,msg`.\n3. Put the number of characters in BC.\n4. Print it with `CALL 0x203C`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD DE,msg       ; where the text starts
        LD BC,5         ; how many characters
        CALL 0x203C     ; prints Hello
        HALT
msg:    DB "Hello"`,
        prints: 'Hello',
      },
      { type: 'tip', text: 'You count the characters yourself, and spaces count too. The memory and data types lessons show how the assembler can count them for you.' },
      { type: 'tip', text: 'The routine changes A, BC, DE and the flags, so load DE and BC again before each call.' },
    ],
    task: ['Print the word `Spectrum` with `CALL 0x203C`.', 'Store the word with `DB`, after `HALT`.'],
    starterCode: startWithScreen('CALL 0x203C prints BC characters starting at DE'),
    requires: { words: ['0x203C'] },
    hints: hints(
      ['Give the text a label and define it with DB after HALT.', 'DE takes the label and BC takes the number of letters in the word.'],
      'Point DE at the text, put 8 in BC and call the routine.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD DE,word      ; where the text starts
        LD BC,8         ; S p e c t r u m
        CALL 0x203C     ; print it
        HALT
word:   DB "Spectrum"`,
    ),
    tests: [{ name: 'prints Spectrum', expect: { output: 'Spectrum' } }],
  },
]
