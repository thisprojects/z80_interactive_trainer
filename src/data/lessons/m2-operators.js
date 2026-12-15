import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Arithmetic and bits',
    intro: 'The `ADD` ("add") instruction adds a number or a register to A.',
    content: [
      { type: 'text', text: 'Most arithmetic works on register A, the accumulator. `ADD A,x` adds `x` to A and leaves the answer in A. The `x` can be another register or a plain number.' },
      { type: 'compare', high: 'a = a + b', z80: 'ADD A,B' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,20
        LD B,22
        ADD A,B         ; A = 20 + 22 = 42
        ADD A,8         ; A = 42 + 8 = 50
        HALT`,
      },
      { type: 'tip', text: 'A is both an input and the place the answer lands, so the old value of A is gone after an ADD. Copy it elsewhere first if you still need it.' },
    ],
    task: ['Registers A and B hold numbers. Add B to A, then add 10 more.', 'Leave the total in A. You may assume it is no more than 255.'],
    starterCode: startWith('A and B contain numbers'),
    hints: hints(
      ['ADD A,B adds B to A.', 'A second ADD can add a plain number.'],
      'One ADD with a register, one with a number.',
      `        ORG 0x8000
        ADD A,B         ; A = A + B
        ADD A,10        ; A = A + 10
        HALT`,
    ),
    tests: [
      { name: '3 + 4 + 10', setup: { registers: { A: 3, B: 4 } }, expect: { registers: { A: 17 } } },
      { name: '100 + 55 + 10', setup: { registers: { A: 100, B: 55 } }, expect: { registers: { A: 165 } } },
      { name: '0 + 0 + 10', setup: { registers: { A: 0, B: 0 } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'subtracting',
    title: 'Subtracting numbers',
    module: 'Arithmetic and bits',
    intro: 'The `SUB` ("subtract") instruction takes a value away from A.',
    content: [
      { type: 'text', text: 'Subtraction also works on A. `SUB x` takes `x` away from A. Unlike ADD there is no `A,` in front: the accumulator is understood.' },
      { type: 'compare', high: 'a = a - b', z80: 'SUB B' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,50
        LD B,8
        SUB B           ; A = 50 - 8 = 42
        SUB 2           ; A = 42 - 2 = 40
        HALT`,
      },
      { type: 'tip', text: 'The order matters: `SUB B` means A minus B, never B minus A. If the answer would be below zero, the byte wraps around to the top of the range.' },
    ],
    task: ['Subtract B from A, then subtract 1 more, leaving the answer in A.', 'A is always at least B + 1.'],
    starterCode: startWith('A and B contain numbers, A > B'),
    hints: hints(
      ['SUB B subtracts register B from A.', 'A second SUB takes away the extra 1.'],
      'One SUB with a register and one with a number.',
      `        ORG 0x8000
        SUB B           ; A = A - B
        SUB 1           ; A = A - 1
        HALT`,
    ),
    tests: [
      { name: '10 - 3 - 1', setup: { registers: { A: 10, B: 3 } }, expect: { registers: { A: 6 } } },
      { name: '50 - 49 - 1', setup: { registers: { A: 50, B: 49 } }, expect: { registers: { A: 0 } } },
      { name: '200 - 100 - 1', setup: { registers: { A: 200, B: 100 } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'wraparound',
    title: 'Bytes, wraparound and negative numbers',
    module: 'Arithmetic and bits',
    intro: 'A byte can also stand for a negative number, and counting past either end of its range wraps round.',
    content: [
      { type: 'text', text: 'The processor can read a byte in two ways. As unsigned numbers they mean 0 to 255. As signed numbers they are divided exactly in half: 128 values for zero and the positive numbers (0 to 127), and 128 values for the negative numbers (-128 to -1).' },
      { type: 'text', text: 'Think of the 256 values as a circle, like a clock face. Start at 0 and count up to 127: those are the positive numbers. One more step and you land on 128, which signed arithmetic reads as -128, the most negative number. Keep counting up through 129, 130 ... 254, 255 and the signed meaning climbs from -127 back towards -1. One more step after 255 and you are back at 0.' },
      { type: 'text', text: 'That last step is called wraparound, like a car odometer rolling over. It is normal behaviour, not an error.' },
      {
        type: 'table',
        head: ['Written as', 'Same byte as', 'Meaning if signed'],
        rows: [['-1', '255  0xFF', '-1'], ['-2', '254  0xFE', '-2'], ['-128', '128  0x80', '-128'], ['127', '127  0x7F', '127']],
      },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,-1         ; the assembler turns -1 into 255
        LD B,255        ; exactly the same byte
        LD C,-100       ; 156
        LD A,5
        NEG             ; A = 0 - A = -5, which is the byte 251
        HALT`,
      },
      { type: 'text', text: '`NEG` ("negate") negates A: it turns 5 into -5 (251) and -5 back into 5. It is the quick way to change a number\'s sign.' },
    ],
    task: ['Put -3 in register A.', 'Put -128 in register B.', 'Put the same byte as 200 in register C, but write it as a negative number.'],
    starterCode: START,
    hints: hints(
      ['LD accepts a negative number directly, for example LD A,-1.', 'A byte of 200 is 256 - 200 = 56 below the top of the range.'],
      '-3 is 253, -128 is 128, and 200 written negatively is -56.',
      `        ORG 0x8000
        LD A,-3         ; 253
        LD B,-128       ; 128
        LD C,-56        ; 200
        HALT`,
    ),
    tests: [{ name: 'A = 253, B = 128, C = 200', expect: { registers: { A: 253, B: 128, C: 200 } } }],
  },
  {
    id: 'inc-dec',
    title: 'Adding and taking away one',
    module: 'Arithmetic and bits',
    intro: '`INC` ("increment") and `DEC` ("decrement") add or take away exactly one, on any register.',
    content: [
      { type: 'text', text: 'Adding or removing one is so common that it has its own instructions. Unlike ADD and SUB they work on any register, not just A, and they change the register in place.' },
      { type: 'compare', high: 'b = b + 1\nb = b - 1', z80: 'INC B\nDEC B' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,5
        INC B           ; B = 6
        INC B           ; B = 7
        DEC B           ; B = 6
        HALT`,
      },
      { type: 'tip', text: 'INC and DEC change the register itself, so copy it first (with LD) if you need the original value as well.' },
    ],
    task: ['Register B holds a number from 1 to 254.', 'Put B + 1 into register C and B - 1 into register D.', 'Register B must keep its original value.'],
    starterCode: startWith('B contains a number from 1 to 254'),
    hints: hints(
      ['INC and DEC change the register in place, so copy B first.', 'Copy B into C and into D, then change the copies.'],
      'Copy first, then adjust each copy.',
      `        ORG 0x8000
        LD C,B
        INC C           ; C = B + 1
        LD D,B
        DEC D           ; D = B - 1
        HALT`,
    ),
    tests: [
      { name: 'B = 5', setup: { registers: { B: 5 } }, expect: { registers: { B: 5, C: 6, D: 4 } } },
      { name: 'B = 100', setup: { registers: { B: 100 } }, expect: { registers: { B: 100, C: 101, D: 99 } } },
    ],
  },
  {
    id: 'doubling-halving',
    title: 'Doubling and halving: shifts',
    module: 'Arithmetic and bits',
    intro: 'There is no multiply instruction. Shifting the bits left or right doubles or halves a number.',
    content: [
      { type: 'text', text: 'In decimal, moving every digit one place left multiplies the number by 10, so 42 becomes 420. Binary works the same way, but each place is worth 2, so moving every bit one place left doubles the number: `%101` (5) becomes `%1010` (10). `SLA r` ("shift left arithmetic") doubles a register, and `SRL r` ("shift right logical") halves it, dropping the remainder. `SRL` suits numbers from 0 to 255. A later lesson halves negative numbers.' },
      { type: 'compare', high: 'x = x * 2\nx = x // 2', z80: 'SLA A\nSRL A' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,5
        SLA A           ; 10
        SLA A           ; 20
        SRL A           ; 10
        HALT`,
      },
      { type: 'text', text: 'Because every shift is a doubling, a multiply by 2, 4, 8 and so on is just that many shifts. Other multipliers can be built from shifts and additions (times 10 is times 8 plus times 2), and a loop handles any number. You will meet both later.' },
      { type: 'tip', text: 'A shift that pushes a 1 out of the top (or bottom) leaves it in the Carry flag. A flag is a single yes-or-no bit that the processor sets to record what just happened. You will use flags in later lessons.' },
    ],
    task: ['Register A holds a number from 0 to 31.', 'Put A divided by 4 (rounded down) into register B.', 'Then multiply A by 8, leaving the answer in A.'],
    starterCode: startWith('A contains a number from 0 to 31'),
    hints: hints(
      ['Divide first, while A still holds the original number: copy A to B, then shift B.', 'Dividing by 4 is two right shifts. Multiplying by 8 is three left shifts.'],
      'Copy to B and halve it twice, then double A three times.',
      `        ORG 0x8000
        LD B,A
        SRL B           ; B = A / 2
        SRL B           ; B = A / 4
        SLA A           ; A * 2
        SLA A           ; A * 4
        SLA A           ; A * 8
        HALT`,
    ),
    tests: [
      { name: 'A = 5', setup: { registers: { A: 5 } }, expect: { registers: { A: 40, B: 1 } } },
      { name: 'A = 31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248, B: 7 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0, B: 0 } } },
    ],
  },
  {
    id: 'signed-halving',
    title: 'Halving signed numbers: SRA',
    module: 'Arithmetic and bits',
    intro: '`SRA r` ("shift right arithmetic") halves a signed number and keeps its sign.',
    content: [
      { type: 'text', text: '`SRL` fills the top bit with 0. That would turn a negative number into a positive one, because the top bit of a signed byte is its sign. `SRA r` copies the top bit back in instead, so the sign stays.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,-8         ; %11111000
        SRA A           ; -4 = %11111100: the sign is kept
        LD B,-8
        SRL B           ; 124 = %01111100: the sign is lost
        HALT`,
      },
      { type: 'text', text: 'As with `SRL`, the bit that falls off goes into Carry. A shift cannot divide exactly when there is a remainder. `SRA` rounds down, towards minus infinity, so -7 becomes -4 and not -3.' },
      { type: 'tip', text: 'There is no separate left version. `SLA` already doubles a signed number correctly, as long as the answer still fits in a byte.' },
    ],
    task: ['Register A holds a signed number.', 'Divide it by 8, rounding down, and leave the answer in A.'],
    starterCode: startWith('A contains a signed number'),
    hints: hints(
      ['Which of the two right shifts keeps the sign of a negative number?', 'Each shift right divides by 2, so dividing by 8 takes three of them.'],
      'SRA three times.',
      `        ORG 0x8000
        SRA A           ; A / 2
        SRA A           ; A / 4
        SRA A           ; A / 8, rounded down
        HALT`,
    ),
    tests: [
      { name: '100 becomes 12', setup: { registers: { A: 100 } }, expect: { registers: { A: 12 } } },
      { name: '-128 becomes -16', setup: { registers: { A: 128 } }, expect: { registers: { A: 240 } } },
      { name: '-9 rounds down to -2', setup: { registers: { A: 247 } }, expect: { registers: { A: 254 } } },
      { name: '-1 stays -1', setup: { registers: { A: 255 } }, expect: { registers: { A: 255 } } },
      { name: '0 stays 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'masks',
    title: 'AND, OR, XOR and flipping bits',
    module: 'Arithmetic and bits',
    intro: 'Bitwise instructions change individual bits of A. They are the tool for flags, masks and switches.',
    content: [
      { type: 'text', text: 'These instructions combine A with another value one bit at a time. Pair them with a "mask": a value whose 1 bits pick out the bits you care about.' },
      {
        type: 'table',
        head: ['Instruction', 'Effect', 'Use it to'],
        rows: [['AND x (logical AND)', '1 only where both are 1', 'keep some bits, clear the rest'], ['OR x (logical OR)', '1 where either is 1', 'switch bits on'], ['XOR x (exclusive OR)', '1 where they differ', 'toggle bits'], ['CPL (complement)', 'flips every bit of A', 'invert']],
      },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,%11001010
        AND %00001111   ; keep the low 4 bits:  00001010
        OR  %10000000   ; switch bit 7 on:      10001010
        XOR %00000010   ; toggle bit 1:         10001000
        CPL             ; flip everything:      01110111
        HALT`,
      },
      { type: 'tip', text: '`XOR A` makes A zero (every bit differs from itself), which is the usual quick way to clear it. `AND x`, `OR x` and `XOR x` only ever work on A.' },
    ],
    task: ['Register A holds a byte.', 'Keep only its low four bits (clear the high four).', 'Then switch bit 7 on, and finally flip every bit. Leave the result in A.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['A mask of %00001111 with AND keeps the low four bits.', 'OR with %10000000 switches bit 7 on. CPL flips all the bits.'],
      'AND, then OR, then CPL.',
      `        ORG 0x8000
        AND %00001111   ; keep the low four bits
        OR  %10000000   ; bit 7 on
        CPL             ; flip every bit
        HALT`,
    ),
    tests: [
      { name: 'A = 0xA5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0x7a } } },
      { name: 'A = 0xFF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0x70 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x7f } } },
    ],
  },
  {
    id: 'bit-twiddle',
    title: 'Setting and clearing single bits',
    module: 'Arithmetic and bits',
    intro: '`SET` ("set bit"), `RES` ("reset bit") and `BIT` ("test bit") work on one named bit of any register.',
    content: [
      { type: 'text', text: 'A byte is eight bits, numbered 0 (the right-hand, least significant bit) to 7. When you only want one bit you do not need a mask: `SET b,r` turns bit `b` on, `RES b,r` turns it off, and `BIT b,r` tests it. They work on any register.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD C,0
        SET 3,C         ; C = %00001000 = 8
        SET 0,C         ; C = %00001001 = 9
        RES 3,C         ; C = %00000001 = 1
        HALT`,
      },
      { type: 'text', text: '`BIT b,r` changes nothing in the register. It sets the Zero flag if the bit is 0, and you will use that to make decisions in the control flow lessons.' },
    ],
    task: ['Register A holds a byte.', 'Set bit 7 of A to 1 and clear bit 0 to 0.', 'Leave all other bits as they were.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['SET b,r turns a bit on. RES b,r turns it off.', 'You need one of each.'],
      'One SET and one RES.',
      `        ORG 0x8000
        SET 7,A         ; bit 7 on
        RES 0,A         ; bit 0 off
        HALT`,
    ),
    tests: [
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x80 } } },
      { name: 'A = 255', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0xfe } } },
      { name: 'A = 0x55', setup: { registers: { A: 0x55 } }, expect: { registers: { A: 0xd4 } } },
    ],
  },
  {
    id: 'sixteen-bit',
    title: '16-bit numbers: register pairs',
    module: 'Arithmetic and bits',
    intro: 'Pair up registers to hold numbers up to 65535: `BC`, `DE` and `HL`.',
    content: [
      { type: 'text', text: 'Eight bits is not always enough. `B` and `C` together form a 16-bit register `BC`, and likewise `D` and `E` make `DE` and `H` and `L` make `HL`. A pair holds 0 to 65535. You load it with `LD HL,1000`, and `INC` and `DEC` work on pairs too.' },
      { type: 'text', text: 'Adding is more limited: `ADD HL,rr` adds a pair (written `rr`: BC, DE or HL) to HL, and HL is the only pair that can receive the answer.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,1000
        LD DE,234
        ADD HL,DE       ; HL = 1234
        INC HL          ; HL = 1235
        LD B,H          ; copy HL into BC, one half at a time
        LD C,L
        HALT`,
      },
      { type: 'tip', text: 'Changing `B` changes `BC` and vice versa: they are the same storage. You cannot copy one of these pairs straight into another (there is no `LD HL,BC` or `LD BC,HL`), so use two 8-bit loads: `LD H,B` and `LD L,C` copy BC into HL.' },
    ],
    task: ['Registers BC and DE hold 16-bit numbers.', 'Put BC + DE + 1000 into register HL. The total fits in 16 bits.'],
    starterCode: startWith('BC and DE contain 16-bit numbers'),
    hints: hints(
      ['Only HL can receive the result of ADD HL,rr.', 'Start HL at 1000 with LD HL,1000, then add BC and DE to it.'],
      'Load 1000 into HL, then add the two pairs.',
      `        ORG 0x8000
        LD HL,1000
        ADD HL,BC
        ADD HL,DE
        HALT`,
    ),
    tests: [
      { name: '0 + 0 + 1000', setup: { registers: { BC: 0, DE: 0 } }, expect: { registers: { HL: 1000 } } },
      { name: '1234 + 4321 + 1000', setup: { registers: { BC: 1234, DE: 4321 } }, expect: { registers: { HL: 6555 } } },
      { name: '30000 + 2000 + 1000', setup: { registers: { BC: 30000, DE: 2000 } }, expect: { registers: { HL: 33000 } } },
    ],
  },
  {
    id: 'carry',
    title: 'The Carry flag and bigger sums',
    module: 'Arithmetic and bits',
    intro: 'A byte only holds 0 to 255. The Carry flag lets you add bigger numbers by working on one byte at a time.',
    content: [
      { type: 'text', text: 'The processor keeps a few one-bit flags. After `ADD`, the Carry flag is set if the answer went past 255 and wrapped. `200 + 100` leaves 44 in A with Carry set.' },
      { type: 'text', text: 'So you can add big numbers one byte at a time, like carrying a 1 on paper. In `BC`, B is the high byte and C the low byte. Each 1 in the high byte is worth 256, which is one more than a byte can hold.\nSo B = 1 and C = 240 is 1 x 256 + 240 = 496. B = 2 would be 2 x 256 + 240 = 752.' },
      { type: 'text', text: 'Add the low bytes first with `ADD`. Then add the high bytes with `ADC A,x` ("add with carry"), which also adds the Carry.' },
      { type: 'text', text: 'Here is 496 + 288. Each pair of bytes goes through A, and the answer is built up in HL:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD BC,496       ; B = 1, C = 240
        LD DE,288       ; D = 1, E = 32
        LD A,C          ; low byte of BC
        ADD A,E         ; 240 + 32 = 272: A = 16, carry set
        LD L,A          ; low byte of the answer
        LD A,B          ; high byte of BC
        ADC A,D         ; + high byte of DE + carry: 1 + 1 + 1 = 3
        LD H,A          ; high byte of the answer
        HALT            ; HL = 3 x 256 + 16 = 784`,
        caption: 'H = 3 and L = 16, which is 3 x 256 + 16 = 784, or 496 + 288.',
      },
      { type: 'tip', text: '`ADC` on the low byte would add any Carry left over from earlier code. `LD` never changes the flags, so the Carry survives the loads in between.' },
      { type: 'tip', text: '`ADD HL,rr` adds 16 bits in one step. A later lesson adds 32-bit numbers with `ADD` and `ADC`.' },
    ],
    task: ['BC and DE hold 16-bit numbers (B and D are the high bytes).', 'Add DE to BC using 8-bit instructions, so that the Carry passes from the low byte to the high byte.', 'Leave the sum in BC.'],
    starterCode: startWith('BC and DE contain 16-bit numbers', 'use ADD and ADC on A, not ADD HL'),
    hints: hints(
      ['Add the low bytes first: C and E.', 'Add the high bytes second with ADC, which includes the Carry from the low bytes. A is the only register that can do the sum.'],
      'Low bytes with ADD, high bytes with ADC.',
      `        ORG 0x8000
        LD A,C
        ADD A,E         ; low bytes, may set carry
        LD C,A
        LD A,B
        ADC A,D         ; high bytes plus the carry
        LD B,A
        HALT`,
    ),
    tests: [
      { name: '496 + 288', setup: { registers: { BC: 496, DE: 288 } }, expect: { registers: { BC: 784 } } },
      { name: '255 + 1', setup: { registers: { BC: 255, DE: 1 } }, expect: { registers: { BC: 256 } } },
      { name: '4660 + 4369', setup: { registers: { BC: 4660, DE: 4369 } }, expect: { registers: { BC: 9029 } } },
    ],
  },
  {
    id: 'rotate-bits',
    title: 'Rotating A: RLCA and RRCA',
    module: 'Arithmetic and bits',
    intro: 'A rotate is a shift where the bit that falls off one end comes back in at the other, so no bit is lost.',
    content: [
      { type: 'text', text: 'A shift (`SLA`, `SRL`) pushes a bit off the end and fills the gap with 0. A rotate sends the bit round to the other end instead. `RLCA` ("rotate left circular, accumulator") moves every bit of A one place left, and the top bit comes back in at the bottom. `RRCA` ("rotate right circular, accumulator") goes the other way. The bit that moved round is also copied into the Carry flag.' },
      { type: 'compare', high: 'bits = \'10000001\'\nbits = bits[1:] + bits[0]   # the first digit moves to the end', z80: 'RLCA' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,0x81       ; 1000 0001
        RLCA            ; 0000 0011: the top 1 came round
        LD B,A
        RRCA            ; 1000 0001: and back again
        HALT`,
      },
      { type: 'text', text: 'Rotating eight times brings a byte back to where it started. Other registers have their own rotates, which come in the next lesson.' },
    ],
    task: ['A holds a byte, such as 60 (0011 1100 in binary).', 'Swap its left four bits with its right four bits, so 60 becomes 195 (1100 0011) and 18 (0001 0010) becomes 33 (0010 0001).', 'Use rotates only.'],
    starterCode: startWith('A contains a byte', 'swap its high and low 4 bits'),
    hints: hints(
      ['Four rotations in the same direction move the low four bits to the top and the top four to the bottom.', 'RRCA rotates A one place right, so four of them in a row do the job.'],
      'Rotate A right four times.',
      `        ORG 0x8000
        RRCA            ; 1
        RRCA            ; 2
        RRCA            ; 3
        RRCA            ; 4: the two halves have swapped
        HALT`,
    ),
    tests: [
      { name: '18 becomes 33', setup: { registers: { A: 18 } }, expect: { registers: { A: 33 } } },
      { name: '171 becomes 186', setup: { registers: { A: 171 } }, expect: { registers: { A: 186 } } },
      { name: '240 becomes 15', setup: { registers: { A: 240 } }, expect: { registers: { A: 15 } } },
      { name: '0 stays 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'rotate-register',
    title: 'Rotating any register: RLC and RRC',
    module: 'Arithmetic and bits',
    intro: '`RLC r` ("rotate left circular") and `RRC r` ("rotate right circular") do for any register what `RLCA` and `RRCA` do for A.',
    content: [
      { type: 'text', text: '`RLCA` and `RRCA` work only on A. `RLC r` and `RRC r` work on B, C, D, E, H, L and A, so you can rotate a value where it is. As before, the bit that goes round is also copied into the Carry flag.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD B,%10000001
        RLC B           ; %00000011: the top 1 came round
        LD C,%10000001
        RRC C           ; %11000000: the bottom 1 came round
        HALT`,
      },
      { type: 'text', text: 'There is one more difference. `RLCA` and `RRCA` leave the Zero flag alone, but `RLC r` and `RRC r` set it from the result. The flags lessons later in the course show why that matters.' },
    ],
    task: ['Register B holds a byte, which must not change.', 'Put B rotated left by 2 places in register C.', 'Put B rotated right by 2 places in register D.'],
    starterCode: startWith('B contains a byte', 'C = B rotated left by 2, D = B rotated right by 2'),
    hints: hints(
      ['Copy B into C and into D first, so that B itself never changes.', 'Rotate C left and D right, once for each place.'],
      'Copy B twice, then RLC C twice and RRC D twice.',
      `        ORG 0x8000
        LD C,B
        LD D,B
        RLC C           ; C rotated left once
        RLC C           ; and twice
        RRC D           ; D rotated right once
        RRC D           ; and twice
        HALT`,
    ),
    tests: [
      { name: '129 gives 6 and 96', setup: { registers: { B: 129 } }, expect: { registers: { B: 129, C: 6, D: 96 } } },
      { name: '15 gives 60 and 195', setup: { registers: { B: 15 } }, expect: { registers: { B: 15, C: 60, D: 195 } } },
      { name: '64 gives 1 and 16', setup: { registers: { B: 64 } }, expect: { registers: { B: 64, C: 1, D: 16 } } },
      { name: '255 stays 255', setup: { registers: { B: 255 } }, expect: { registers: { B: 255, C: 255, D: 255 } } },
      { name: '0 stays 0', setup: { registers: { B: 0 } }, expect: { registers: { B: 0, C: 0, D: 0 } } },
    ],
  },
  {
    id: 'rotate-a-carry',
    title: 'Carry as a ninth bit: RLA and RRA',
    module: 'Arithmetic and bits',
    intro: '`RLA` ("rotate left accumulator") and `RRA` ("rotate right accumulator") rotate A through the Carry flag, which acts as a ninth bit.',
    content: [
      { type: 'text', text: '`RLCA` sends the top bit of A round to the bottom. `RLA` sends it into the Carry flag instead, and brings the old Carry in at the bottom. So A and Carry form a ring of nine bits, and `RLA` turns the ring one place left. `RRA` turns it one place right.' },
      { type: 'text', text: 'The Carry that comes in is whatever the instruction before left there. `ADD` sets Carry when the sum passes 255, so Carry holds the ninth bit of the sum. `RRA` then shifts all nine bits right, which halves the whole sum. `SRL A` would lose the ninth bit.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,200
        ADD A,100       ; 300 does not fit: A = 44 and Carry = 1
        RRA             ; Carry comes in at the top: A = 150 = 300 / 2
        RLA             ; and back again: A = 44 and Carry = 1
        HALT`,
      },
    ],
    task: ['Register A holds a number from 0 to 255.', 'Add 99 to it, then halve the whole sum, rounding down.', 'Leave the answer in register A.'],
    starterCode: startWith('A contains a number from 0 to 255', 'leave (A + 99) / 2 in A'),
    hints: hints(
      ['The sum can be bigger than 255, so it needs nine bits. After ADD, where is the ninth bit?', 'Halving the sum means shifting all nine bits right by one place.'],
      'ADD A,99, then RRA.',
      `        ORG 0x8000
        ADD A,99        ; the sum, with its ninth bit in Carry
        RRA             ; (A + 99) / 2, rounded down
        HALT`,
    ),
    tests: [
      { name: '200 gives 149', setup: { registers: { A: 200 } }, expect: { registers: { A: 149 } } },
      { name: '255 gives 177', setup: { registers: { A: 255 } }, expect: { registers: { A: 177 } } },
      { name: '157 gives 128', setup: { registers: { A: 157 } }, expect: { registers: { A: 128 } } },
      { name: '156 gives 127', setup: { registers: { A: 156 } }, expect: { registers: { A: 127 } } },
      { name: '1 gives 50', setup: { registers: { A: 1 } }, expect: { registers: { A: 50 } } },
      { name: '0 gives 49', setup: { registers: { A: 0 } }, expect: { registers: { A: 49 } } },
    ],
  },
  {
    id: 'rotate-carry',
    title: 'Rotating any register through Carry: RL and RR',
    module: 'Arithmetic and bits',
    intro: '`RL` ("rotate left") and `RR` ("rotate right") rotate through the Carry flag, which lets a shift pass a bit from one byte to the next.',
    content: [
      { type: 'text', text: '`RL r` ("rotate left through carry") does what `RLA` does, but on any register. It puts the top bit in the Carry flag and brings the old Carry in at the bottom. `RR r` ("rotate right through carry") does the same the other way.\nCarry acts as a ninth bit, so a bit that leaves one byte can enter the next.' },
      { type: 'text', text: 'That is how to double a 16-bit number held in HL without `ADD HL,HL`. `SLA L` shifts the low byte and drops its top bit into Carry. `RL H` shifts the high byte and takes that bit in at the bottom.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,448       ; H = 1, L = 192
        SLA L           ; L = 128, the top bit is in Carry
        RL H            ; H = 3: the carry came in at the bottom
        HALT            ; HL = 3 * 256 + 128 = 896`,
      },
      { type: 'text', text: 'Halving goes the other way, from the high byte to the low byte: `SRL H` first, so its bottom bit drops into Carry, then `RR L` to bring that bit in at the top of the low byte.' },
    ],
    task: ['HL holds a 16-bit number.', 'Halve it (rounding down), leaving the answer in HL.', 'Use shifts and rotates, not repeated subtraction.'],
    starterCode: startWith('HL contains a 16-bit number'),
    hints: hints(
      ['Start with the high byte. Shifting it right drops its lowest bit into the Carry flag.', 'Then rotate the low byte right through Carry, so that bit arrives at the top of L.'],
      'SRL H, then RR L.',
      `        ORG 0x8000
        SRL H           ; high byte / 2, bottom bit into Carry
        RR L            ; low byte / 2, Carry comes in at the top
        HALT`,
    ),
    tests: [
      { name: '258 becomes 129', setup: { registers: { HL: 258 } }, expect: { registers: { HL: 129 } } },
      { name: '32768 becomes 16384', setup: { registers: { HL: 32768 } }, expect: { registers: { HL: 16384 } } },
      { name: '65535 becomes 32767', setup: { registers: { HL: 65535 } }, expect: { registers: { HL: 32767 } } },
      { name: '1 becomes 0', setup: { registers: { HL: 1 } }, expect: { registers: { HL: 0 } } },
    ],
  },
  {
    id: 'adc-sbc-hl',
    title: '16-bit subtraction with SBC',
    module: 'Arithmetic and bits',
    intro: 'There is no 16-bit `SUB`. `SBC HL,rr` ("subtract with carry") subtracts including the Carry, so you clear the Carry first.',
    content: [
      { type: 'text', text: 'For 16-bit numbers the Z80 has `ADC HL,rr` and `SBC HL,rr`: add or subtract a pair, plus or minus the Carry flag. There is no plain 16-bit subtract, so to do `HL = HL - DE` you make sure the Carry is clear first and then use `SBC`.' },
      { type: 'text', text: '`OR A` is the usual way to clear the Carry. The Z80 designers decided that every logical instruction (`AND`, `OR`, `XOR`) resets Carry, because nothing can overflow in a logical operation. `OR A` borrows that rule: it changes nothing in A but still clears Carry, in one byte. There is no "clear Carry" instruction.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,5000
        LD DE,1234
        OR A            ; clear the carry flag
        SBC HL,DE       ; HL = 5000 - 1234 = 3766
        HALT`,
      },
      { type: 'tip', text: 'If you forget `OR A`, a Carry left over from some earlier instruction will make the answer one too small.' },
    ],
    task: ['HL and DE hold 16-bit numbers, and HL is at least as large as DE.', 'Subtract DE from HL, leaving the answer in HL.'],
    starterCode: startWith('HL >= DE, both are 16-bit numbers'),
    hints: hints(
      ['SBC HL,DE subtracts DE and the Carry flag.', 'Clear the Carry first so that a leftover Carry does not take one extra away. It may be set when your program starts.'],
      'Clear the Carry, then SBC.',
      `        ORG 0x8000
        OR A            ; clear carry
        SBC HL,DE       ; HL = HL - DE
        HALT`,
    ),
    tests: [
      { name: '1000 - 1 with a stray Carry', setup: { registers: { HL: 1000, DE: 1, F: 1 } }, expect: { registers: { HL: 999 } } },
      { name: '0x1000 - 0x0001 with a stray Carry', setup: { registers: { HL: 0x1000, DE: 1, F: 1 } }, expect: { registers: { HL: 0x0fff } } },
      { name: '5 - 5', setup: { registers: { HL: 5, DE: 5 } }, expect: { registers: { HL: 0 } } },
    ],
  },
]
