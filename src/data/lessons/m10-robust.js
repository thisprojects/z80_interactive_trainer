import { startWith, startWithScreen, hints, PRINT_HEX } from './helpers.js'

export default [
  {
    id: 'guard-loops',
    title: 'Guarding against bad input',
    module: 'Errors, debugging and planning',
    intro: 'Check for the awkward cases before the code can go wrong. The classic one: `DJNZ` with B = 0.',
    content: [
      { type: 'text', text: 'Most bugs live at the edges: an empty list, a count of zero, a value at its maximum. A `DJNZ` loop subtracts first, so entering it with B = 0 wraps to 255 and repeats 256 times instead of none. If a count might be zero, test it before the loop and jump past it.' },
      { type: 'compare', high: 'for i in range(n):\n    show("*")', z80: '        INC B\n        DEC B\n        JR Z,done\nloop:   LD A,\'*\'\n        RST 0x10\n        DJNZ loop\ndone:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,3          ; try 0 here: nothing is printed
        INC B
        DEC B           ; sets Z if B is 0, leaves B alone
        JR Z,done       ; nothing to do
loop:   LD A,'*'
        RST 0x10
        DJNZ loop
done:   HALT`,
        prints: '***',
      },
      { type: 'tip', text: '`INC B` then `DEC B` is a small trick to test B without changing it. `LD A,B` followed by `OR A` does the same job through A.' },
    ],
    task: ['C holds a number from 0 to 7 and B a count from 0 to 5.', 'Double C, B times. For a count of 0, C must not change.'],
    starterCode: startWith('C holds a number, B how many times to double it'),
    hints: hints(
      ['SLA C doubles C. A DJNZ loop entered with B = 0 would double it 256 times.', 'INC B then DEC B sets the Zero flag if B was 0, without changing B.'],
      'Skip the loop when B is zero.',
      `        ORG 0x8000
        INC B
        DEC B           ; Z set if B = 0
        JR Z,done
loop:   SLA C
        DJNZ loop
done:   HALT`,
    ),
    tests: [[3, 5, 40], [0, 5, 5], [1, 7, 14], [5, 1, 32]].map(([b, c, result]) => ({
      name: `${c} doubled ${b} times`,
      setup: { registers: { BC: (b << 8) | c } },
      expect: { registers: { C: result } },
    })),
  },
  {
    id: 'carry-errors',
    title: 'Reporting errors with the Carry flag',
    module: 'Errors, debugging and planning',
    intro: 'Assembly has no exceptions. A common convention is for a subroutine to return an error in the Carry flag.',
    content: [
      { type: 'text', text: 'What should a subroutine do if it cannot finish, for example when asked to divide by zero? Many Z80 programs use the Carry flag as a success/failure signal: Carry clear means OK, Carry set means error. The subroutine sets or clears Carry just before `RET`, and the caller checks it with `JR C`.' },
      { type: 'text', text: '`SCF` ("set carry flag") sets the Carry flag and `CCF` ("complement carry flag") flips it. To clear it, use `OR A` (or `AND A`), which also leaves A unchanged.' },
      { type: 'compare', high: 'try:\n    r = divide(a, b)\nexcept ZeroDivisionError:\n    show("E")', z80: '        CALL divide\n        JR C,error\n        ; use A\n        HALT\nerror:  ; handle it\n        HALT\ndivide: ; the routine\n        RET' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,0
        CALL check_not_zero
        JR C,failed     ; carry set means error
        LD A,'k'
        JR show
failed: LD A,'E'
show:   RST 0x10        ; prints E
        HALT

; check_not_zero: carry set if A is zero
check_not_zero:
        OR A            ; Z set if A is 0 (and clears carry)
        RET NZ          ; fine: carry is clear
        SCF             ; it was zero: set carry
        RET`,
        prints: 'E',
      },
      { type: 'tip', text: 'Decide which flag value means error and use it everywhere. Document it above each subroutine so callers know to check.' },
    ],
    task: ['The starter program already calls a subroutine called divide and prints the answer, or the letter E if Carry is set.', 'Write divide: it divides A by B (repeated subtraction), leaves the quotient in A and clears Carry. If B is 0 it must set Carry instead.'],
    starterCode: `        ORG 0x8000
        ; A and B hold the dividend and the divisor
        CALL divide
        PUSH AF         ; keep the quotient and the carry flag
        LD A,2
        CALL 0x1601     ; open the main screen channel
        POP AF
        JR C,error
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; print the quotient
        HALT
error:  LD A,'E'
        RST 0x10
        HALT

; divide: A = A / B, carry clear on success. Carry set if B is 0.
divide:
        RET
`,
    requires: { call: { label: 'divide', min: 1 } },
    hints: hints(
      ['Test B for zero first. INC B then DEC B leaves B alone but sets the Zero flag if B was 0.', 'Then divide by repeated subtraction, like the earlier divide-by-7 lesson. OR A before RET clears Carry, and SCF sets it.'],
      'Zero check, a subtraction loop, and Carry set or cleared before RET.',
      `        ORG 0x8000
        CALL divide
        PUSH AF         ; keep the quotient and the carry flag
        LD A,2
        CALL 0x1601     ; open the main screen channel
        POP AF
        JR C,error
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3
        HALT
error:  LD A,'E'
        RST 0x10
        HALT

divide:
        INC B
        DEC B           ; is B zero? (B unchanged)
        JR Z,fail
        LD C,0          ; quotient
again:  CP B
        JR C,finished   ; A < B: done
        SUB B
        INC C
        JR again
finished:
        LD A,C
        OR A            ; clear carry
        RET
fail:   SCF             ; report the error
        RET`,
    ),
    tests: [
      { name: '20 / 4', setup: { registers: { A: 20, B: 4 } }, expect: { output: '5' } },
      { name: '9 / 2', setup: { registers: { A: 9, B: 2 } }, expect: { output: '4' } },
      { name: '0 / 5', setup: { registers: { A: 0, B: 5 } }, expect: { output: '0' } },
      { name: '255 / 1', setup: { registers: { A: 255, B: 1 } }, expect: { output: '255' } },
      { name: 'divide by zero', setup: { registers: { A: 7, B: 0 } }, expect: { output: 'E' } },
      { name: 'divide by zero with Carry clear beforehand', setup: { registers: { A: 7, B: 0, F: 0 } }, expect: { output: 'E' } },
    ],
  },
  {
    id: 'debugging',
    title: 'Finding bugs',
    module: 'Errors, debugging and planning',
    intro: 'Programs rarely work first time. Learn the usual suspects and how to see what the program is really doing.',
    content: [
      { type: 'text', text: 'The processor does exactly what you wrote, which is sometimes not what you meant. Most assembly bugs come from a short list:' },
      {
        type: 'table',
        head: ['Bug', 'Symptom'],
        rows: [
          ['Off by one', 'a loop runs one time too many or too few'],
          ['Value never initialised', 'a total starts from a leftover number'],
          ['Pointer not advanced', 'the same element is used again and again'],
          ['Register overwritten', 'a value you needed has changed'],
          ['Unbalanced PUSH/POP', 'RET jumps somewhere strange'],
          ['DJNZ entered with B = 0', 'the loop runs 256 times'],
        ],
      },
      { type: 'text', text: 'To see what is happening, print! Add a print of the value inside the loop to show how it changes, run it, and compare with what you expected. Printing a number with the ROM routines destroys A, BC, DE, HL and the flags, so wrap the print in `PUSH`/`POP` to keep the ones you need. Remove the extra prints once it works.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD B,3
        XOR A
loop:   ADD A,B
        PUSH AF         ; save the total and the counter...
        PUSH BC
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; debug: show the running total
        LD A,13
        RST 0x10
        POP BC          ; ...and put them back
        POP AF
        DJNZ loop
        HALT`,
        caption: 'The totals printed are 3, 5 and 6. If you expected something else, you have found where it goes wrong.',
        prints: '3\n5\n6\n',
      },
      { type: 'text', text: 'On a real Spectrum, an emulator such as Fuse also has a debugger: set a breakpoint at your `ORG` address, then step one instruction at a time, watching registers and memory. The first instruction that disagrees with what you expected is where the bug is.' },
    ],
    task: ['This program should print the sum of the four numbers in data (10) but it prints something else.', 'Find the two bugs and fix them. Edit the starter code rather than rewriting it from scratch.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        ; should print the sum of the four numbers in data
        LD HL,data+1
        LD B,3
        XOR A
sum:    ADD A,(HL)
        INC HL
        DJNZ sum
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3
        HALT
data:   DB 1,2,3,4
`,
    hints: hints(
      ['Print the total inside the loop (saving AF and BC with PUSH/POP) to watch it. What does it look like before the first number is added?', 'Count the numbers in data. Does the loop go round that many times?', 'Which byte does HL point at when the loop starts?'],
      'The pointer must start at the first number and the loop must run four times.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,data      ; bug 1: start at the first number
        LD B,4          ; bug 2: there are four numbers
        XOR A
sum:    ADD A,(HL)
        INC HL
        DJNZ sum
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3
        HALT
data:   DB 1,2,3,4`,
    ),
    tests: [{ name: 'prints 10', expect: { output: '10' } }],
  },
  {
    id: 'error-codes',
    title: 'Error codes in A',
    module: 'Errors, debugging and planning',
    intro: 'When a routine can fail in several ways, return a number that says which.',
    content: [
      { type: 'text', text: 'Carry says only that something went wrong. To say what, return 0 in A for success and a different number for each kind of failure. `OR A` then tests it: Z is set if all went well. The routine loses whatever was in A, so the caller keeps a copy of anything it still needs.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,7          ; index
        LD B,5          ; length
        CALL check
        LD C,A          ; C = 1: out of range
        HALT

; check: A = index, B = length. A = 0 if valid, 1 if not
check:  CP B
        JR NC,bad
        XOR A
        RET
bad:    LD A,1
        RET`,
      },
    ],
    task: ['Write a subroutine called check_age for the number in A.', 'Return 0 if it is from 18 to 65, 1 if it is below 18 and 2 if it is above 65.', 'Call it once and leave the result in A.'],
    starterCode: startWith('A = age'),
    hints: hints(
      ['CP 18 then JR C catches the young. CP 66 then JR NC catches the old.', 'Each outcome loads its own code and returns.'],
      'Two comparisons, three exits.',
      `        ORG 0x8000
        CALL check_age
        HALT

check_age:
        CP 18
        JR C,young
        CP 66
        JR NC,old
        XOR A
        RET
young:  LD A,1
        RET
old:    LD A,2
        RET`,
    ),
    requires: { call: { label: 'check_age', min: 1 } },
    tests: [17, 18, 65, 66].map((age) => ({ name: `age ${age}`, setup: { registers: { A: age } }, expect: { registers: { A: age < 18 ? 1 : age > 65 ? 2 : 0 } } })),
  },
  {
    id: 'passing-errors',
    title: 'Passing errors up: RET C',
    module: 'Errors, debugging and planning',
    intro: 'Nothing travels by itself: a routine that calls another must pass a failure on.',
    content: [
      { type: 'text', text: 'There are no exceptions. When the routine you called reports failure in Carry, `RET C` returns at once with Carry still set, so your own caller sees the same signal. A routine can add failures of its own with `SCF`, and clears Carry with `OR A` on success.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,0          ; no items
        LD D,0
        CALL report
        LD C,0
        JR NC,fine
        LD C,1          ; C = 1: it failed
fine:   HALT
report: CALL count      ; may fail
        RET C           ; pass the failure up
        LD D,1          ; only reached on success
        RET             ; Carry is still clear
count:  LD A,B
        OR A            ; also clears Carry
        JR Z,none
        RET
none:   SCF             ; failure
        RET`,
      },
    ],
    task: ['take subtracts B from A and sets Carry if B is the larger. It is given.', 'Write take_two: it subtracts B and then C from A, stopping at the first failure. Carry is set if either failed.', 'Call take_two once, then set D to 1 if it failed and 0 if it did not.'],
    starterCode: `        ORG 0x8000
        ; A = stock, B and C = two orders

        HALT

; take: A = A - B, Carry set if B was more than A
take:   SUB B
        RET
`,
    hints: hints(
      ['take only works with B, so copy C into B for the second go.', 'After the first CALL take, RET C. Then LD B,C and CALL take again.'],
      'Call, pass on failure, call again.',
      `        ORG 0x8000
        LD D,0
        CALL take_two
        JR NC,done
        LD D,1
done:   HALT

take_two:
        CALL take
        RET C           ; first order failed
        LD B,C
        CALL take       ; its Carry is our answer
        RET

take:   SUB B
        RET`,
    ),
    requires: { call: { label: 'take_two', min: 1 } },
    tests: [
      { name: 'both fit', setup: { registers: { A: 10, BC: 0x0304 } }, expect: { registers: { D: 0, A: 3 } } },
      { name: 'first too big', setup: { registers: { A: 2, BC: 0x0501 } }, expect: { registers: { D: 1 } } },
      { name: 'second too big', setup: { registers: { A: 5, BC: 0x0309 } }, expect: { registers: { D: 1 } } },
    ],
  },
  {
    id: 'failing-loudly',
    title: 'Failing loudly',
    module: 'Errors, debugging and planning',
    intro: 'For an error nothing can recover from, say what happened and stop.',
    content: [
      { type: 'text', text: 'Carrying on with damaged data only makes the fault harder to trace. Print a message, then `DI` and `HALT`. `HALT` makes the processor wait for a signal called an interrupt, and `DI` ("disable interrupts") stops that signal getting through, so the program stays there. On a Spectrum you would have to reset.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,message
        JP fatal
fatal:  LD A,(HL)
        OR A
        JR Z,stop
        RST 0x10
        INC HL
        JR fatal
stop:   DI
        HALT
message: DB "Bad table",0`,
        prints: 'Bad table',
      },
      { type: 'tip', text: 'Use return codes for errors the caller can sensibly handle, and a fatal stop for the ones it cannot. `JP`, not `CALL`, goes to the fatal routine: there is no coming back.' },
    ],
    task: ['B holds the size of a table. If it is 0, print EMPTY and stop for good.', 'Otherwise print OK and stop.'],
    starterCode: startWithScreen('B = table size'),
    hints: hints(
      ['Test B with INC B then DEC B, which sets Z when B is 0.', 'Two strings and one print loop. Both paths end with DI and HALT.'],
      'Choose the message, then share the printing.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        LD HL,empty
        INC B
        DEC B
        JR Z,show
        LD HL,ok
show:   LD A,(HL)
        OR A
        JR Z,stop
        RST 0x10
        INC HL
        JR show
stop:   DI
        HALT
empty:  DB "EMPTY",0
ok:     DB "OK",0`,
    ),
    tests: [
      { name: 'empty', setup: { registers: { B: 0 } }, expect: { output: 'EMPTY' } },
      { name: 'not empty', setup: { registers: { B: 3 } }, expect: { output: 'OK' } },
    ],
  },
  {
    id: 'memory-dump',
    title: 'Dumping memory and registers',
    module: 'Errors, debugging and planning',
    intro: 'Seeing the bytes is the quickest way to check that data is what you think it is.',
    content: [
      { type: 'text', text: 'A dump prints a run of bytes in hex. Write one routine that prints A as two hex digits (the method from the hexadecimal lesson), then loop over the bytes. `RST 0x10` keeps BC and HL, so the count and the pointer survive the printing.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,(data)
        CALL print_hex  ; prints 48
        HALT
${PRINT_HEX}
data:   DB "Hi"`,
        prints: '48',
      },
      { type: 'tip', text: '`print_hex` does not end with its own `RET`. It runs straight on into `nibble`, whose `RET` returns for both.' },
      { type: 'tip', text: 'The same routine shows a register part way through a program. To leave everything as it was: `PUSH AF`, copy the register into A, `CALL print_hex`, then `POP AF`.' },
    ],
    task: ['Create a block called bytes holding 0x48, 0x69 and 0x0F.', 'Print the three bytes in hex, with a space after each.'],
    starterCode: startWithScreen('dump the block called bytes'),
    hints: hints(
      ['Point HL at bytes and set B to 3 after opening the screen. Loop: load (HL), call print_hex, print a space, INC HL, DJNZ.', 'Use the print_hex routine from the example as it is.'],
      'The example routine inside a counted loop.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        LD HL,bytes
        LD B,3
next:   LD A,(HL)
        CALL print_hex
        LD A,' '
        RST 0x10
        INC HL
        DJNZ next
        HALT
${PRINT_HEX}
bytes:  DB 0x48,0x69,0x0F`,
    ),
    tests: [
      { name: 'the three bytes', expect: { output: '48 69 0F' } },
      { name: 'other bytes', setup: { memory: { bytes: [0x00, 0xa5, 0xff] } }, expect: { output: '00 A5 FF' } },
    ],
  },
  {
    id: 'assertions',
    title: 'Assertions and test data',
    module: 'Errors, debugging and planning',
    intro: 'Make the program check itself, with inputs chosen to catch mistakes.',
    content: [
      { type: 'text', text: 'An assertion compares a result with the answer you expect and complains only when they differ. A test only proves something if its inputs could make the code fail: try the smallest and largest values, the values just outside them, the exact limit of each comparison, and a list that is empty or has one item.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,5
        ADD A,A         ; the code under test
        LD B,11         ; what we expect (wrong on purpose)
        CALL assert
        HALT
; assert: silent if A = B, else prints X
assert: CP B
        RET Z
        LD A,'X'
        RST 0x10
        RET`,
        prints: 'X',
      },
    ],
    task: ['double doubles A. Test it: B holds how many tests there are, and HL points at pairs of bytes (input, expected).', 'Count the failing pairs in C.'],
    starterCode: `        ORG 0x8000
        ; HL = pairs of (input, expected), B = number of pairs

        HALT

double: ADD A,A
        RET
`,
    hints: hints(
      ['For each pair: load the input into A, call double, step HL on to the expected byte and CP (HL).', 'INC C when the compare is not zero, then INC HL to reach the next pair.'],
      'One pass over the pairs.',
      `        ORG 0x8000
        LD C,0
next:   LD A,(HL)       ; input
        CALL double
        INC HL
        CP (HL)         ; expected
        JR Z,ok
        INC C
ok:     INC HL
        DJNZ next
        HALT
double: ADD A,A
        RET`,
    ),
    requires: { call: { label: 'double', min: 1 } },
    tests: [
      { name: 'all pass', setup: { registers: { HL: 0x9000, B: 3 }, memory: { 0x9000: [0, 0, 5, 10, 128, 0] } }, expect: { registers: { C: 0 } } },
      { name: 'two wrong', setup: { registers: { HL: 0x9000, B: 3 }, memory: { 0x9000: [1, 3, 5, 10, 7, 7] } }, expect: { registers: { C: 2 } } },
    ],
  },
  {
    id: 'planning',
    title: 'Planning a bigger program',
    module: 'Errors, debugging and planning',
    intro: 'Write the main program first, with stand-ins for the routines you have not written yet.',
    content: [
      { type: 'text', text: 'Before coding, list the inputs, outputs and errors, and describe the steps in a few lines of English. Split the job into small routines with one task each. Let a routine report a problem and leave its caller to decide what to do.' },
      { type: 'text', text: 'Then work from the top down. The main program calls routines that do not exist yet. Each starts life as a stub that only proves it was reached. Replace the stubs one at a time, running the program after each, so a new fault is almost always in the newest routine.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        CALL read       ; 1. get the data
        CALL work       ; 2. process it
        CALL show       ; 3. print the result
        HALT
read:   LD A,'r'        ; stub
        RST 0x10
        RET
work:   LD A,'w'        ; stub
        RST 0x10
        RET
show:   LD A,'s'        ; stub
        RST 0x10
        RET`,
        prints: 'rws',
      },
    ],
    task: ['Build a program from three subroutines: load_score puts 40 in C, add_bonus adds 15 to C, and show_score prints C as a number.', 'The main program calls them in that order.'],
    starterCode: startWithScreen('call load_score, add_bonus, show_score'),
    hints: hints(
      ['Write the three CALLs first, then each routine. C is not touched by RST or CALL.', 'show_score: LD B,0 then the two ROM calls, with the number already in C.'],
      'Three short routines and three calls.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        CALL load_score
        CALL add_bonus
        CALL show_score
        HALT
load_score:
        LD C,40
        RET
add_bonus:
        LD A,C
        ADD A,15
        LD C,A
        RET
show_score:
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3
        RET`,
    ),
    requires: { call: { label: 'add_bonus', min: 1 } },
    tests: [{ name: 'prints 55', expect: { output: '55' } }],
  },
]
