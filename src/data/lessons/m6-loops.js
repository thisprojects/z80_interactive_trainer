import { startWith, startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'loop-counter',
    title: 'Loops with a counter',
    module: 'Loops',
    intro: 'Jump backwards to repeat code. A counter and a compare decide when to stop.',
    content: [
      { type: 'text', text: 'A loop is a conditional jump that goes backwards. Keep a counter in a register, do the work, change the counter, then compare it and jump back to the label if you are not finished.' },
      { type: 'compare', high: 'for i in range(5):\n    show("*")', z80: "        LD B,0\nloop:   LD A,'*'\n        RST 0x10\n        INC B\n        LD A,B\n        CP 5\n        JR NZ,loop" },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,0          ; counter
loop:   LD A,'*'
        RST 0x10        ; the body: print a star
        INC B
        LD A,B
        CP 5            ; done five?
        JR NZ,loop      ; no: go round again
        HALT`,
        prints: '*****',
      },
      { type: 'tip', text: 'This counter stays in B because `RST 0x10` keeps BC, DE and HL. Printing a number does not: keep the counter in memory if the loop prints one.' },
      { type: 'tip', text: 'Check your loop at both ends. This one runs the body for counter values 0 to 4, exactly 5 times. Starting at 1 or comparing with a different number would give a different count.' },
    ],
    task: ['Print the numbers 1 to 10, one per line.'],
    starterCode: startWithScreen('print a number: LD C,A / LD B,0 / CALL 0x2D2B / CALL 0x2DE3', 'newline: LD A,13 / RST 0x10'),
    hints: hints(
      ['Start a counter at 1. Print it, then print a newline, add 1, and decide whether to go round again.', 'You must stop after printing 10, so the loop must end when the counter reaches 11.', 'Printing a number with the ROM routines destroys A, BC, DE and HL, so no register is safe. Keep the counter in a byte of memory: DB 1 after HALT, with a label.'],
      'A counter from 1 to 10 with a compare against 11.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
loop:   LD A,(count)    ; the counter lives in memory
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; print the number
        LD A,13
        RST 0x10        ; then a newline
        LD A,(count)    ; printing destroyed A, so read it again
        INC A
        LD (count),A
        CP 11           ; passed 10?
        JR NZ,loop
        HALT
count:  DB 1`,
    ),
    tests: [{ name: 'prints 1 to 10', expect: { output: '1\n2\n3\n4\n5\n6\n7\n8\n9\n10' } }],
  },
  {
    id: 'djnz',
    title: 'DJNZ: the built-in counter',
    module: 'Loops',
    intro: 'Counting a number of repeats is so common that the Z80 has one instruction for it.',
    content: [
      { type: 'text', text: '`DJNZ label` means "decrement B, and jump to the label if B is not zero". Load B with the number of repeats, put the body at the label, and finish with `DJNZ`. B counts down, so inside the loop it takes the values n, n-1, ... 1.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,5          ; repeat five times
loop:   LD A,'*'
        RST 0x10        ; the body
        DJNZ loop       ; B = B - 1, repeat while B is not 0
        HALT`,
        caption: 'The same output as the previous loop, with no compare and no INC.',
        prints: '*****',
      },
      { type: 'text', text: '`DJNZ` is a relative jump, so the label must be close by.' },
      { type: 'text', text: 'To print a single digit, add the character code of `\'0\'` (48) to it: `ADD A,\'0\'` turns 3 into the character `\'3\'`, which `RST 0x10` can print. This works for 0 to 9, and it leaves B alone.' },
      { type: 'tip', text: 'Beware B = 0 on entry. `DJNZ` subtracts first, so 0 becomes 255 and the loop runs 256 times. Make sure B is at least 1, or check for 0 first.' },
    ],
    task: ['Print twelve # characters on the first line.', 'Then print the digits 3, 2, 1, one per line, using the counter B itself as the digit to print.'],
    starterCode: startWithScreen('RST 0x10 prints the character in A', 'newline: LD A,13 / RST 0x10', 'digit: ADD A,\'0\' turns 0 to 9 into a character'),
    hints: hints(
      ['Two loops, one after the other. Each loads B with its own count.', 'In the second loop B takes the values 3, 2, 1, which is what you want to print. Copy it into A, add \'0\' to make it a character, and print it.'],
      'One DJNZ loop for the hashes and one for the countdown.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,12
hash:   LD A,'#'
        RST 0x10
        DJNZ hash
        LD A,13
        RST 0x10        ; new line
        LD B,3
count:  LD A,B
        ADD A,'0'       ; digit to character
        RST 0x10        ; 3, 2, 1
        LD A,13
        RST 0x10
        DJNZ count
        HALT`,
    ),
    tests: [{ name: 'hashes then a countdown', expect: { output: '############\n3\n2\n1' } }],
  },
  {
    id: 'while-loops',
    title: 'While loops: test first',
    module: 'Loops',
    intro: 'Sometimes you do not know in advance how many times to repeat. Test at the top and stop when the test fails.',
    content: [
      { type: 'text', text: 'A `while` loop checks its condition before every pass, so the body may run zero times. Put the test at the top of the loop with a conditional jump out, and a plain `JR` back to the top at the bottom.' },
      { type: 'text', text: '`OR A` is the handy test for "is A zero?": it leaves A unchanged and sets the Zero flag if A is 0. Here is a loop that counts how many times a number can be halved before nothing is left:' },
      { type: 'compare', high: 'n = 20\ncount = 0\nwhile n != 0:\n    n = n // 2\n    count += 1', z80: 'while:  OR A\n        JR Z,done\n        SRL A\n        INC B\n        JR while\ndone:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,20
        LD B,0          ; B counts the halvings
while:  OR A            ; is A zero?
        JR Z,done       ; yes: leave the loop
        SRL A           ; A = A / 2
        INC B
        JR while        ; test again
done:   LD C,B
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 5
        HALT`,
        prints: '5',
      },
    ],
    task: ['Divide A by 7 using repeated subtraction.', 'Put the whole-number answer (the quotient) in B and leave the remainder in A.'],
    starterCode: startWith('A contains a number to divide by 7'),
    hints: hints(
      ['There is no divide instruction. Keep taking 7 away while A is at least 7, and count how many times you did it.', 'Compare A with 7 at the top of the loop. CP 7 sets carry when A < 7, which is when you stop.'],
      'A while loop that subtracts 7 and counts.',
      `        ORG 0x8000
        LD B,0          ; quotient
loop:   CP 7
        JR C,done       ; A < 7: finished
        SUB 7
        INC B
        JR loop
done:   HALT`,
    ),
    tests: [
      { name: '50 / 7', setup: { registers: { A: 50 } }, expect: { registers: { A: 1, B: 7 } } },
      { name: '6 / 7', setup: { registers: { A: 6 } }, expect: { registers: { A: 6, B: 0 } } },
      { name: '7 / 7', setup: { registers: { A: 7 } }, expect: { registers: { A: 0, B: 1 } } },
      { name: '255 / 7', setup: { registers: { A: 255 } }, expect: { registers: { A: 3, B: 36 } } },
    ],
  },
  {
    id: 'accumulate',
    title: 'Building up a result in a loop',
    module: 'Loops',
    intro: 'Many loops exist to build one answer: a total, a product, a power.',
    content: [
      { type: 'text', text: 'Start a variable at its identity value (0 for a total, 1 for a product), then change it once on each pass. Powers are repeated multiplication, and doubling is a single `ADD A,A`:' },
      { type: 'compare', high: 'result = 1\nfor i in range(3):\n    result = result * 2', z80: '        LD A,1\n        LD B,3\nloop:   ADD A,A\n        DJNZ loop' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,1
        LD B,3          ; the exponent
loop:   ADD A,A         ; double
        DJNZ loop       ; ...B times
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; 2 to the power 3 = 8
        HALT`,
        prints: '8',
      },
      { type: 'tip', text: 'Tripling is "double, then add the original once more", so you need a spare register to remember the original value.' },
    ],
    task: ['Register B holds an exponent from 1 to 5.', 'Put 3 to the power B in register A (3, 9, 27, 81 or 243).'],
    starterCode: startWith('B contains a number from 1 to 5'),
    hints: hints(
      ['Start A at 1 and multiply it by 3 once for every count in B.', 'To triple A, copy it to C, double A, then add C.'],
      'A loop of B passes, each one tripling A.',
      `        ORG 0x8000
        LD A,1
loop:   LD C,A          ; remember the old value
        ADD A,A         ; x2
        ADD A,C         ; x3
        DJNZ loop
        HALT`,
    ),
    tests: [
      { name: '3^1', setup: { registers: { B: 1 } }, expect: { registers: { A: 3 } } },
      { name: '3^2', setup: { registers: { B: 2 } }, expect: { registers: { A: 9 } } },
      { name: '3^4', setup: { registers: { B: 4 } }, expect: { registers: { A: 81 } } },
      { name: '3^5', setup: { registers: { B: 5 } }, expect: { registers: { A: 243 } } },
    ],
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'Put one loop in the body of another. Each needs its own counter register.',
    content: [
      { type: 'text', text: 'To draw a grid you repeat a row several times, and a row is itself a repeat of one character. The inner loop runs completely for every pass of the outer loop. `DJNZ` already owns `B`, so give the other loop a different register, such as `C`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,2          ; 2 rows
row:    LD B,3          ; 3 stars in each row
col:    LD A,'*'
        RST 0x10
        DJNZ col        ; inner loop
        LD A,13
        RST 0x10        ; end of the row
        DEC C
        JR NZ,row       ; outer loop
        HALT`,
        prints: '***\n***\n',
      },
      { type: 'tip', text: 'Reset the inner counter at the top of the outer loop (`LD B,3` is inside `row`), because DJNZ leaves it at 0 after each row.' },
    ],
    task: ['Print a triangle of stars with four rows.', 'The first row has one star, the second two, and so on up to four.'],
    starterCode: startWithScreen('RST 0x10 prints the character in A', 'newline: LD A,13 / RST 0x10'),
    hints: hints(
      ['The number of stars in a row is the number of that row, so the inner count changes every time.', 'Keep the row number in C, and copy it into B at the start of each row.'],
      'The outer loop counts rows 1 to 4; B takes the row number.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,1          ; row number
row:    LD B,C          ; stars in this row = row number
col:    LD A,'*'
        RST 0x10
        DJNZ col
        LD A,13
        RST 0x10        ; new line
        INC C
        LD A,C
        CP 5            ; after row 4?
        JR NZ,row
        HALT`,
    ),
    tests: [{ name: 'four-row triangle', expect: { output: '*\n**\n***\n****' } }],
  },
  {
    id: 'flag-rules',
    title: 'Which instructions set flags',
    module: 'Loops',
    intro: 'A conditional jump acts on the last instruction that changed the flag, which is not always the last instruction.',
    content: [
      { type: 'text', text: 'Not every instruction touches the flags. Knowing which do is what lets a loop test the right thing:' },
      {
        type: 'table',
        head: ['Instruction', 'Zero flag', 'Carry flag'],
        rows: [
          ['LD', 'unchanged', 'unchanged'],
          ['INC r, DEC r (one byte)', 'set by the result', 'unchanged'],
          ['INC rr, DEC rr (a pair)', 'unchanged', 'unchanged'],
          ['ADD A, SUB, CP', 'set by the result', 'set by the result'],
        ],
      },
      { type: 'text', text: 'The third row is a trap. `DEC BC` sets no flags, so `DEC BC` followed by `JR NZ` does not test BC at all. To ask whether a pair is zero, combine its two halves: `LD A,B` then `OR C` gives zero only when every bit of both is zero. This lets a loop run more than 255 times:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,0
        LD BC,300       ; more than one byte can count
loop:   INC HL
        DEC BC          ; sets no flags
        LD A,B
        OR C            ; zero only when B and C are both zero
        JR NZ,loop
        LD B,H
        LD C,L
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 300
        HALT`,
        prints: '300',
      },
      { type: 'tip', text: 'The test uses A, so keep anything you need from A somewhere else.' },
    ],
    task: ['HL holds the address of a block and BC its length, from 1 upwards. The length can be more than 255.', 'Set every byte of the block to 255. Do not write past the end.'],
    starterCode: startWith('HL contains an address, BC contains a length'),
    hints: hints(
      ['Store, move HL on, count BC down, and then you need your own test for BC being zero.', 'LD A,B then OR C sets the Zero flag only when BC is 0.'],
      'A loop that stores 255 and counts BC down, with the two-byte zero test.',
      `        ORG 0x8000
loop:   LD (HL),255
        INC HL
        DEC BC          ; sets no flags
        LD A,B
        OR C            ; is BC zero?
        JR NZ,loop
        HALT`,
    ),
    tests: [
      { name: 'one byte', setup: { registers: { HL: 0x9000, BC: 1 }, memory: { 0x9001: [0] } }, expect: { memory: { 0x9000: [255, 0] } } },
      { name: '256 bytes', setup: { registers: { HL: 0x9000, BC: 256 }, memory: { 0x9100: [0] } }, expect: { memory: { 0x9000: [...Array(256).fill(255), 0] } } },
      { name: '600 bytes', setup: { registers: { HL: 0x9000, BC: 600 }, memory: { 0x9258: [0] } }, expect: { memory: { 0x9000: [...Array(600).fill(255), 0] } } },
    ],
  },
  {
    id: 'shift-multiply',
    title: 'Multiplying with shift and add',
    module: 'Loops',
    intro: 'Repeated addition can take 255 passes. Working through the bits of one number takes eight.',
    content: [
      { type: 'text', text: 'Long multiplication in binary is easy, because each digit of the multiplier is 0 or 1. Start with a total of 0. For each bit of the multiplier, top bit first: double the total, then add the other number if the bit is 1. `ADD HL,HL` doubles the total, and `RLCA` pushes the next bit of A into Carry:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,23         ; the multiplier
        LD DE,19        ; the other number, as 16 bits
        LD HL,0         ; the total
        LD B,8          ; one pass for each bit
step:   ADD HL,HL       ; total = total * 2
        RLCA            ; next bit of A into Carry
        JR NC,skip      ; a 0 bit adds nothing
        ADD HL,DE
skip:   DJNZ step
        LD B,H
        LD C,L
        CALL 0x2D2B
        CALL 0x2DE3     ; 23 * 19 = 437
        HALT`,
        prints: '437',
      },
      { type: 'tip', text: 'When one number is fixed you need no loop at all. Times 10 is: double, double, add the original, double.' },
    ],
    task: ['Register A holds a number from 0 to 255.', 'Leave A multiplied by 100 in HL.'],
    starterCode: startWith('A contains a number'),
    hints: hints(
      ['The answer needs 16 bits, so build it in HL, and add 16-bit pairs to it.', 'Either use the eight-pass loop, with A as the multiplier, 100 in DE and HL starting at 0. Or follow the bits of 100, which is 1100100 in binary: start with A in both HL and DE (widened with a 0 high byte), then for each bit after the first ADD HL,HL, and ADD HL,DE too if the bit is 1.'],
      'Follow the bits of 100 after the first one: 1, 0, 0, 1, 0, 0.',
      `        ORG 0x8000
        LD L,A
        LD H,0          ; HL = A (the top bit of 100)
        LD E,A
        LD D,0          ; DE = A
        ADD HL,HL
        ADD HL,DE       ; x3
        ADD HL,HL       ; x6
        ADD HL,HL       ; x12
        ADD HL,HL
        ADD HL,DE       ; x25
        ADD HL,HL       ; x50
        ADD HL,HL       ; x100
        HALT`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { HL: 0 } } },
      { name: '1', setup: { registers: { A: 1 } }, expect: { registers: { HL: 100 } } },
      { name: '37', setup: { registers: { A: 37 } }, expect: { registers: { HL: 3700 } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { registers: { HL: 25500 } } },
    ],
  },
]
