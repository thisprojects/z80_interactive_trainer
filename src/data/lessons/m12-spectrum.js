import { startWith, START, startWithScreen, hints } from './helpers.js'

const SCREEN = 'Screen, keyboard and sound'

export default [
  {
    id: 'screen-pixels',
    title: 'Drawing into screen memory',
    module: SCREEN,
    intro: 'Writing to memory from 0x4000 changes what you see.',
    content: [
      { type: 'text', text: 'The picture is 256 dots across and 192 down, kept in memory from `0x4000`. One byte is eight dots side by side, bit 7 on the left, so a row is 32 bytes.\nA character cell is 8 rows tall. In the top third of the screen, the eight bytes of one cell are 256 bytes apart, so `INC H` steps down one dot row. The cell at row r (0 to 7), column c starts at `0x4000 + 32*r + c`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,0x4000    ; top left cell
        LD B,8          ; eight dot rows
next:   LD (HL),0xFF    ; all eight dots on
        INC H           ; next dot row down
        DJNZ next
        HALT            ; a solid square`,
      },
      { type: 'tip', text: 'Rows of the screen are not stored one after another, so adding 32 does not move down one dot. In this trainer, a picture of the screen appears under your code when your program draws.' },
    ],
    task: ['Draw a hollow box in the cell at row 0, column 5: the top and bottom dot rows are 0xFF and the six rows between are 0x81.'],
    starterCode: START,
    hints: hints(
      ['The cell starts at 0x4005. Each dot row is INC H further on.', 'Write 0xFF, then loop six times writing 0x81, then write 0xFF.'],
      'Top row, six middle rows, bottom row.',
      `        ORG 0x8000
        LD HL,0x4005
        LD (HL),0xFF
        LD B,6
next:   INC H
        LD (HL),0x81
        DJNZ next
        INC H
        LD (HL),0xFF
        HALT`,
    ),
    tests: [{ name: 'the box', expect: { memory: { 0x4005: [0xff], 0x4105: [0x81], 0x4605: [0x81], 0x4705: [0xff], 0x4004: [0] } } }],
  },
  {
    id: 'screen-colour',
    title: 'Colour',
    module: SCREEN,
    intro: 'Each character cell has one colour byte, from 0x5800.',
    content: [
      { type: 'text', text: 'Colour is kept apart from the dots: 768 bytes from `0x5800`, one for each of the 24 rows of 32 cells, row by row. So the byte for a cell is at `0x5800 + row*32 + column`. The byte is ink (the colour of dots that are on) plus 8 times paper (the background), plus 64 for bright and 128 for flashing.' },
      { type: 'table', head: ['0', '1', '2', '3', '4', '5', '6', '7'], rows: [['black', 'blue', 'red', 'magenta', 'green', 'cyan', 'yellow', 'white']] },
      {
        type: 'code',
        code: `        ORG 0x8000
ROW     EQU 10
COL     EQU 12
RED_PAPER EQU 2*8+7     ; white ink on red
        LD A,RED_PAPER
        LD (0x5800+ROW*32+COL),A
        HALT            ; one red square`,
      },
      { type: 'text', text: '`LDIR` with the destination one byte after the source spreads the first byte over a whole block. That is the quick way to paint many cells.' },
    ],
    task: ['Paint the whole of row 3 bright, with blue paper and yellow ink. Leave the other rows alone.'],
    starterCode: START,
    hints: hints(
      ['The value is 64 + 8*1 + 6. Row 3 starts at 0x5800 + 3*32.', 'Store the value in the first cell, then LDIR 31 bytes from there to the next address.'],
      'Set one cell, copy it along the row.',
      `        ORG 0x8000
        LD HL,0x5800+3*32
        LD DE,0x5800+3*32+1
        LD BC,31
        LD (HL),64+8*1+6
        LDIR
        HALT`,
    ),
    tests: [{ name: 'row 3 only', expect: { memory: { 0x585f: [0x38], 0x5860: Array(32).fill(78), 0x5880: [0x38] } } }],
  },
  {
    id: 'rom-screen',
    title: 'Clearing and positioning text',
    module: SCREEN,
    intro: 'The ROM can clear the screen, move the print position and print a block of text.',
    content: [
      { type: 'text', text: '`CALL 0x0DAF` clears the screen. `CALL 0x0DD9` sets where the next character goes, counting from the far corner: load B with 24 minus the row and C with 33 minus the column (rows 0 to 21, columns 0 to 31). `CALL 0x203C` prints BC characters starting at DE, so the text needs no 0 at the end. All three change registers, so load what you need after each call.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        CALL 0x0DAF     ; clear the screen
        LD B,24-10      ; row 10
        LD C,33-5       ; column 5
        CALL 0x0DD9
        LD DE,message
        LD BC,5
        CALL 0x203C
        HALT
message: DB "Hello"`,
      },
    ],
    task: ['Clear the screen. Print SCORE at row 5, column 10, and GO at row 12, column 0.'],
    starterCode: startWithScreen('clear, then print in two places'),
    hints: hints(
      ['Set the position with CALL 0x0DD9, then print. Do that twice.', 'Row 5 column 10 is B = 19, C = 23. Row 12 column 0 is B = 12, C = 33.'],
      'Clear, position, print, position, print.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        CALL 0x0DAF
        LD B,24-5
        LD C,33-10
        CALL 0x0DD9
        LD DE,score
        LD BC,5
        CALL 0x203C
        LD B,24-12
        LD C,33-0
        CALL 0x0DD9
        LD DE,go
        LD BC,2
        CALL 0x203C
        HALT
score:  DB "SCORE"
go:     DB "GO"`,
    ),
    tests: [{ name: 'both in place', expect: { screen: ['', '', '', '', '', '          SCORE', '', '', '', '', '', '', 'GO'] } }],
  },
  {
    id: 'keyboard',
    title: 'Reading the keyboard',
    module: SCREEN,
    intro: 'The keys are read through port 0xFE, five at a time.',
    content: [
      { type: 'text', text: 'Some devices are reached through ports, not memory. `IN A,(0xFE)` ("input") reads the keyboard. Load A first: its value goes out with the port number and picks a half-row of five keys. A pressed key reads as a 0 bit. Bit 0 is the key at the outer edge.' },
      {
        type: 'table',
        head: ['A', 'keys, bit 0 first'],
        rows: [
          ['0xFE', 'CAPS SHIFT Z X C V'], ['0xFD', 'A S D F G'], ['0xFB', 'Q W E R T'], ['0xF7', '1 2 3 4 5'],
          ['0xEF', '0 9 8 7 6'], ['0xDF', 'P O I U Y'], ['0xBF', 'ENTER L K J H'], ['0x7F', 'SPACE SYMBOL M N B'],
        ],
      },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,0
        LD A,0xFD       ; half-row A S D F G
        IN A,(0xFE)
        BIT 0,A         ; the A key
        JR NZ,done      ; 1 = not pressed
        LD B,1
done:   HALT`,
      },
      { type: 'tip', text: 'In the Sandbox, type the keys to hold in the box above the output, for example A SPACE.' },
    ],
    task: ['Set D to 1 if either Q or SPACE is held down, otherwise 0.'],
    starterCode: START,
    hints: hints(
      ['Q is bit 0 of half-row 0xFB. SPACE is bit 0 of half-row 0x7F.', 'Start with D = 0. Read each half-row and set D to 1 if bit 0 is zero.'],
      'Two reads, either can set the flag.',
      `        ORG 0x8000
        LD D,0
        LD A,0xFB
        IN A,(0xFE)
        BIT 0,A
        JR Z,yes
        LD A,0x7F
        IN A,(0xFE)
        BIT 0,A
        JR NZ,done
yes:    LD D,1
done:   HALT`,
    ),
    tests: [
      { name: 'nothing held', expect: { registers: { D: 0 } } },
      { name: 'Q', setup: { keys: ['Q'] }, expect: { registers: { D: 1 } } },
      { name: 'Q, with A left over', setup: { keys: ['Q'], registers: { A: 0x7f } }, expect: { registers: { D: 1 } } },
      { name: 'SPACE', setup: { keys: ['SPACE'] }, expect: { registers: { D: 1 } } },
      { name: 'another key', setup: { keys: ['W', 'M'] }, expect: { registers: { D: 0 } } },
    ],
  },
  {
    id: 'key-scan',
    title: 'Scanning the whole keyboard',
    module: SCREEN,
    intro: 'Read all eight half-rows in turn to find whichever key is down.',
    content: [
      { type: 'text', text: '`IN r,(C)` reads the port whose number is in BC, so B picks the half-row and C holds `0xFE`. Start B at `0xFE` and `RLC B` slides its single 0 along one place each time. The Carry from that rotate is 1 until the 0 reaches the end, which ends the loop. `CPL` ("complement", which flips every bit) then `AND 0x1F` turns the five key bits into 1 for pressed.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD BC,0xFEFE
        LD D,0          ; keys found
next:   IN A,(C)
        CPL
        AND 0x1F        ; 1 bits are pressed keys
        OR D
        LD D,A          ; collect them all
        RLC B
        JR C,next
        HALT            ; D is 0 if nothing is held`,
      },
    ],
    task: ['Leave in E the number (0 to 7, in the order of the table) of the first half-row that has a key down, or 255 if none has.'],
    starterCode: START,
    hints: hints(
      ['Count rows in E as you go. Leave the loop as soon as A is not 0 after AND.', 'If the loop finishes, load 255.'],
      'Stop at the first half-row with a key.',
      `        ORG 0x8000
        LD BC,0xFEFE
        LD E,0
next:   IN A,(C)
        CPL
        AND 0x1F
        JR NZ,done
        INC E
        RLC B
        JR C,next
        LD E,255
done:   HALT`,
    ),
    tests: [
      { name: 'none', expect: { registers: { E: 255 } } },
      { name: 'CAPS', setup: { keys: ['CAPS'] }, expect: { registers: { E: 0 } } },
      { name: 'P and ENTER', setup: { keys: ['P', 'ENTER'] }, expect: { registers: { E: 5 } } },
      { name: 'B', setup: { keys: ['B'] }, expect: { registers: { E: 7 } } },
    ],
  },
  {
    id: 'key-release',
    title: 'One press at a time',
    module: SCREEN,
    intro: 'A fast loop sees a held key again and again. Wait for the release.',
    content: [
      { type: 'text', text: 'To act once per press, wait until the key goes down, act, then wait until it comes up. A real key also bounces for a few milliseconds as it closes. Looking only once a frame, with `HALT`, skips over the bounce. This is called debouncing.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        EI
up:     HALT            ; look once a frame
        LD A,0x7F
        IN A,(0xFE)
        BIT 0,A         ; SPACE
        JR Z,up         ; still held
        DI
        HALT`,
        caption: 'Waits until SPACE is not held.',
      },
    ],
    task: ['Count in C how many times SPACE is pressed, until ENTER is held. Look once a frame.', 'Holding SPACE down counts once. Finish with DI then HALT.'],
    starterCode: START,
    hints: hints(
      ['Keep a second register saying whether SPACE was down last frame. Count only on the change from up to down.', 'ENTER is bit 0 of half-row 0xBF.'],
      'Compare this frame with the last one.',
      `        ORG 0x8000
        LD C,0
        LD B,0          ; 1 while SPACE is down
        EI
next:   HALT
        LD A,0xBF
        IN A,(0xFE)
        BIT 0,A
        JR Z,done       ; ENTER
        LD A,0x7F
        IN A,(0xFE)
        BIT 0,A
        JR NZ,up
        LD A,B
        OR A
        JR NZ,next      ; already counted
        INC C
        LD B,1
        JR next
up:     LD B,0
        JR next
done:   DI
        HALT`,
    ),
    tests: [
      {
        name: 'two presses',
        setup: { keys: [{ frame: 0, down: [] }, { frame: 2, down: ['SPACE'] }, { frame: 6, down: [] }, { frame: 9, down: ['SPACE'] }, { frame: 12, down: [] }, { frame: 15, down: ['ENTER'] }] },
        expect: { registers: { C: 2 } },
      },
      { name: 'no presses', setup: { keys: [{ frame: 0, down: [] }, { frame: 3, down: ['ENTER'] }] }, expect: { registers: { C: 0 } } },
    ],
  },
  {
    id: 'wait-key',
    title: 'Waiting for a key with the ROM',
    module: SCREEN,
    intro: '`CALL 0x15D4` waits for a key and gives you its character code.',
    content: [
      { type: 'text', text: 'The ROM can do the waiting. It reads from the current channel, and interrupts must be on, because the ROM reads the keyboard 50 times a second. To read a key and print it:\n1. Open channel 1, the keyboard: `LD A,1`, `CALL 0x1601`.\n2. `CALL 0x15D4`. It returns the code of the next key in A.\n3. Keep the key with `PUSH AF`.\n4. Open channel 2 again, then `POP AF` and print.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        EI
        LD A,1
        CALL 0x1601     ; the keyboard channel
        CALL 0x15D4     ; A = key
        LD B,A          ; keep it
        DI
        HALT`,
        fragment: true,
        caption: 'It runs only while keys can be pressed: in the Sandbox, put a key in the box first.',
      },
    ],
    task: ['Wait for two keys, one after the other, and print each as it arrives. Finish with DI then HALT.'],
    starterCode: startWithScreen('wait for two keys and print them'),
    hints: hints(
      ['For each key: open channel 1, wait, PUSH AF, open channel 2, POP AF, RST 0x10.', 'Put those steps in a subroutine and call it twice.'],
      'One routine, two calls.',
      `        ORG 0x8000
        EI
        CALL echo
        CALL echo
        DI
        HALT
echo:   LD A,1
        CALL 0x1601
        CALL 0x15D4
        PUSH AF
        LD A,2
        CALL 0x1601
        POP AF
        RST 0x10
        RET`,
    ),
    tests: [
      { name: 'h then i', setup: { keys: [{ frame: 0, down: [] }, { frame: 3, down: ['H'] }, { frame: 6, down: [] }, { frame: 9, down: ['I'] }] }, expect: { output: 'hi' } },
      { name: 'o then k', setup: { keys: [{ frame: 0, down: [] }, { frame: 2, down: ['O'] }, { frame: 4, down: ['K'] }] }, expect: { output: 'ok' } },
    ],
  },
  {
    id: 'border',
    title: 'The border colour',
    module: SCREEN,
    intro: 'Port 0xFE also sets the colour of the border round the screen.',
    content: [
      { type: 'text', text: '`OUT (0xFE),A` ("output") sends A to port 0xFE. Bits 0 to 2 set the border colour, using the same numbers as ink. Bit 4 drives the speaker, so keep it 0 when you only mean to change the colour.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2          ; red
        OUT (0xFE),A
        HALT`,
      },
    ],
    task: ['B holds any number. Set the border to the colour in its lowest three bits, without touching the speaker.'],
    starterCode: startWith('B holds a number'),
    hints: hints(
      ['AND 7 keeps the lowest three bits and clears the rest, including bit 4.', 'OUT sends A, so copy B into A first.'],
      'Mask, then send.',
      `        ORG 0x8000
        LD A,B
        AND 7           ; colour only
        OUT (0xFE),A
        HALT`,
    ),
    tests: [[12, 4], [255, 7], [8, 0], [17, 1]].map(([b, colour]) => ({
      name: `${b}`,
      setup: { registers: { BC: b << 8 } },
      expect: { border: colour, speakerChanges: 0 },
    })),
  },
  {
    id: 'beeper',
    title: 'Playing notes with the ROM',
    module: SCREEN,
    intro: 'The ROM can play a note for you.',
    content: [
      { type: 'text', text: '`CALL 0x03B5` plays a note. HL sets the pitch (smaller is higher) and DE how long it lasts, as a number of vibrations.\nIt overwrites the registers, including IX, and leaves interrupts on, so end with `DI` then `HALT`. It also puts the border back to the system\'s own colour (white), so set your border colour after the note.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,0x00C0    ; pitch
        LD DE,0x0040    ; length
        CALL 0x03B5
        LD A,2          ; red
        OUT (0xFE),A    ; border, after the note
        DI
        HALT`,
      },
    ],
    task: ['Create a block of three words called notes holding the pitches 400, 300 and 200.', 'Play them in turn, each with length 50, using a loop. Finish with DI then HALT.'],
    starterCode: START,
    hints: hints(
      ['Read each pitch low byte first into DE, then swap it into HL with EX DE,HL.', 'The beeper destroys your registers, so PUSH the pointer and the counter before the CALL and POP them after.'],
      'A loop over the pitches that saves HL and BC around the call.',
      `        ORG 0x8000
        LD HL,notes
        LD B,3
next:   LD E,(HL)
        INC HL
        LD D,(HL)       ; DE = this pitch
        INC HL
        PUSH HL
        PUSH BC
        EX DE,HL        ; HL = pitch
        LD DE,50
        CALL 0x03B5
        POP BC
        POP HL
        DJNZ next
        DI
        HALT
notes:  DW 400,300,200`,
    ),
    tests: [{ name: 'three notes', expect: { beeps: [[400, 50], [300, 50], [200, 50]] } }],
  },
  {
    id: 'bit-banging',
    title: 'Sending bits down a wire',
    module: SCREEN,
    intro: 'With timed `OUT`s a program can send data one bit at a time.',
    content: [
      { type: 'text', text: 'Bit 4 of port 0xFE is the speaker line. Set it high or low and hold it for a fixed time, and you are sending bits: this is called bit-banging. A byte is framed with a low start bit and a high stop bit, and its eight bits go out lowest first. Keep interrupts off while sending, or one would stretch a bit.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        DI
        LD B,8          ; eight changes
        LD A,0
next:   XOR %00010000   ; flip the speaker bit
        OUT (0xFE),A
        LD D,100
wait:   DEC D           ; hold the level
        JR NZ,wait
        DJNZ next
        HALT            ; a short buzz`,
      },
    ],
    task: ['Register E holds a byte. Send it: a low start bit, its 8 bits lowest first on bit 4, then a high stop bit.', 'Hold each bit as long as the example does. Keep the border black.'],
    starterCode: START,
    hints: hints(
      ['For each data bit: take bit 0 of E, rotate it up to bit 4 with four RLCA, send it, then SRL E.', 'A wait subroutine keeps the timing the same for every bit.'],
      'Start bit, eight data bits, stop bit.',
      `        ORG 0x8000
        DI
        XOR A
        OUT (0xFE),A    ; start bit: low
        CALL hold
        LD B,8
next:   LD A,E
        AND 1
        RLCA
        RLCA
        RLCA
        RLCA            ; bit 0 is now bit 4
        OUT (0xFE),A
        CALL hold
        SRL E
        DJNZ next
        LD A,%00010000
        OUT (0xFE),A    ; stop bit: high
        CALL hold
        HALT
hold:   LD D,100
wait:   DEC D
        JR NZ,wait
        RET`,
    ),
    tests: [
      { name: '0xA5', setup: { registers: { DE: 0x00a5 } }, expect: { speakerChanges: 7, border: 0, tstates: { min: 15000, max: 40000 } } },
      { name: '0x55', setup: { registers: { DE: 0x0055 } }, expect: { speakerChanges: 9, border: 0, tstates: { min: 15000, max: 40000 } } },
      { name: '0', setup: { registers: { DE: 0 } }, expect: { speakerChanges: 1, border: 0, tstates: { min: 15000, max: 40000 } } },
    ],
  },
]
