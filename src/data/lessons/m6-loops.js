import { START, startWith, startWithScreen, hints } from './helpers.js'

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
      { type: 'text', text: '`DJNZ label` ("decrement B and jump if not zero") means "decrement B, and jump to the label if B is not zero". Load B with the number of repeats, put the body at the label, and finish with `DJNZ`. B counts down, so inside the loop it takes the values n, n-1, ... 1.' },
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
      { type: 'tip', text: '`DJNZ` subtracts before it tests, so start with B at least 1. Starting at 0 would run the loop 256 times.' },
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
      ['There is no divide instruction. Keep taking 7 away while A is at least 7, and count how many times you did it.', 'Compare A with 7 at the top of the loop. CP 7 sets Carry when A < 7, which is when you stop.'],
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
      { type: 'text', text: 'To build an answer, give it a starting value, then change it once on each pass. A total starts at `0`. A product starts at `1`, because multiplying `0` by anything gives `0`.' },
      { type: 'text', text: 'A power is a repeated product. In "2 to the power 3", 2 is the base and 3 is the exponent, so the answer is 1 times 2, times 2, times 2.' },
      { type: 'text', text: 'In the program below, the base is built into the code: `ADD A,A` always doubles. B holds the exponent. A does not hold the base. It holds the answer so far, so it starts at `1`.' },
      { type: 'table', head: ['Pass', 'A before', 'A after'], rows: [['1', '1', '2'], ['2', '2', '4'], ['3', '4', '8']] },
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
    task: ['This time the base is always 3. Register B holds the exponent, from 1 to 5.', 'Put 3 to the power B in register A (3, 9, 27, 81 or 243).'],
    starterCode: startWith('B contains the exponent, from 1 to 5'),
    hints: hints(
      ['A holds the answer so far. Start it at 1 and multiply it by 3 once for every count in B.','To triple A, copy it to C, double A, then add C.'],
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
      'The outer loop counts rows 1 to 4, and B takes the row number.',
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
      { type: 'text', text: 'In binary long multiplication, each digit of the multiplier is 0 or 1. Start with a total of 0. For each bit of the multiplier, top bit first, double the total. Then add the other number if the bit is 1.\n`ADD HL,HL` doubles the total, and `RLCA` pushes the next bit of A into Carry:' },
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
      ['The answer needs 16 bits, so build it in HL, and add 16-bit pairs to it.', 'Either use the eight-pass loop, with A as the multiplier, 100 in DE and HL starting at 0.\nOr follow the bits of 100, which is 1100100 in binary. Start with A in both HL and DE, with a 0 high byte. For each bit after the first, ADD HL,HL. If the bit is 1, ADD HL,DE too.'],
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
        ADD HL,HL       ; x24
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
  {
    id: 'bit-loop',
    title: 'Looping over the bits of a byte',
    module: 'Loops',
    intro: 'Shift eight times and test the Carry flag to visit every bit.',
    content: [
      { type: 'text', text: 'A shift drops one bit into the Carry flag. Shift the same register eight times with a `DJNZ` loop and each of its bits passes through Carry, one per pass, where `JR NC` or `JR C` can act on it.' },
      { type: 'text', text: '`SLA` gives the highest bit first, which is the order for writing a number in binary. `SRL` gives the lowest bit first.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,%10110101
        LD B,8          ; eight bits
next:   SLA C           ; highest bit into Carry
        LD A,'0'        ; LD leaves Carry alone
        JR NC,show
        LD A,'1'
show:   RST 0x10        ; prints 10110101
        DJNZ next
        HALT`,
        prints: '10110101',
      },
    ],
    task: ['D holds a byte. Bits are numbered 0 (lowest) to 7.', 'Leave in E the number of the lowest bit that is 1, or 8 if no bit is.'],
    starterCode: startWith('D holds a byte'),
    hints: hints(
      ['Shift from the low end, and leave the loop as soon as a 1 comes out.', 'Start E at 0. SRL D, then JR C to leave. Otherwise add 1 to E and go round again.'],
      'Count the passes until a 1 falls out.',
      `        ORG 0x8000
        LD E,0
        LD B,8
next:   SRL D           ; lowest bit into Carry
        JR C,done       ; found a 1
        INC E
        DJNZ next
done:   HALT`,
    ),
    tests: [[0xb5, 0], [0x08, 3], [0x80, 7], [0, 8]].map(([d, e]) => ({ name: `${d}`, setup: { registers: { D: d } }, expect: { registers: { E: e } } })),
  },
  {
    id: 'binary-division',
    title: 'Fast division, one bit at a time',
    module: 'Loops',
    intro: 'Long division in binary takes eight passes, however large the answer.',
    content: [
      { type: 'text', text: 'Subtracting over and over is slow when the answer is large. Long division is faster: bring down the bits of the number one at a time, top bit first, into a remainder. Bringing a bit down doubles the remainder and adds the bit. Whenever the remainder is then at least the divisor, subtract the divisor and write a 1 in the answer.' },
      { type: 'text', text: '`SLA D` pushes the top bit of D into Carry and `RLA` takes it into A, the remainder. The shift leaves bit 0 of D empty, so the answer is built there as the number moves out. So each pass does three things:\n1. Move the next bit into A.\n2. See whether C fits.\n3. If it does, take it away and record a 1.' },
      { type: 'text', text: 'Here is 100 divided by 7. In binary 100 is `01100100`, and its bits come down from the left. The answer bits spell `00001110`, which is 14, and the last remainder is 2.' },
      { type: 'table', head: ["Pass", "Bit brought down", "Remainder", "Answer bit"], rows: [["1", "0", "0", "0"], ["2", "1", "1", "0"], ["3", "1", "3", "0"], ["4", "0", "6", "0"], ["5", "0", "12 - 7 = 5", "1"], ["6", "1", "11 - 7 = 4", "1"], ["7", "0", "8 - 7 = 1", "1"], ["8", "0", "2", "0"]] },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD D,100        ; number to divide
        LD C,7          ; divisor
        XOR A           ; remainder
        LD B,8
step:   SLA D           ; top bit into Carry
        RLA             ; and into the remainder
        CP C
        JR C,small
        SUB C
        INC D           ; this answer bit is 1
small:  DJNZ step
        HALT            ; D = 14, A = 2`,
      },
      { type: 'tip', text: 'This routine does not check for a divisor of 0, and with a divisor above 128 the doubled remainder can pass 255. Keep the divisor from 1 to 128, or also test Carry after the `RLA`.' },
    ],
    task: ['D holds a number from 0 to 99. Leave it in A as a BCD byte, with the tens digit in the high half: 47 becomes 0x47.', 'Use the bit-by-bit method to divide by 10.'],
    starterCode: startWith('D holds a number from 0 to 99'),
    hints: hints(
      ['Dividing by 10 gives both digits at once: the quotient is the tens and the remainder is the units.', 'After the loop D holds the tens. Move them to the high half with four RLCA, then OR in the units.'],
      'Divide by 10, then join the two digits.',
      `        ORG 0x8000
        LD C,10
        XOR A           ; remainder
        LD B,8
step:   SLA D
        RLA
        CP C
        JR C,small
        SUB C
        INC D
small:  DJNZ step
        LD E,A          ; units
        LD A,D          ; tens
        RLCA
        RLCA
        RLCA
        RLCA            ; into the high half
        OR E
        HALT`,
    ),
    tests: [47, 0, 99, 10, 8].map((n) => ({ name: `${n}`, setup: { registers: { D: n } }, expect: { registers: { A: parseInt(n, 16) } } })),
  },
  {
    id: 'hex-digit',
    title: 'Printing hexadecimal',
    module: 'Loops',
    intro: 'Each half of a byte is one hex digit, so hex can be printed without dividing.',
    content: [
      { type: 'text', text: 'Hex shows bytes and addresses far better than decimal. Each half of a byte (4 bits) is one digit. `AND 0x0F` keeps the low half. Four rotates with `RRCA` bring the high half down. Adding `\'0\'` turns 0 to 9 into characters, and for 10 to 15 you add 7 more to jump over the punctuation between `9` and `A`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,11         ; one digit, 0 to 15
        ADD A,'0'
        CP '9' + 1
        JR C,show
        ADD A,7         ; skip to the letters
show:   RST 0x10        ; prints B
        HALT`,
        prints: 'B',
      },
      { type: 'tip', text: 'In other people\'s code you may see `ADD A,0x90`, `DAA` ("decimal adjust accumulator"), `ADC A,0x40`, `DAA`. It is a well-known trick that turns 0 to 15 into a hex digit without a jump. You do not need it here.' },
    ],
    task: ['Register B holds a byte. Print it as two hex digits, using capital letters.'],
    starterCode: startWithScreen('B holds a byte'),
    hints: hints(
      ['Print the high half first: four RRCA, then AND 0x0F. Then the low half.', 'Turn each half into a character the way the example does. RST 0x10 keeps B.'],
      'Two halves, each turned into a digit the same way.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        LD A,B
        RRCA
        RRCA
        RRCA
        RRCA            ; high half is now low
        AND 0x0F
        ADD A,'0'
        CP '9' + 1
        JR C,first
        ADD A,7
first:  RST 0x10
        LD A,B
        AND 0x0F        ; low half
        ADD A,'0'
        CP '9' + 1
        JR C,done
        ADD A,7
done:   RST 0x10
        HALT`,
    ),
    tests: [
      { name: '0xB7', setup: { registers: { B: 0xb7 } }, expect: { output: 'B7' } },
      { name: '0x0F', setup: { registers: { B: 0x0f } }, expect: { output: '0F' } },
      { name: '0xA0', setup: { registers: { B: 0xa0 } }, expect: { output: 'A0' } },
    ],
  },
  {
    id: 'bcd',
    title: 'Decimal arithmetic with DAA',
    module: 'Loops',
    intro: 'Binary-coded decimal keeps one decimal digit in each half of a byte. `DAA` repairs the result of adding two of them.',
    content: [
      { type: 'text', text: 'People read scores and clocks in decimal, but turning a binary number into digits takes work. Binary-coded decimal (BCD) avoids it: each half of a byte (4 bits, a nibble) holds one digit from 0 to 9.' },
      { type: 'text', text: 'Write a BCD byte in hex, one hex digit for each decimal digit. So 47 is the byte `0x47`, which is not the ordinary number 47.' },
      { type: 'text', text: '`ADD` does not know about BCD. A nibble counts up to 15 before it carries, not 9. So `0x19 + 0x28` gives `0x41`, which reads as 41 instead of 47.' },
      { type: 'text', text: '`DAA` ("decimal adjust accumulator") corrects A back into BCD. After an addition it adds 6 to any nibble that went past 9 or carried. Here 9 + 8 carried out of the low nibble, so `0x41` becomes `0x47`. After a subtraction it takes 6 away from any nibble that borrowed.\nUse it straight after `ADD` or `SUB`. It works only on A.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,0x19       ; BCD 19
        ADD A,0x28      ; A = 0x41: wrong in decimal
        DAA             ; A = 0x47: BCD 47, correct
        HALT`,
      },
      { type: 'tip', text: '`DAA` sets Carry when the result passes 99, so `ADC` can carry it into the next byte.' },
    ],
    task: ['A and B each hold a two-digit BCD number.', 'Add them as decimal numbers, leaving the BCD result in A. The sum is at most 99.'],
    starterCode: startWith('A and B hold BCD numbers, e.g. 0x25 means 25'),
    hints: hints(
      ['Add as normal.', 'Then run the adjustment instruction straight away, before anything changes the flags.'],
      'ADD then DAA.',
      `        ORG 0x8000
        ADD A,B         ; binary add
        DAA             ; fix it up as decimal
        HALT`,
    ),
    tests: [
      { name: '19 + 28', setup: { registers: { A: 0x19, B: 0x28 } }, expect: { registers: { A: 0x47 } } },
      { name: '45 + 37', setup: { registers: { A: 0x45, B: 0x37 } }, expect: { registers: { A: 0x82 } } },
      { name: '09 + 01', setup: { registers: { A: 0x09, B: 0x01 } }, expect: { registers: { A: 0x10 } } },
      { name: '50 + 49', setup: { registers: { A: 0x50, B: 0x49 } }, expect: { registers: { A: 0x99 } } },
    ],
  },
  {
    id: 'bcd-bytes',
    title: 'Long decimal numbers',
    module: 'Loops',
    intro: 'Work through BCD numbers a byte at a time to handle any length, and print them without dividing.',
    content: [
      { type: 'text', text: 'A long BCD number is stored two digits per byte, lowest pair first. Work through it a byte at a time, starting with the lowest. To subtract, use `SBC A,(HL)` then `DAA`. To add, use `ADC A,(HL)` then `DAA`.' },
      { type: 'text', text: '`INC HL`, `INC DE` and `DJNZ` leave Carry alone, so a borrow or a carry reaches the next byte. Clear Carry with `OR A` before the first one.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD DE,balance
        LD HL,spend
        LD B,2          ; two bytes, four digits
        OR A            ; no borrow yet
next:   LD A,(DE)
        SBC A,(HL)
        DAA             ; back to two decimal digits
        LD (DE),A
        INC DE
        INC HL
        DJNZ next
        HALT
balance: DB 0x33,0x21   ; 2133
spend:  DB 0x38,0x12    ; 1238, so balance becomes 0895`,
      },
      { type: 'text', text: 'Printing needs no division: each half of a byte is a digit. Print the high half (four `RRCA`, then `AND 0x0F`), then the low half, adding `\'0\'` to each.' },
    ],
    task: ['Create a three-byte BCD number called score holding 004256, lowest pair first.', 'Print all six digits, highest first.'],
    starterCode: startWithScreen('define score after HALT, then print it'),
    hints: hints(
      ['score: DB 0x56,0x42,0x00. Start HL at the last byte and go down with DEC HL.', 'Write a loop of three: print the high half of (HL), then the low half.'],
      'Walk from the top byte down, printing two digits for each.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        LD HL,score+2   ; highest pair
        LD B,3
next:   LD A,(HL)
        RRCA
        RRCA
        RRCA
        RRCA
        AND 0x0F
        ADD A,'0'
        RST 0x10
        LD A,(HL)
        AND 0x0F
        ADD A,'0'
        RST 0x10
        DEC HL
        DJNZ next
        HALT
score:  DB 0x56,0x42,0x00`,
    ),
    tests: [
      { name: '004256', expect: { output: '004256' } },
      { name: '987601', setup: { memory: { score: [0x01, 0x76, 0x98] } }, expect: { output: '987601' } },
    ],
  },
  {
    id: 'digit-rotates',
    title: 'Moving decimal digits: RLD and RRD',
    module: 'Loops',
    intro: '`RLD` ("rotate left decimal") and `RRD` ("rotate right decimal") move decimal digits between A and a byte of memory.',
    content: [
      { type: 'text', text: 'A BCD byte holds two digits. `RLD` and `RRD` move digits between such a byte in memory, `(HL)`, and A.' },
      { type: 'text', text: 'Think of three digits in a row: the right-hand digit of A, then the two digits of `(HL)`. `RLD` ("rotate left decimal") moves all three one place left, and the one that drops off the left goes round to the right. `RRD` moves them one place right. The left-hand digit of A never changes.' },
      { type: 'table', head: ["When", "A", "(HL)", "The three digits"], rows: [["before", "0x07", "0x12", "7 1 2"], ["after RLD", "0x01", "0x27", "1 2 7"], ["after RRD instead", "0x02", "0x71", "2 7 1"]] },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,value
        LD A,0x07
        RLD             ; A = 0x01, (HL) = 0x27
        RRD             ; puts both back: A = 0x07, (HL) = 0x12
        HALT
value:  DB 0x12`,
      },
    ],
    task: ['The three bytes labelled total hold a six-digit BCD number, highest byte first. Multiply it by 10 (shift every digit one place left, bringing in 0).'],
    starterCode: START + '\n\ntotal:  DB 0x00,0x12,0x34',
    hints: hints(
      ['RLD the last byte first with A = 0. The digit pushed out of that byte ends up in A, ready to go into the byte before it.', 'Three RLDs, with DEC HL between them.'],
      'Work from the lowest byte to the highest.',
      `        ORG 0x8000
        LD HL,total+2
        LD B,3
        XOR A
next:   RLD
        DEC HL
        DJNZ next
        HALT
total:  DB 0x00,0x12,0x34`,
    ),
    requires: { words: ['rld'] },
    tests: [
      { name: '1234', expect: { memory: { total: [0x01, 0x23, 0x40] } } },
      { name: '98765', setup: { memory: { total: [0x09, 0x87, 0x65] } }, expect: { memory: { total: [0x98, 0x76, 0x50] } } },
    ],
  },
]
