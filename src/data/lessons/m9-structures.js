import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'records',
    title: 'Records: fields at fixed offsets',
    module: 'Data structures',
    intro: 'A record groups different values in consecutive bytes. Each field sits at a fixed offset from the start.',
    content: [
      { type: 'text', text: 'To store a player you might keep health, ammo and score together as three bytes. That is a record (a "struct" in other languages). Field 0 is at the start, field 1 one byte later and so on. Name the offsets with `EQU` so the code reads like `player.score`:' },
      { type: 'text', text: 'To reach a field:\n1. Name each offset with `EQU`.\n2. Point HL at the record.\n3. Put the offset in DE.\n4. Add it with `ADD HL,DE`.\n5. Read or write `(HL)`.' },
      { type: 'compare', high: 'player.score = player.score + 5', z80: 'SCORE   EQU 2\n        LD HL,player\n        LD DE,SCORE\n        ADD HL,DE\n        LD A,(HL)\n        ADD A,5\n        LD (HL),A\n        HALT\nplayer: DB 100,5,20' },
      {
        type: 'code',
        code: `HEALTH  EQU 0           ; offsets of each field
AMMO    EQU 1
SCORE   EQU 2
        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,player
        LD DE,SCORE
        ADD HL,DE       ; HL = address of the score field
        LD A,(HL)
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 20
        HALT
player: DB 100,5,20     ; health, ammo, score`,
        prints: '20',
      },
      { type: 'tip', text: 'An array of records works the same way: element `i` starts at `base + i * record_size`.' },
    ],
    task: ['Create a record called player of three bytes: health 100, ammo 5 and score 20.', 'Take 1 away from the ammo field and add 10 to the score field. Leave health alone.'],
    starterCode: startWith('define the record player with DB after HALT'),
    hints: hints(
      ['Put the record after HALT: the label player, then DB with the three values in order (health, ammo, score).', 'Point HL at player, then step past the health byte to reach ammo, and past ammo to reach score.', 'Work on each field with a read, a change and a write back, e.g. DEC (HL) works directly on memory.'],
      'Define the record, DEC (HL) on the ammo byte, ADD to the score byte.',
      `        ORG 0x8000
        LD HL,player
        INC HL          ; HL -> ammo
        DEC (HL)        ; ammo = ammo - 1
        INC HL          ; HL -> score
        LD A,(HL)
        ADD A,10
        LD (HL),A       ; score = score + 10
        HALT
player: DB 100,5,20     ; health, ammo, score`,
    ),
    tests: [
      { name: 'typical player', expect: { memory: { player: [100, 4, 30] } } },
      { name: 'last bullet', setup: { memory: { player: [50, 1, 0] } }, expect: { memory: { player: [50, 0, 10] } } },
      { name: 'score reaches 255', setup: { memory: { player: [1, 9, 245] } }, expect: { memory: { player: [1, 8, 255] } } },
    ],
  },
  {
    id: 'index-registers',
    title: 'IX: reading fields by name',
    module: 'Data structures',
    intro: 'The index register `IX` reads and writes a field at a fixed offset without moving the pointer.',
    content: [
      { type: 'text', text: 'Stepping HL through a record is fiddly. The Z80 has two extra pointer registers, `IX` and `IY`, with a special form: `(IX+d)` is the byte `d` bytes after the address in IX (d from -128 to 127). IX never moves, so you can reach any field in any order, and the offset reads like a field name.' },
      { type: 'text', text: 'To change a field with IX:\n1. Name the offset with `EQU`.\n2. Point IX at the record with `LD IX,player`.\n3. Read it with `LD A,(IX+d)`.\n4. Change it.\n5. Write it back with `LD (IX+d),A`.' },
      { type: 'compare', high: 'player.ammo = player.ammo - 1', z80: 'AMMO    EQU 1\n        LD IX,player\n        DEC (IX+AMMO)\n        HALT\nplayer: DB 100,5,20' },
      {
        type: 'code',
        code: `AMMO    EQU 1
SCORE   EQU 2
        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD IX,player
        LD A,(IX+SCORE)
        ADD A,5
        LD (IX+SCORE),A ; score = 25
        LD A,(IX+AMMO)
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 5
        HALT
player: DB 100,5,20`,
        prints: '5',
      },
      { type: 'text', text: 'Many instructions accept `(IX+d)` where they accept `(HL)`: `LD A,(IX+d)`, `ADD A,(IX+d)`, `INC (IX+d)`, `DEC (IX+d)`, `CP (IX+d)` and `BIT 0,(IX+d)`. `LD (IX+d),n` stores a constant straight into a field.' },
      { type: 'tip', text: '`IY` is a second index register with the same instructions. On a Spectrum, leave it alone: the ROM relies on IY to find its system variables, so changing it can crash the machine when the ROM prints or handles an interrupt.' },
    ],
    task: ['Create a record called point of three bytes: x 3, y 4 and total 0.', 'Set total (offset 2) to x + y, and double y (offset 1) in place. Leave x alone.'],
    starterCode: startWith('define the record point after HALT, then use IX on it'),
    hints: hints(
      ['Define point with DB after HALT, point IX at it with LD IX,point, then read x with LD A,(IX+0) and add y with ADD A,(IX+1).', 'Store the sum with LD (IX+2),A, then double y: read it, ADD A,A, write it back.'],
      'Define the record, compute the total first, then double y.',
      `        ORG 0x8000
        LD IX,point
        LD A,(IX+0)     ; x
        ADD A,(IX+1)    ; + y
        LD (IX+2),A     ; total
        LD A,(IX+1)
        ADD A,A         ; y * 2
        LD (IX+1),A
        HALT
point:  DB 3,4,0        ; x, y, total`,
    ),
    tests: [
      { name: '3, 4', expect: { memory: { point: [3, 8, 7] } } },
      { name: '10, 20, stale total', setup: { memory: { point: [10, 20, 99] } }, expect: { memory: { point: [10, 40, 30] } } },
      { name: 'zeros', setup: { memory: { point: [0, 0, 5] } }, expect: { memory: { point: [0, 0, 0] } } },
    ],
  },
  {
    id: 'ix-stepping',
    title: 'Stepping IX through a list of records',
    module: 'Data structures',
    intro: 'Move IX on by the record size to visit each record in a list.',
    content: [
      { type: 'text', text: 'A program often needs many records of one kind, such as several players. They are written one after another with no gaps.' },
      { type: 'text', text: 'To reach another record:\n1. Point IX at the first record.\n2. Put the record size in DE.\n3. Move on with `ADD IX,DE`.\n4. Use `(IX+field)` as before.' },
      { type: 'compare', high: 'players = [\n  {health: 100, ammo: 5, score: 20},\n  {health: 80,  ammo: 3, score: 40},\n]', z80: 'players: DB 100,5,20   ; player 0\n         DB 80,3,40    ; player 1' },
      { type: 'text', text: 'Here each record is three bytes, so the players start at `players`, `players+3` and `players+6`. The field offsets are the same in every record.' },
      {
        type: 'code',
        code: `SIZE    EQU 3           ; bytes in one record
SCORE   EQU 2           ; offset of the score field
        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD IX,players
        LD DE,SIZE
        ADD IX,DE       ; IX now points at the second player
        LD A,(IX+SCORE)
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 40
        HALT
players: DB 100,5,20    ; health, ammo, score
         DB 80,3,40`,
        prints: '40',
      },
      { type: 'tip', text: 'Loop over a list of records with a counter in B: do the work with `(IX+field)`, add the record size to IX, and let `DJNZ` count the records.' },
    ],
    task: ['Create a list called players of three records, each three bytes: health, ammo and score. The records are (100, 2, 20), (80, 0, 40) and (60, 7, 0).', 'Set every player\'s ammo to 10, and add 5 to every player\'s score.'],
    starterCode: startWith('define the list players after HALT, then use IX on it'),
    hints: hints(
      ['Define players after HALT: nine DB values, three records of health, ammo and score.', 'Point IX at players, put the number of players in B and the record size in DE. Each pass changes the ammo and score fields with (IX+offset), then moves IX on to the next record.'],
      'A loop of three passes: set the ammo, add to the score, then step IX on by three.',
      `AMMO    EQU 1
SCORE   EQU 2
SIZE    EQU 3
        ORG 0x8000
        LD IX,players
        LD B,3          ; three players
        LD DE,SIZE      ; size of a record
loop:   LD (IX+AMMO),10 ; refill the ammo
        LD A,(IX+SCORE)
        ADD A,5
        LD (IX+SCORE),A ; score = score + 5
        ADD IX,DE       ; on to the next player
        DJNZ loop
        HALT
players: DB 100,2,20
         DB 80,0,40
         DB 60,7,0`,
    ),
    tests: [
      { name: 'the given players', expect: { memory: { players: [100, 10, 25, 80, 10, 45, 60, 10, 5] } } },
      { name: 'other values', setup: { memory: { players: [1, 1, 1, 2, 2, 2, 3, 3, 3, 0, 0, 0] } }, expect: { memory: { players: [1, 10, 6, 2, 10, 7, 3, 10, 8, 0, 0, 0] } } },
    ],
  },
  {
    id: 'stack-params',
    title: 'Parameters on the stack',
    module: 'Data structures',
    intro: 'When registers run out, push the parameters on the stack and read them with IX.',
    content: [
      { type: 'text', text: 'The caller can `PUSH` each parameter, then `CALL`. The `CALL` pushes the return address on top of them.\nThe stack grows downwards, so the top is at the lowest address. Inside the subroutine it looks like this:' },
      { type: 'table', head: ['Address', 'Holds'], rows: [['SP + 0', 'return address'], ['SP + 2', 'second parameter'], ['SP + 4', 'first parameter']] },
      { type: 'text', text: 'You cannot `POP` the parameters, because that would throw away the return address. So they are read through `IX`, like the fields of a record. Pushing the old IX moves every offset up by 2.' },
      { type: 'text', text: 'Inside the subroutine:\n1. Save the old IX with `PUSH IX`.\n2. Use `LD IX,0` and `ADD IX,SP` to copy SP.\n3. Read each parameter at its offset, such as `(IX+4)`.\n4. Restore IX with `POP IX`.\n5. Return with `RET`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,10
        PUSH HL         ; first parameter
        LD HL,20
        PUSH HL         ; second parameter
        CALL add_stack
        POP HL          ; the caller clears the parameters
        POP HL          ; (POP does not touch A)
        LD C,A          ; C = 30
        HALT

add_stack:
        PUSH IX         ; keep the caller's IX
        LD IX,0
        ADD IX,SP       ; IX = SP, so (IX+0) is the saved IX
        LD A,(IX+6)     ; the first parameter
        ADD A,(IX+4)    ; plus the second
        POP IX          ; give IX back
        RET`,
      },
      { type: 'text', text: 'Each parameter is a word, low byte first. `SUB (IX+4)` subtracts a byte read through `IX`.' },
      { type: 'tip', text: 'Two rules keep the stack safe. Somebody must remove the parameters after the call (here the caller does), or the stack grows with every call. And the subroutine must `POP` everything it pushed before `RET`, or `RET` returns to the wrong place.' },
    ],
    task: ['HL holds a first number and DE holds a second one, both under 256.', 'Write a subroutine called sub_stack that returns first - second in A, with both numbers passed on the stack: push HL, then DE, then CALL it.', 'Clear the parameters from the stack afterwards, and leave IX as it was.'],
    starterCode: '        ORG 0x8000\n\n        ; HL = first number, DE = second number\n        ; push them, CALL sub_stack, then clear the stack\n\n        HALT\n\n        ; sub_stack goes after HALT: A = first - second\n',
    requires: { call: { label: 'sub_stack', min: 1 } },
    hints: hints(
      ['In the subroutine, PUSH IX, then LD IX,0 and ADD IX,SP. After the PUSH IX, the first parameter is at (IX+6) and the second at (IX+4).', 'Read the first into A, then SUB the second. Finish with POP IX and RET. In the main program, POP twice after the CALL.'],
      'Push both, call, pop both. The subroutine reads through IX.',
      `        ORG 0x8000
        PUSH HL         ; first parameter
        PUSH DE         ; second parameter
        CALL sub_stack
        POP DE          ; clear the parameters
        POP HL
        HALT

sub_stack:
        PUSH IX
        LD IX,0
        ADD IX,SP
        LD A,(IX+6)     ; first
        SUB (IX+4)      ; minus second
        POP IX
        RET`,
    ),
    tests: [
      { name: '50 - 8', setup: { registers: { HL: 50, DE: 8, IX: 0x1234 } }, expect: { registers: { A: 42, IX: 0x1234, SP: 0xf000 } } },
      { name: '200 - 200', setup: { registers: { HL: 200, DE: 200, IX: 0x1234 } }, expect: { registers: { A: 0, IX: 0x1234, SP: 0xf000 } } },
      { name: '255 - 1', setup: { registers: { HL: 255, DE: 1, IX: 7 } }, expect: { registers: { A: 254, IX: 7, SP: 0xf000 } } },
    ],
  },
  {
    id: 'lookup-tables',
    title: 'Lookup tables',
    module: 'Data structures',
    intro: 'Instead of computing an answer, store all the answers in a table and index it.',
    content: [
      { type: 'text', text: 'When there is no instruction for what you want, or a calculation would be slow, store the answers in a table. The input is the index into it.' },
      { type: 'text', text: 'To look up an answer:\n1. Write the answers in order with `DB`.\n2. Point HL at the table.\n3. Put the input in E and 0 in D.\n4. Add them with `ADD HL,DE`.\n5. Read the answer with `LD A,(HL)`.' },
      { type: 'compare', high: 'powers = [1, 2, 4, 8, 16]\nresult = powers[i]', z80: '        LD HL,pow\n        LD E,A\n        LD D,0\n        ADD HL,DE\n        LD A,(HL)\n        HALT\npow:    DB 1,2,4,8,16' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,3          ; which entry
        LD HL,pow
        LD E,A
        LD D,0
        ADD HL,DE       ; HL = pow + 3
        LD A,(HL)
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 8
        HALT
pow:    DB 1,2,4,8,16`,
        prints: '8',
      },
      { type: 'tip', text: 'Nothing stops an index running past the end of a table: you just read whatever bytes come next. If the input might be out of range, check it first. For this table, `CP 5` then `JR NC,bad` rejects 5 and above.' },
    ],
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square using a lookup table. Write the table yourself with DB and give it the label squares.'],
    starterCode: startWith('A contains a digit 0-9', 'define the table after HALT'),
    hints: hints(
      ['The table needs ten entries: 0, 1, 4, 9, 16, 25, 36, 49, 64, 81.', 'Use A as the index: copy it to E, clear D, and add the table address to it.'],
      'Index the table with A and read the answer.',
      `        ORG 0x8000
        LD HL,squares
        LD E,A
        LD D,0
        ADD HL,DE       ; point at the entry for A
        LD A,(HL)
        HALT
squares: DB 0,1,4,9,16,25,36,49,64,81`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { A: 9 } } },
      { name: '7', setup: { registers: { A: 7 } }, expect: { registers: { A: 49 } } },
      { name: '9', setup: { registers: { A: 9 } }, expect: { registers: { A: 81 } } },
    ],
  },
  {
    id: 'jump-tables',
    title: 'Jump tables',
    module: 'Data structures',
    intro: 'A table of addresses lets one number choose which piece of code runs, like a `switch` statement.',
    content: [
      { type: 'text', text: 'A lookup table holds values. A jump table holds addresses: `DW case0,case1,case2` stores the address of each label as a word.' },
      { type: 'text', text: 'To jump to case number A:\n1. Point HL at the table and put A in DE.\n2. Use `ADD HL,DE` twice, as each entry is 2 bytes.\n3. Read the address with `LD E,(HL)`, `INC HL`, `LD D,(HL)`.\n4. Move it to HL with `EX DE,HL`.\n5. Jump with `JP (HL)`.' },
      { type: 'compare', high: 'handlers = [case0, case1, case2]\nhandlers[i]()', z80: '        LD HL,table\n        LD E,A\n        LD D,0\n        ADD HL,DE\n        ADD HL,DE\n        LD E,(HL)\n        INC HL\n        LD D,(HL)\n        EX DE,HL\n        JP (HL)\ntable:  DW case0,case1,case2\ncase0:  ; code for 0\ncase1:  ; code for 1\ncase2:  ; code for 2' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD A,1          ; which case: 0, 1 or 2
        LD HL,table
        LD E,A
        LD D,0
        ADD HL,DE
        ADD HL,DE       ; HL = table + 2 * index
        LD E,(HL)       ; low byte of the address
        INC HL
        LD D,(HL)       ; high byte
        EX DE,HL        ; HL = the address
        JP (HL)         ; jump to it
table:  DW case0,case1,case2
case0:  LD A,'0'
        RST 0x10
        HALT
case1:  LD A,'1'
        RST 0x10
        HALT
case2:  LD A,'2'
        RST 0x10
        HALT`,
        prints: '1',
      },
      { type: 'tip', text: 'Despite the brackets, `JP (HL)` does not read memory. It jumps to the address that is in HL.' },
      { type: 'tip', text: 'An index past the end of a jump table sends the processor to whatever address those bytes happen to make. Unless you are sure of the number, check it first: with three cases, `CP 3` then `JR NC,bad`.' },
    ],
    task: ['A holds 0, 1 or 2. Use a jump table to put 10, 20 or 30 in B.'],
    starterCode: `        ORG 0x8000

        ; A holds 0, 1 or 2

        HALT
`,
    hints: hints(
      ['Use the jump table from the example. Only the code at the three labels changes.', 'Each case loads B and then stops with HALT.'],
      'The example, with each case loading B.',
      `        ORG 0x8000
        LD HL,table
        LD E,A
        LD D,0
        ADD HL,DE
        ADD HL,DE       ; two bytes for each entry
        LD E,(HL)
        INC HL
        LD D,(HL)
        EX DE,HL
        JP (HL)
table:  DW case0,case1,case2
case0:  LD B,10
        HALT
case1:  LD B,20
        HALT
case2:  LD B,30
        HALT`,
    ),
    tests: [
      {"name": "case 0", "setup": {"registers": {"A": 0}}, "expect": {"registers": {"B": 10}}},
      {"name": "case 1", "setup": {"registers": {"A": 1}}, "expect": {"registers": {"B": 20}}},
      {"name": "case 2", "setup": {"registers": {"A": 2}}, "expect": {"registers": {"B": 30}}},
    ],
  },
  {
    id: 'linked-queue',
    title: 'A queue as a linked list',
    module: 'Data structures',
    intro: 'Let each item say where the next one is, and you can remove the first without moving the others.',
    content: [
      { type: 'text', text: 'Removing the first element of an array means moving all the rest. In a linked list each item, a node, stores the address of the next. A node here is a two-byte link and a data byte. A link of 0 ends the list.' },
      { type: 'text', text: 'This program follows the links from the head and prints each job number:\n1. Fetch the head with `LD HL,(queue_head)`.\n2. Stop if it is 0, using `LD A,H` and `OR L`.\n3. Read the link into DE.\n4. Print the number after it.\n5. Move on with `EX DE,HL`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,(queue_head)
next:   LD A,H
        OR L            ; is the link 0?
        JR Z,done
        LD E,(HL)
        INC HL
        LD D,(HL)       ; DE = the next node
        INC HL
        LD A,(HL)       ; this job's number
        ADD A,'0'
        RST 0x10        ; prints 7, 8, 9
        EX DE,HL        ; move to the next node
        JR next
done:   HALT
queue_head: DW job_a    ; the front of the queue
job_a:      DW job_b    ; link to the next job
            DB 7
job_b:      DW job_c
            DB 8
job_c:      DW 0        ; 0: nothing follows
            DB 9`,
        prints: '789',
      },
      { type: 'text', text: 'To remove the front node:\n1. Read the link in it, using `LD`.\n2. Store it with `LD (queue_head),DE`.\n3. If it was 0, store 0 in `queue_tail` too.' },
    ],
    task: ['The queue holds three jobs. Remove the front one.', 'Do this before the code given, which puts the new front number in A.'],
    starterCode: `        ORG 0x8000

        ; remove the front job here

        LD HL,(queue_head)
        INC HL
        INC HL
        LD A,(HL)       ; A = the number now at the front
        HALT

queue_head: DW job_a    ; the front of the queue
job_a:      DW job_b    ; link to the next job
num_a:      DB 7        ; this job's number
job_b:      DW job_c
num_b:      DB 8
job_c:      DW 0        ; 0: nothing follows
num_c:      DB 9
`,
    hints: hints(
      ['Follow steps 1 and 2. The queue will not be empty afterwards, so you can skip step 3.', 'Load HL from queue_head, read the two bytes of the link into DE, then store DE in queue_head.'],
      'Read the link of the front node and store it in queue_head.',
      `        ORG 0x8000
        LD HL,(queue_head)
        LD E,(HL)
        INC HL
        LD D,(HL)       ; DE = the second node
        LD (queue_head),DE

        LD HL,(queue_head)
        INC HL
        INC HL
        LD A,(HL)       ; A = the number now at the front
        HALT

queue_head: DW job_a    ; the front of the queue
job_a:      DW job_b    ; link to the next job
num_a:      DB 7        ; this job's number
job_b:      DW job_c
num_b:      DB 8
job_c:      DW 0        ; 0: nothing follows
num_c:      DB 9`,
    ),
    tests: [
      {"name": "8 is now at the front", "expect": {"registers": {"A": 8}}},
      {"name": "other numbers", "setup": {"memory": {"num_b": [200]}}, "expect": {"registers": {"A": 200}}},
    ],
  },
  {
    id: 'queue-join',
    title: 'Joining a queue',
    module: 'Data structures',
    intro: 'Adding to a linked list only changes links. Nothing has to move.',
    content: [
      { type: 'text', text: 'New items join a queue at the back, called the tail. If the queue was empty there is no old tail, so the new node is also the head.\nThis program joins two jobs, then prints the head and tail numbers.' },
      { type: 'text', text: 'To join a node at the back:\n1. Set its link to 0 with `LD (HL),0`, on both bytes.\n2. Test `queue_tail` with `LD A,H` and `OR L`.\n3. If there is a tail, store the new address in its link.\n4. If not, store it in `queue_head`.\n5. Store it in `queue_tail`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD DE,job_a
        CALL enqueue
        LD DE,job_b
        CALL enqueue
        LD HL,(queue_head)
        CALL show       ; prints 7
        LD HL,(queue_tail)
        CALL show       ; prints 8
        HALT

show:   INC HL          ; step over the link
        INC HL
        LD A,(HL)
        ADD A,'0'
        RST 0x10
        RET

enqueue:                ; DE = the new node
        LD H,D
        LD L,E
        LD (HL),0       ; its link is 0: nothing follows
        INC HL
        LD (HL),0
        LD HL,(queue_tail)
        LD A,H
        OR L            ; was the queue empty?
        JR Z,first
        LD (HL),E       ; the old tail links to the new node
        INC HL
        LD (HL),D
        JR joined
first:  LD (queue_head),DE
joined: LD (queue_tail),DE
        RET

queue_head: DW 0        ; empty to begin with
queue_tail: DW 0
job_a:      DW 0
            DB 7
job_b:      DW 0
            DB 8`,
        prints: '78',
      },
    ],
    task: ['Use `enqueue`, which is written for you, to add `job_a`, `job_b` and `job_c` to the empty queue, in that order.'],
    starterCode: `        ORG 0x8000

        ; add the three jobs here

        LD HL,(queue_head)
        CALL number
        LD B,A          ; B = the number at the front
        LD HL,(queue_tail)
        CALL number
        LD C,A          ; C = the number at the back
        HALT

number: INC HL
        INC HL
        LD A,(HL)
        RET

enqueue:                ; DE = the new node
        LD H,D
        LD L,E
        LD (HL),0
        INC HL
        LD (HL),0
        LD HL,(queue_tail)
        LD A,H
        OR L
        JR Z,first
        LD (HL),E
        INC HL
        LD (HL),D
        JR joined
first:  LD (queue_head),DE
joined: LD (queue_tail),DE
        RET

queue_head: DW 0        ; empty to begin with
queue_tail: DW 0
job_a:      DW 0
num_a:      DB 7
job_b:      DW 0
num_b:      DB 8
job_c:      DW 0
num_c:      DB 9
`,
    hints: hints(
      ['The example adds two jobs. You need three.', 'Load DE with the address of a job, then CALL enqueue. Do that for each job.'],
      'One LD and one CALL for each job.',
      `        ORG 0x8000
        LD DE,job_a
        CALL enqueue
        LD DE,job_b
        CALL enqueue
        LD DE,job_c
        CALL enqueue

        LD HL,(queue_head)
        CALL number
        LD B,A          ; B = the number at the front
        LD HL,(queue_tail)
        CALL number
        LD C,A          ; C = the number at the back
        HALT

number: INC HL
        INC HL
        LD A,(HL)
        RET

enqueue:                ; DE = the new node
        LD H,D
        LD L,E
        LD (HL),0
        INC HL
        LD (HL),0
        LD HL,(queue_tail)
        LD A,H
        OR L
        JR Z,first
        LD (HL),E
        INC HL
        LD (HL),D
        JR joined
first:  LD (queue_head),DE
joined: LD (queue_tail),DE
        RET

queue_head: DW 0        ; empty to begin with
queue_tail: DW 0
job_a:      DW 0
num_a:      DB 7
job_b:      DW 0
num_b:      DB 8
job_c:      DW 0
num_c:      DB 9`,
    ),
    requires: {"call": {"label": "enqueue", "min": 3}},
    tests: [
      {"name": "7 at the front, 9 at the back", "expect": {"registers": {"B": 7, "C": 9}}},
      {"name": "other numbers", "setup": {"memory": {"num_a": [1], "num_c": [3]}}, "expect": {"registers": {"B": 1, "C": 3}}},
    ],
  },
]
