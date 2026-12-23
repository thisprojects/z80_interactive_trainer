import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'wraparound',
    title: 'Bytes, wraparound and negative numbers',
    module: 'Signed numbers',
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
    id: 'signed-halving',
    title: 'Halving signed numbers: SRA',
    module: 'Signed numbers',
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
    id: 'overflow',
    title: 'Signed numbers and overflow',
    module: 'Signed numbers',
    intro: 'Read a byte as -128 to 127 and the Carry flag no longer says when an answer is wrong. The P/V flag does.',
    content: [
      { type: 'text', text: 'Add 100 and 100. As unsigned bytes the answer, 200, fits, so Carry stays clear. But 200 is the same pattern of bits as -56, so as signed numbers the answer is wrong. This is called overflow, and after `ADD` or `SUB` the P/V flag reports it. P/V stands for parity/overflow: one flag with more than one job.' },
      { type: 'text', text: '`JP PE,label` jumps if there was overflow and `JP PO,label` jumps if there was none. These two conditions work with `JP` but not with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,100
        ADD A,100       ; signed, the answer does not fit
        JP PE,bad       ; P/V set: overflow
        LD A,'Y'
        JR show
bad:    LD A,'N'
show:   RST 0x10        ; prints N
        HALT`,
        prints: 'N',
      },
      { type: 'tip', text: 'After logic instructions such as `OR A` the same flag means something else: parity, as you saw in the control flow lessons.' },
    ],
    task: ['A and B hold signed numbers from -128 to 127.', 'Add B to A, leaving the answer in A. Set C to 1 if the signed answer is wrong, or 0 if it is right.'],
    starterCode: startWith('A and B contain signed numbers'),
    hints: hints(
      ['Load C with 0 first, then do the ADD.', 'JP PO jumps when there was no overflow, so use it to skip the line that sets C to 1.'],
      'Assume it is right, and change C only on overflow.',
      `        ORG 0x8000
        LD C,0
        ADD A,B
        JP PO,done      ; no overflow
        LD C,1
done:   HALT`,
    ),
    tests: [
      { name: '5 + 3', setup: { registers: { A: 5, B: 3 } }, expect: { registers: { A: 8, C: 0 } } },
      { name: '100 + 100', setup: { registers: { A: 100, B: 100 } }, expect: { registers: { A: 200, C: 1 } } },
      { name: '-100 + -100', setup: { registers: { A: 156, B: 156 } }, expect: { registers: { A: 56, C: 1 } } },
      { name: '100 + -100', setup: { registers: { A: 100, B: 156 } }, expect: { registers: { A: 0, C: 0 } } },
    ],
  },
  {
    id: 'signed-overflow',
    title: 'Comparing signed numbers',
    module: 'Signed numbers',
    intro: 'Is one signed number less than another? Subtract, and see whether the answer is negative.',
    content: [
      { type: 'text', text: 'To find out whether A is less than B, subtract B from A and see whether the answer is negative. For example, 3 - 5 = -2, which is negative, so 3 is less than 5.' },
      { type: 'text', text: 'After `SUB`, `JP M,label` jumps if the answer was negative (M for "minus"), and `JP P,label` jumps if it was zero or positive (P for "plus"). Like `JP PE`, these work with `JP` but not with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-3
        SUB 5           ; -3 - 5 = -8
        JP M,less       ; negative, so -3 is less than 5
        LD A,'N'
        JR show
less:   LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT`,
        prints: 'Y',
      },
      { type: 'text', text: 'Why not use `JR C`, as for unsigned numbers? Carry compares bytes as unsigned numbers. It reads -3 as 253, so it would say -3 is bigger than 5.' },
      { type: 'text', text: 'There is one catch. If the true answer does not fit between -128 and 127, the subtraction overflows and the sign comes out backwards. -100 - 100 should be -200, but the byte left behind is 56, which looks positive. So check for overflow with `JP PO`, and if there was some, use `XOR 0x80` to flip bit 7 and put the sign right.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-100
        SUB 100         ; overflows: A = 56, which looks positive
        JP PO,sign_ok   ; no overflow: leave the sign alone
        XOR 0x80        ; overflow: flip the sign
sign_ok:
        JP M,less
        LD A,'N'
        JR show
less:   LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT`,
        prints: 'Y',
      },
    ],
    task: ['A and B hold signed numbers from -128 to 127. C is 0 to start with.', 'If A is less than B, put 1 in C. Otherwise leave C alone.'],
    starterCode: startWith('C starts at 0, A and B contain signed numbers'),
    hints: hints(
      ['CP B followed by JR C compares unsigned numbers, which is wrong for negative ones.', 'Subtract B from A, then use JP PO to skip the correction. If there was overflow, XOR 0x80 turns the sign round.', 'After that, JP P means A was not less than B.'],
      'Subtract, correct the sign if there was overflow, then test it.',
      `        ORG 0x8000
        SUB B
        JP PO,sign_ok   ; no overflow: the sign is right
        XOR 0x80        ; overflow: flip the sign
sign_ok:
        JP P,done       ; plus: A was not less than B
        LD C,1
done:   HALT`,
    ),
    tests: [
      { name: '5 < 10', setup: { registers: { C: 0, A: 5, B: 10 } }, expect: { registers: { C: 1 } } },
      { name: '-5 < 3', setup: { registers: { C: 0, A: 251, B: 3 } }, expect: { registers: { C: 1 } } },
      { name: '3 is not below -5', setup: { registers: { C: 0, A: 3, B: 251 } }, expect: { registers: { C: 0 } } },
      { name: '-100 < 100', setup: { registers: { C: 0, A: 156, B: 100 } }, expect: { registers: { C: 1 } } },
      { name: '100 is not below -100', setup: { registers: { C: 0, A: 100, B: 156 } }, expect: { registers: { C: 0 } } },
      { name: 'equal', setup: { registers: { C: 0, A: 7, B: 7 } }, expect: { registers: { C: 0 } } },
    ],
  },
  {
    id: 'sign-extend',
    title: 'Widening a signed byte: SBC A,A',
    module: 'Signed numbers',
    intro: 'A signed byte needs care when you turn it into a 16-bit number.',
    content: [
      { type: 'text', text: 'The byte for -5 is 251. Put it in L with H = 0 and HL holds 251, not -5. As a 16-bit number -5 is `0xFFFB`: the high byte must be 255 for a negative number and 0 for a positive one. Filling the high byte this way is called sign extension.' },
      { type: 'text', text: '`SBC A,x` subtracts `x` and also the Carry flag from A. `SBC A,A` is A minus A minus Carry, so it leaves 0 if Carry was clear and 255 if it was set. `RLA` first puts the sign bit (bit 7) into Carry.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,-5         ; 251
        LD L,A          ; low byte of the answer
        RLA             ; the sign bit goes into Carry
        SBC A,A         ; 0 if positive, 255 if negative
        LD H,A          ; HL = 0xFFFB, which is -5
        HALT`,
      },
      { type: 'tip', text: '`SBC A,A` works for any flag you can get into Carry. It is the usual way to make a byte that is all ones or all zeros.' },
    ],
    task: ['HL holds a 16-bit number and B a signed byte.', 'Add B to HL, so that a negative B makes HL smaller.'],
    starterCode: startWith('HL holds a number, B a signed byte'),
    hints: hints(
      ['ADD HL,DE needs B widened to 16 bits in DE first.', 'E is B. Make D from the sign bit of B with RLA and SBC A,A.'],
      'Widen B into DE, then add.',
      `        ORG 0x8000
        LD E,B
        LD A,B
        RLA             ; sign bit into Carry
        SBC A,A         ; 0 or 255
        LD D,A
        ADD HL,DE
        HALT`,
    ),
    tests: [[1000, 5, 1005], [1000, 251, 995], [100, 128, 65508], [300, 127, 427]].map(([hl, b, sum]) => ({
      name: `${hl} and byte ${b}`,
      setup: { registers: { HL: hl, BC: b << 8 } },
      expect: { registers: { HL: sum } },
    })),
  },
]
