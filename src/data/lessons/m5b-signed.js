import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'wraparound',
    title: 'Negative numbers in a byte',
    module: 'Signed numbers',
    intro: 'A byte can hold a negative number. The bits are the same, and your program decides how to read them.',
    content: [
      { type: 'text', text: 'So far a byte has meant 0 to 255. These are called unsigned numbers. A signed byte holds -128 to 127 instead. The one change is that bit 7, the top bit, is worth -128 and not 128.' },
      {
        type: 'table',
        head: ['Bits', 'Unsigned', 'Signed'],
        rows: [['`%00000101`', '4 + 1 = 5', '4 + 1 = 5'], ['`%10000000`', '128', '-128'], ['`%11111011`', '128 + 123 = 251', '-128 + 123 = -5']],
      },
      { type: 'text', text: 'So bit 7 is 1 for every negative number. This system is called two\'s complement. `ADD` and `SUB` work on it without any change.' },
      { type: 'text', text: 'The two ends of the range join up. Counting up from 127 gives -128, and counting up from -1 gives 0. This is called wraparound.' },
      { type: 'text', text: 'To find the byte for a negative number:\n1. Take its size, such as 5 for -5.\n2. Subtract it from 256, which gives 251.\n3. Or write `LD A,-5` and let the assembler work it out.\n4. To change the sign of A, use `NEG`.' },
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
      { type: 'text', text: '`NEG` ("negate") changes the sign of the number in A. It turns 5 into -5, and -5 back into 5.' },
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
      { type: 'text', text: 'Shifting right halves a number. `SRL` always puts 0 into bit 7. Bit 7 is what makes a signed number negative, so `SRL` turns a negative number into a positive one. `SRA r` leaves a copy of the old bit 7 in place, so the sign stays.' },
      {
        type: 'table',
        head: ['Start with -8', 'Bits', 'Reads as'],
        rows: [['before', '`%11111000`', '-8'], ['after `SRA`', '`%11111100`', '-4'], ['after `SRL`', '`%01111100`', '124']],
      },
      { type: 'text', text: 'To halve a signed number:\n1. Put it in a register.\n2. Shift it right with `SRA`.\n3. Repeat `SRA` once for each further halving.' },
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
    id: 'sign-flag',
    title: 'The Sign flag: below zero?',
    module: 'Signed numbers',
    intro: 'The Sign flag tells you whether a result is negative.',
    content: [
      { type: 'text', text: 'After 8-bit arithmetic and logic instructions, the Sign flag (S) is a copy of bit 7 of the result. For a signed number that means S is set when the result is negative.' },
      {
        type: 'table',
        head: ['Condition', 'Stands for', 'Jumps when'],
        rows: [['`M`', 'minus', 'S is set: negative'], ['`P`', 'plus', 'S is clear: zero or positive']],
      },
      { type: 'text', text: 'Use them as `JP M,label` and `JP P,label`. They work with `JP` but not with `JR`.\n`LD` changes no flags. To test a number you have only loaded, use `OR A`, which sets the flags from A and leaves A as it was.' },
      { type: 'text', text: 'To test whether A is below zero:\n1. Set the flags, using `OR A` if A was only loaded.\n2. Use `JP M` to jump if it is negative.\n3. Write the code for zero or more next.\n4. End that branch with `JR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,3
        SUB 5           ; 3 - 5 = -2, so S is set
        JP M,minus
        LD A,'+'
        JR show
minus:  LD A,'-'
show:   RST 0x10        ; prints -
        HALT`,
        prints: '-',
      },
      { type: 'tip', text: 'Zero counts as plus. To tell zero apart, test the Zero flag first.' },
    ],
    task: ['A holds a signed number.', 'Put 1 in B if it is below zero. Otherwise put 0 in B.'],
    starterCode: `        ORG 0x8000

        ; A contains a signed number

        HALT
`,
    hints: hints(
      ['Set the flags from A with OR A, then use one jump.', 'Start with B = 0. JP P skips the line that makes B 1.'],
      'Assume not negative, and change B only if it is.',
      `        ORG 0x8000
        LD B,0
        OR A            ; set S from A
        JP P,done       ; zero or positive
        LD B,1
done:   HALT`,
    ),
    tests: [
      {"name": "A = byte 5", "setup": {"registers": {"A": 5}}, "expect": {"registers": {"B": 0}}},
      {"name": "A = byte 251", "setup": {"registers": {"A": 251}}, "expect": {"registers": {"B": 1}}},
      {"name": "A = byte 0", "setup": {"registers": {"A": 0}}, "expect": {"registers": {"B": 0}}},
      {"name": "A = byte 128", "setup": {"registers": {"A": 128}}, "expect": {"registers": {"B": 1}}},
    ],
  },
  {
    id: 'overflow',
    title: 'Overflow: when the answer does not fit',
    module: 'Signed numbers',
    intro: 'A signed answer can be too big for a byte. The P/V flag tells you when that happens.',
    content: [
      { type: 'text', text: 'Add 100 and 100. The answer, 200, is past 127, so the byte reads as -56. This is called overflow. Carry does not report it, because 200 fits in an unsigned byte.\nAfter `ADD` or `SUB`, the P/V flag (parity/overflow) is set on overflow.' },
      {
        type: 'table',
        head: ['Sum', 'A reads as', 'S', 'P/V'],
        rows: [['30 + 20', '50', 'clear', 'clear'], ['-30 + -20', '-50', 'set', 'clear'], ['100 + 100', '-56', 'set', 'set'], ['-100 + -100', '56', 'clear', 'set']],
      },
      { type: 'text', text: 'When P/V is set, S is the wrong way round. So check P/V first. `JP PE` jumps on overflow and `JP PO` jumps when there was none. These are the conditions you used for parity.' },
      { type: 'text', text: 'To check a signed sum:\n1. Put one number in A.\n2. Add or subtract with `ADD` or `SUB`.\n3. Straight away, use `JP PE` to handle overflow.' },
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
      { type: 'tip', text: 'One flag has two jobs. Arithmetic sets P/V for overflow, and logic instructions such as `OR A` set it for parity.' },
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
    intro: 'Is one signed number less than another? `CP` can tell you, using the Sign and P/V flags.',
    content: [
      { type: 'text', text: 'Carry compares bytes as unsigned numbers. It reads -3 as 253, so it says that -3 is bigger than 5. Signed numbers need other flags.' },
      { type: 'text', text: '`CP B` sets the flags as if it subtracted B from A. If A is less than B, the true answer of A - B is negative. S shows that, unless there was overflow, when S is the wrong way round.' },
      {
        type: 'table',
        head: ['A and B', 'S', 'P/V', 'A less than B?'],
        rows: [['3 and 5', 'set', 'clear', 'yes'], ['5 and 3', 'clear', 'clear', 'no'], ['-100 and 100', 'clear', 'set', 'yes'], ['100 and -100', 'set', 'set', 'no']],
      },
      { type: 'text', text: 'So the test is:\n1. Compare with `CP`.\n2. Check P/V with `JP PE`.\n3. With no overflow, `JP M` means less.\n4. With overflow, `JP P` means less.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,-100
        CP 100          ; overflows, so S reads the wrong way round
        JP PE,flipped
        JP M,less       ; no overflow: S set means less
        JR not_less
flipped:
        JP P,less       ; overflow: S clear means less
not_less:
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
      ['CP B followed by JR C compares unsigned numbers, which is wrong for negative ones.', 'After CP B, use JP PE to send the overflow case to its own test. One case needs JP M and the other JP P.'],
      'Check for overflow, then read S the right way round.',
      `        ORG 0x8000
        CP B
        JP PE,flipped
        JP M,less       ; no overflow: S set means less
        JR done
flipped:
        JP M,done       ; overflow: S set means not less
less:   LD C,1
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
    intro: 'To use a signed byte in 16-bit arithmetic, you must fill the high byte correctly.',
    content: [
      { type: 'text', text: 'The byte for -5 is 251. Put it in L with H = 0, and HL holds 251, not -5. As a 16-bit number -5 is `0xFFFB`. The high byte must be 0 for a positive number and 255 for a negative one. Filling it this way is called sign extension.' },
      {
        type: 'table',
        head: ['Signed byte', 'Bit 7', 'H must be', 'HL'],
        rows: [['5', '0', '`0x00`', '`0x0005`'], ['-5', '1', '`0xFF`', '`0xFFFB`']],
      },
      { type: 'text', text: 'To widen the byte in A into HL:\n1. Copy it into L with `LD L,A`.\n2. Move bit 7 into Carry with `RLA`.\n3. Use `SBC A,A`, which gives 0 or 255 to match Carry.\n4. Copy that into H with `LD H,A`.' },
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
