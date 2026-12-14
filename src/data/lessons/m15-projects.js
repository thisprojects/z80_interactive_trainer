import { START, startWithScreen, hints } from './helpers.js'

export default [
  {
    id: 'project-marks',
    title: 'Project: marks report',
    module: 'Projects',
    intro: 'Arrays, loops, subroutines and 16-bit totals in one program.',
    content: [
      { type: 'text', text: 'A teacher has some exam marks and wants the total, the highest mark and the number of passes. Each job is one subroutine with a header comment. The total of six marks can pass 255, so it is built in HL, widening each mark into DE.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        CALL add_marks  ; HL = total
        HALT
; add_marks: Output HL = total. Changes B, DE, IX
add_marks:
        LD IX,marks
        LD HL,0
        LD D,0
        LD B,3
next:   LD E,(IX+0)
        ADD HL,DE
        INC IX
        DJNZ next
        RET
marks:  DB 100,100,100`,
      },
      { type: 'text', text: 'Printing a number destroys most registers, so keep results in memory, or print each one as soon as you have it.' },
    ],
    task: ['Create marks holding 67, 82, 45, 91, 58 and 73.', 'Print three lines: the total, the highest mark, and how many marks are 60 or more.'],
    starterCode: startWithScreen('marks report'),
    hints: hints(
      ['Write total, highest and passes as three routines that each leave the answer in HL (H = 0 for the small ones).', 'One print_line routine can copy HL into BC, call 0x2D2B and 0x2DE3, then print 13.'],
      'Three routines and one printer.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601
        CALL total
        CALL print_line
        CALL highest
        CALL print_line
        CALL passes
        CALL print_line
        HALT

; total: HL = sum of the marks
total:  LD IX,marks
        LD HL,0
        LD D,0
        LD B,6
t_next: LD E,(IX+0)
        ADD HL,DE
        INC IX
        DJNZ t_next
        RET

; highest: HL = largest mark
highest:
        LD HL,marks
        LD B,6
        XOR A
h_next: CP (HL)
        JR NC,h_keep
        LD A,(HL)
h_keep: INC HL
        DJNZ h_next
        LD L,A
        LD H,0
        RET

; passes: HL = marks of 60 or more
passes: LD HL,marks
        LD B,6
        LD C,0
p_next: LD A,(HL)
        CP 60
        JR C,p_skip
        INC C
p_skip: INC HL
        DJNZ p_next
        LD L,C
        LD H,0
        RET

; print_line: print HL, then a new line
print_line:
        LD B,H
        LD C,L
        CALL 0x2D2B
        CALL 0x2DE3
        LD A,13
        RST 0x10
        RET
marks:  DB 67,82,45,91,58,73`,
    ),
    tests: [
      { name: 'the class', expect: { output: '416\n91\n4' } },
      { name: 'another class', setup: { memory: { marks: [60, 59, 100, 100, 100, 0] } }, expect: { output: '419\n100\n4' } },
    ],
  },
  {
    id: 'project-commands',
    title: 'Project: command interpreter',
    module: 'Projects',
    intro: 'Search with CPIR, choose with a jump table, and count the errors.',
    content: [
      { type: 'text', text: 'A string of one-letter commands is run one letter at a time. `CPIR` finds the letter in a string of valid letters. The letter\'s position in that string picks an address from a table, and `JP (HL)` goes there. A letter that is not found is an error, and is counted.' },
      { type: 'text', text: '`CPIR` leaves HL one byte past the match. So subtracting the address of the second letter from HL gives the position of the match: 0 for the first letter, 1 for the second, and so on.' },
      { type: 'text', text: 'Make the choosing a subroutine. Each handler is reached with `JP (HL)` and ends with `RET`, which returns to whoever called the subroutine.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,'b'        ; the command
        CALL run        ; B = 2
        HALT

run:    LD HL,letters
        LD BC,3
        CPIR            ; HL ends one past the match
        LD DE,letters+1
        OR A            ; clear Carry for SBC
        SBC HL,DE       ; HL = position: 0, 1 or 2
        ADD HL,HL       ; two bytes per table entry
        LD DE,table
        ADD HL,DE
        LD E,(HL)
        INC HL
        LD D,(HL)
        EX DE,HL        ; HL = the handler's address
        JP (HL)
one:    LD B,1
        RET
two:    LD B,2          ; 'b' comes here
        RET
three:  LD B,3
        RET
letters: DB "abc"
table:  DW one,two,three`,
      },
    ],
    task: ['Create commands, a zero-terminated string holding IIDXI, and two bytes called total and errors, both 0.', 'For each command: I adds 1 to total, D doubles total, and any other letter adds 1 to errors.'],
    starterCode: START,
    hints: hints(
      ['Loop over commands with HL. PUSH HL before calling the routine for a letter, and POP it afterwards.', 'The valid letters are "ID". After CPIR, JR NZ catches a letter that was not found.'],
      'A loop over the letters, and a run routine like the example.',
      `        ORG 0x8000
        LD HL,commands
next:   LD A,(HL)
        OR A
        JR Z,done
        PUSH HL
        CALL run
        POP HL
        INC HL
        JR next
done:   HALT

run:    LD HL,letters
        LD BC,2
        CPIR
        JR NZ,unknown
        LD DE,letters+1
        OR A
        SBC HL,DE
        ADD HL,HL
        LD DE,table
        ADD HL,DE
        LD E,(HL)
        INC HL
        LD D,(HL)
        EX DE,HL
        JP (HL)

increase:
        LD HL,total
        INC (HL)
        RET
double: LD HL,total
        SLA (HL)
        RET
unknown:
        LD HL,errors
        INC (HL)
        RET

letters: DB "ID"
table:  DW increase,double
commands: DB "IIDXI",0
total:  DB 0
errors: DB 0`,
    ),
    requires: { words: ['cpir', 'jp'] },
    tests: [
      { name: 'IIDXI', expect: { memory: { total: [5], errors: [1] } } },
      { name: 'IDDZZ', setup: { memory: { commands: [73, 68, 68, 90, 90, 0] } }, expect: { memory: { total: [4], errors: [2] } } },
    ],
  },
]
