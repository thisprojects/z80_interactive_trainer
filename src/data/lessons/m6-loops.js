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
    task: ['Print the equals sign (`=`) ten times in a row, so the screen shows `==========`.', 'Use register B as the counter: start it at 0 and add 1 on each pass.', 'Use `CP` and a jump back to print one sign per pass, until B reaches 10.'],
    requires: { words: ['cp'] },
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; print ten = characters

        HALT
`,
    hints: hints(
      ['Use the loop from the example. Two things change.', 'Change the character that is printed and the number B is compared with.'],
      'The loop from the example, with = and 10.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,0          ; counter
loop:   LD A,'='
        RST 0x10
        INC B
        LD A,B
        CP 10
        JR NZ,loop
        HALT`,
    ),
    tests: [
      {"name": "ten of them", "expect": {"output": "=========="}},
    ],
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
    task: ['Use `DJNZ` to print twelve `#` characters on one line.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; print twelve # characters

        HALT
`,
    hints: hints(
      ['Use the loop from the example. Two things change.', 'Load B with the number of characters you want.'],
      'The loop from the example, with # and 12.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,12
loop:   LD A,'#'
        RST 0x10
        DJNZ loop
        HALT`,
    ),
    tests: [
      {"name": "twelve of them", "expect": {"output": "############"}},
    ],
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
      { type: 'text', text: 'The Z80 has no multiply instruction. With `ADD`, one instruction can only multiply by 2: `ADD A,A` adds A to itself, which doubles it. It is a left shift, like `SLA A`, but takes 4 T-states (ticks of the processor clock) where `SLA A` takes 8.' },
      { type: 'text', text: 'A loop builds an answer one pass at a time.\nTo add up 5, 3 and 2, start at `0` and the answer goes 5, 8, 10.\nTo multiply the same numbers, start at `1` and it goes 5, 15, 30. Starting at `0` fails, because `0` times any number is `0`.' },
      { type: 'text', text: 'A power has two parts. In "2 to the power 4", 2 is the base: the number you multiply by. 4 is the exponent: how many times you multiply. So the answer is 2 x 2 x 2 x 2 = 16.' },
      { type: 'text', text: 'B holds the exponent: the number of passes. A holds the answer, so it starts at `1`.' },
      { type: 'table', head: ['Pass', 'Sum', 'A afterwards'], rows: [['start', 'none yet', '1'], ['1', '1 x 2', '2'], ['2', '2 x 2', '4'], ['3', '4 x 2', '8'], ['4', '8 x 2', '16']] },
      { type: 'compare', high: 'result = 1\nfor i in range(4):\n    result = result * 2', z80: '        LD A,1\n        LD B,4\nloop:   ADD A,A\n        DJNZ loop' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,1
        LD B,4          ; the exponent: four passes
loop:   ADD A,A         ; multiply by the base, 2
        DJNZ loop
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; 2 to the power 4 = 16
        HALT`,
        prints: '16',
      },
      { type: 'tip', text: 'To multiply A by 3, copy it, double A, then add the copy.' },
    ],
    task: ['Work out a power with base 3. Register B holds the exponent, from 1 to 5.', 'Start A at `1`, then multiply it by 3 once for each count in B.', 'Put 3 to the power B in register A (3, 9, 27, 81 or 243).'],
    starterCode: startWith('B contains the exponent, from 1 to 5'),
    hints: hints(
      ['Start A at 1. The loop needs one pass for each count in B, and each pass multiplies A by the base, 3.', 'To multiply A by 3, copy it to C, double A, then add C.'],
      'A loop of B passes, each one multiplying A by 3.',
      `        ORG 0x8000
        LD A,1
loop:   LD C,A          ; keep a copy of the answer so far
        ADD A,A         ; x2
        ADD A,C         ; x3: one pass has multiplied by the base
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
    task: ['Print four rows of five stars.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; RST 0x10 prints the character in A
        ; newline: LD A,13 / RST 0x10

        HALT
`,
    hints: hints(
      ['Use the loops from the example. Only the two numbers change.', 'C counts the rows and B counts the stars in one row.'],
      'The example with 4 rows of 5.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,4          ; rows
row:    LD B,5          ; stars in each row
col:    LD A,'*'
        RST 0x10
        DJNZ col
        LD A,13
        RST 0x10
        DEC C
        JR NZ,row
        HALT`,
    ),
    tests: [
      {"name": "four rows of five", "expect": {"output": "*****\n*****\n*****\n*****"}},
    ],
  },
  {
    id: 'flag-rules',
    title: 'Which instructions set flags',
    module: 'Loops',
    intro: 'A conditional jump tests a flag. Not every instruction changes the flags, so the flag may be left over from an earlier one.',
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
    task: ['BC holds a number, from 1 upwards. It can be more than 255. HL starts at `0`.', 'Use a loop to add 2 to HL once for each count in BC.', 'For example, if BC is `300`, HL ends up as `600`.'],
    starterCode: startWith('BC holds how many times to loop, HL starts at 0'),
    hints: hints(
      ['Change the loop in the example so that each pass adds 2 instead of 1.', 'Two INC HL instructions add 2. Keep the LD A,B and OR C test.'],
      'The loop from the example, with INC HL twice.',
      `        ORG 0x8000
loop:   INC HL
        INC HL          ; 2 added on this pass
        DEC BC          ; sets no flags
        LD A,B
        OR C            ; is BC zero?
        JR NZ,loop
        HALT`,
    ),
    tests: [1, 256, 600].map((n) => ({
      name: `BC = ${n}`,
      setup: { registers: { HL: 0, BC: n } },
      expect: { registers: { HL: n * 2 } },
    })),
  },
  {
    id: 'shift-multiply',
    title: 'Multiplying with shift and add',
    module: 'Loops',
    intro: 'Repeated addition can take 255 passes. Working through the bits of one number takes eight.',
    content: [
      { type: 'text', text: 'Take 19 x 5. The number being multiplied, 19, is called the multiplicand. The other, 5, is the multiplier. We work through the bits of the multiplier: 5 is `%101`.' },
      { type: 'text', text: 'Start with a total of 0. For each bit of 5, starting on the left:\n1. Double the total.\n2. If the bit is 1, add 19.' },
      { type: 'table', head: ['Bit of 5', 'Double the total', 'Add 19?', 'Total'], rows: [['1', '0', 'yes', '19'], ['0', '38', 'no', '38'], ['1', '76', 'yes', '95']] },
      { type: 'text', text: 'The program below works out 19 x 23. A holds the multiplier, 23, and DE holds 19. `ADD HL,HL` doubles the total, and `RLCA` moves the next bit of A into Carry. A has eight bits, so there are eight passes.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,23         ; the multiplier
        LD DE,19        ; the multiplicand, as 16 bits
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
        CALL 0x2DE3     ; 19 x 23 = 437
        HALT`,
        prints: '437',
      },
      { type: 'tip', text: 'When one number is fixed you need no loop at all. Times 10 is: double, double, add the original, double.' },
    ],
    task: ['Register A is already loaded with the multiplier, a number from 0 to 255.', 'The multiplicand is 100. It is not provided, so load it into DE yourself.', 'Use the loop from the example, and leave the product (the answer) in HL.'],
    starterCode: startWith('A contains the multiplier'),
    hints: hints(
      ['A is already the multiplier. The multiplicand is 100.', 'Load DE with 100 and HL with 0, then use the eight passes from the example.'],
      'The loop from the example, with DE = 100.',
      `        ORG 0x8000
        LD DE,100       ; the multiplicand
        LD HL,0         ; the total
        LD B,8
step:   ADD HL,HL
        RLCA
        JR NC,skip
        ADD HL,DE
skip:   DJNZ step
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
    task: ['Print the eight bits of `%10110101`, lowest bit first.'],
    starterCode: startWithScreen('load C with %10110101 and B with 8'),
    hints: hints(
      ['Use the loop from the example. Only the shift changes.', 'SRL gives the lowest bit first.'],
      'The example, shifting right.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD C,%10110101
        LD B,8
next:   SRL C           ; lowest bit into Carry
        LD A,'0'
        JR NC,show
        LD A,'1'
show:   RST 0x10
        DJNZ next
        HALT`,
    ),
    tests: [{ name: 'lowest bit first', expect: { output: '10101101' } }],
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
    task: ['D holds a number from 0 to 255. Divide it by 10, using the loop from the example.', 'Leave the answer in D and the remainder in A.'],
    starterCode: `        ORG 0x8000

        ; D holds a number

        HALT
`,
    hints: hints(
      ['Only the divisor differs from the example, and D is already loaded.', 'Load C with 10, clear A, then run the same eight passes.'],
      'The loop from the example, with C = 10.',
      `        ORG 0x8000
        LD C,10         ; divisor
        XOR A           ; remainder
        LD B,8
step:   SLA D
        RLA
        CP C
        JR C,small
        SUB C
        INC D
small:  DJNZ step
        HALT`,
    ),
    tests: [
      {"name": "47 / 10", "setup": {"registers": {"D": 47}}, "expect": {"registers": {"D": 4, "A": 7}}},
      {"name": "0 / 10", "setup": {"registers": {"D": 0}}, "expect": {"registers": {"D": 0, "A": 0}}},
      {"name": "99 / 10", "setup": {"registers": {"D": 99}}, "expect": {"registers": {"D": 9, "A": 9}}},
      {"name": "255 / 10", "setup": {"registers": {"D": 255}}, "expect": {"registers": {"D": 25, "A": 5}}},
    ],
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
    task: ['B holds a number from 0 to 15. Print it as one hex digit, using capital letters.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; B holds a number from 0 to 15

        HALT
`,
    hints: hints(
      ['The example does this for the number 11. Your number is in B.', 'Copy B into A, then follow the example.'],
      'The example, starting from B.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,B
        ADD A,'0'
        CP '9' + 1
        JR C,show
        ADD A,7         ; skip to the letters
show:   RST 0x10
        HALT`,
    ),
    tests: [
      {"name": "0", "setup": {"registers": {"B": 0}}, "expect": {"output": "0"}},
      {"name": "9", "setup": {"registers": {"B": 9}}, "expect": {"output": "9"}},
      {"name": "10", "setup": {"registers": {"B": 10}}, "expect": {"output": "A"}},
      {"name": "15", "setup": {"registers": {"B": 15}}, "expect": {"output": "F"}},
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
      { type: 'text', text: 'A long BCD number is stored two digits per byte, lowest pair first. Work through it a byte at a time, starting with the lowest. To subtract, use `SBC A,(HL)` then `DAA`. To add, use `ADC A,(HL)` then `DAA`.\nDE can be a second pointer: `LD A,(DE)` reads the byte at its address and `LD (DE),A` writes it.' },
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
    task: ['Create two BCD numbers of two bytes each, lowest pair first: `total` holding 1238 and `extra` holding 0895.', 'Add `extra` to `total`.'],
    starterCode: `        ORG 0x8000

        ; define total and extra with DB after HALT

        HALT
`,
    hints: hints(
      ['Use the loop from the example, but add instead of subtract.', 'Use ADC A,(HL) then DAA. Point DE at total and HL at extra.'],
      'The loop from the example, with ADC instead of SBC.',
      `        ORG 0x8000
        LD DE,total
        LD HL,extra
        LD B,2
        OR A            ; no carry yet
next:   LD A,(DE)
        ADC A,(HL)
        DAA
        LD (DE),A
        INC DE
        INC HL
        DJNZ next
        HALT
total:  DB 0x38,0x12    ; 1238
extra:  DB 0x95,0x08    ; 0895`,
    ),
    tests: [
      {"name": "1238 + 0895", "expect": {"memory": {"total": [51, 33]}}},
      {"name": "other numbers", "setup": {"memory": {"total": [1, 80], "extra": [153, 0]}}, "expect": {"memory": {"total": [0, 81]}}},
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
