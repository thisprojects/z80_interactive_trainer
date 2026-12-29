import { startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Seeing results',
    intro: 'The Spectrum ROM can print a character for you.',
    content: [
      { type: 'text', text: 'The ROM is the program built into the machine. `CALL` ("call") runs a part of it and then comes back. `RST 0x10` ("restart") is a short call that prints the character in A.' },
      { type: 'text', text: '1. Open the screen once with `LD A,2` and `CALL 0x1601`.\n2. Put a character in A, such as `LD A,\'H\'`.\n3. Print it with `RST 0x10`.\n4. For a new line, load A with 13 and use `RST 0x10`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen (once)
        LD A,'H'
        RST 0x10
        LD A,13
        RST 0x10        ; new line
        LD A,'i'
        RST 0x10
        HALT`,
        prints: 'H\ni',
      },
    ],
    task: ['Print `OK` on the first line.', 'Print `GO` on the second line.'],
    starterCode: startWithScreen('RST 0x10 prints the character in A'),
    hints: hints(
      ['Each character needs its own load and its own RST 0x10.', 'Print character 13 between the two words.'],
      'O, K, new line, G, O.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD A,'O'
        RST 0x10
        LD A,'K'
        RST 0x10
        LD A,13
        RST 0x10        ; new line
        LD A,'G'
        RST 0x10
        LD A,'O'
        RST 0x10
        HALT`,
    ),
    tests: [{ name: 'OK then GO', expect: { output: 'OK\nGO' } }],
  },
  {
    id: 'print-number',
    title: 'Printing a number',
    module: 'Seeing results',
    intro: 'Two ROM routines print the number held in BC.',
    content: [
      { type: 'text', text: '`RST 0x10` prints one character. To print the digits of a number, use these two routines.' },
      { type: 'text', text: '1. Open the screen as before.\n2. Put the number in BC.\n3. Run `CALL 0x2D2B`, which hands the number to the ROM.\n4. Run `CALL 0x2DE3`, which prints it.' },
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
      { type: 'tip', text: 'These routines change A, BC, DE, HL and the flags. Save anything you still need in memory first.' },
    ],
    task: ['Register B holds a number.', 'Print it as a number.'],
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
    id: 'print-string',
    title: 'Printing text',
    module: 'Seeing results',
    intro: 'A ROM routine can print a whole piece of text at once.',
    content: [
      { type: 'text', text: 'Text is a row of characters in memory. `DB "Hello"` stores one byte for each character.' },
      { type: 'text', text: '1. Store the text after `HALT`, under a label.\n2. Put the label in DE with `LD DE,msg`.\n3. Put the number of characters in BC.\n4. Print with `CALL 0x203C`.' },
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
      { type: 'tip', text: 'Spaces count as characters. The routine changes A, BC, DE and the flags.' },
    ],
    task: ['Store the word `Spectrum` after `HALT`.', 'Print it with `CALL 0x203C`.'],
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
