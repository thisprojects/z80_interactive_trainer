import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'pointers',
    title: 'Pointers',
    module: 'Data structures',
    intro: 'A pointer is an address that tells you where a value is.',
    content: [
      { type: 'text', text: 'Keep the address in HL. Then `(HL)` means the byte at that address. `DB 10,20,30` stores three bytes side by side.' },
      { type: 'text', text: '1. Point HL at the first byte with `LD HL,numbers`.\n2. Read it with `LD A,(HL)`.\n3. Move to the next byte with `INC HL`.\n4. Use `(HL)` again, such as `ADD A,(HL)`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,numbers   ; HL points at the 10
        LD A,(HL)       ; A = 10
        INC HL          ; HL points at the 20
        ADD A,(HL)      ; A = 30
        INC HL          ; HL points at the 30
        ADD A,(HL)      ; A = 60
        HALT
numbers: DB 10,20,30`,
      },
    ],
    task: ['Make `prices` holding 5, 10, 15 and 20.', 'Add them up with HL.', 'Leave the total in A.'],
    starterCode: startWith('define prices with DB after HALT'),
    requires: { words: ['hl', 'inc'] },
    hints: hints(
      ['This is the example with one more number.', 'Point HL at prices and load the first byte into A. Then use INC HL and ADD A,(HL) for each of the others.'],
      'Load the first number, then step and add three times.',
      `        ORG 0x8000
        LD HL,prices    ; HL points at the first price
        LD A,(HL)
        INC HL
        ADD A,(HL)      ; 5 + 10
        INC HL
        ADD A,(HL)      ; + 15
        INC HL
        ADD A,(HL)      ; + 20
        HALT
prices: DB 5,10,15,20`,
    ),
    tests: [
      { name: '5,10,15,20 gives 50', expect: { registers: { A: 50 }, memory: { prices: [5, 10, 15, 20] } } },
      { name: '1,2,3,4 gives 10', setup: { memory: { prices: [1, 2, 3, 4] } }, expect: { registers: { A: 10 } } },
      { name: '100,0,100,55 gives 255', setup: { memory: { prices: [100, 0, 100, 55] } }, expect: { registers: { A: 255 } } },
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays',
    module: 'Data structures',
    intro: 'An array is a row of values that you reach by position.',
    content: [
      { type: 'text', text: 'Each value is an element, and its index is its position, counting from 0. `ADD HL,DE` adds the pair DE to HL.' },
      { type: 'text', text: '1. Put the index in E and set D to 0.\n2. Point HL at the array.\n3. Add the index with `ADD HL,DE`.\n4. Read or write `(HL)`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,(choice)   ; A = 2, the index we want
        LD E,A
        LD D,0          ; DE = 2
        LD HL,table     ; HL = start of the array
        ADD HL,DE       ; HL = table + 2
        LD A,(HL)       ; A = 30
        ADD A,1         ; A = 31, memory still holds 30
        LD (HL),A       ; the array now holds 10,20,31,40
        HALT
choice: DB 2
table:  DB 10,20,30,40`,
      },
      { type: 'tip', text: 'An array of 4 elements has indexes 0 to 3. A bigger index reads whatever comes after it.' },
    ],
    task: ['Make `scores` holding 10, 20, 30, 40 and 50.', 'A holds an index from 0 to 4.', 'Add 5 to that element.'],
    starterCode: startWith('A holds the index, from 0 to 4', 'define scores with DB after HALT'),
    hints: hints(
      ['Turn the index into a 16-bit number in DE before you change A.', 'Point HL at scores and use ADD HL,DE. Then read through HL, add 5 and write it back.'],
      'Index into DE, add it to the start, then read, add and write.',
      `        ORG 0x8000
        LD E,A
        LD D,0          ; DE = the index
        LD HL,scores
        ADD HL,DE       ; HL points at the chosen element
        LD A,(HL)       ; read it
        ADD A,5
        LD (HL),A       ; write it back
        HALT
scores: DB 10,20,30,40,50`,
    ),
    tests: [
      { name: 'index 2', setup: { registers: { A: 2 } }, expect: { memory: { scores: [10, 20, 35, 40, 50] } } },
      { name: 'index 0, the first', setup: { registers: { A: 0 } }, expect: { memory: { scores: [15, 20, 30, 40, 50] } } },
      { name: 'index 4, the last', setup: { registers: { A: 4 } }, expect: { memory: { scores: [10, 20, 30, 40, 55] } } },
      { name: 'other scores', setup: { registers: { A: 3 }, memory: { scores: [1, 2, 3, 4, 5] } }, expect: { memory: { scores: [1, 2, 3, 9, 5] } } },
    ],
  },
  {
    id: 'array-loop',
    title: 'Looping over an array',
    module: 'Data structures',
    intro: 'A loop can visit every element of an array.',
    content: [
      { type: 'text', text: '`$` means the address of the line it is on. The `count` line comes straight after the list, so there `$` is the address just past its last byte. Subtracting `list`, the address of the first byte, leaves the length of the array.' },
      { type: 'text', text: 'Say `list` is at `0x8012`. Its three bytes end just before `0x8015`, so `$ - list` is `0x8015 - 0x8012`, which is 3.' },
      { type: 'text', text: 'In the example, adding `\'0\'` turns each digit into its character.' },
      { type: 'text', text: '1. Point HL at the first element.\n2. Load B with the number of elements.\n3. Work on `(HL)`.\n4. Move on with `INC HL`.\n5. Repeat with `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,list
        LD B,count      ; 3 elements
next:   LD A,(HL)
        ADD A,'0'       ; digit to character
        RST 0x10
        INC HL
        DJNZ next
        HALT
list:   DB 7,8,9
count   EQU $ - list    ; counted by the assembler`,
        prints: '789',
      },
    ],
    task: ['Make `values` holding 3, 5, 7, 9 and 11.', 'Double every element where it is.'],
    starterCode: startWith('define the array values with DB after HALT'),
    hints: hints(
      ['Define values after HALT. Point HL at it and put its length, 5, in B.', 'Read each element into A, change it, and write it back to the same place. ADD A,A doubles A. Do not forget INC HL, or you will keep editing the same element.'],
      'Define the array, then a loop that reads, doubles, writes back and steps on.',
      `        ORG 0x8000
        LD HL,values
        LD B,5          ; five elements
loop:   LD A,(HL)       ; read
        ADD A,A         ; double
        LD (HL),A       ; write back
        INC HL
        DJNZ loop
        HALT
values: DB 3,5,7,9,11`,
    ),
    tests: [
      { name: '3,5,7,9,11', expect: { memory: { values: [6, 10, 14, 18, 22] } } },
      { name: 'zeros and big values', setup: { memory: { values: [100, 0, 5, 7, 127] } }, expect: { memory: { values: [200, 0, 10, 14, 254] } } },
      { name: 'a neighbouring byte is untouched', setup: { memory: { values: [1, 2, 3, 4, 5, 9] } }, expect: { memory: { values: [2, 4, 6, 8, 10, 9] } } },
    ],
  },
  {
    id: 'array-terminator',
    title: 'End markers',
    module: 'Data structures',
    intro: 'A 0 at the end of an array shows a loop where to stop.',
    content: [
      { type: 'text', text: 'With an end marker you do not need to count the elements. So 0 cannot be an ordinary element.' },
      { type: 'text', text: '1. Point HL at the first element.\n2. Read it with `LD A,(HL)`.\n3. Test it with `OR A`.\n4. Stop with `JR Z,done` if it is 0.\n5. Otherwise use it, then `INC HL` and jump back.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,list
next:   LD A,(HL)       ; read an element
        OR A            ; sets Zero if it is 0
        JR Z,done       ; 0 is the end of the array
        ADD A,'0'       ; turn the digit into its character
        RST 0x10        ; print it
        INC HL          ; move to the next one
        JR next
done:   HALT
list:   DB 7,8,9,0      ; the final 0 marks the end`,
        prints: '789',
      },
    ],
    task: ['Make `nums` holding 4, 9, 15, 2 and then 0.', 'Add them up.', 'Leave the total in D.'],
    starterCode: startWith('define nums with DB after HALT, ending in 0'),
    hints: hints(
      ['Define nums after HALT with DB 4,9,15,2,0. The last 0 is not part of the sum. It marks the end.', 'Keep the running total in D, starting at 0. Loop: read an element into A, use OR A and JR Z to stop at the terminator, otherwise add it to D and INC HL.', 'ADD A,D leaves the sum in A, so copy it back into D with LD D,A before the next element.'],
      'Clear D, then loop until the terminator, adding each element to D.',
      `        ORG 0x8000
        LD HL,nums
        LD D,0          ; running total
next:   LD A,(HL)       ; read an element
        OR A            ; is it the 0 terminator?
        JR Z,done
        ADD A,D         ; add the total so far
        LD D,A          ; keep the new total
        INC HL
        JR next
done:   HALT
nums:   DB 4,9,15,2,0`,
    ),
    tests: [
      { name: '4,9,15,2 adds up to 30', expect: { registers: { D: 30 } } },
      { name: 'an empty array', setup: { memory: { nums: [0] } }, expect: { registers: { D: 0 } } },
      { name: 'a single element', setup: { memory: { nums: [7, 0] } }, expect: { registers: { D: 7 } } },
      { name: 'a longer array', setup: { memory: { nums: [1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { D: 36 } } },
      { name: 'stops at the first 0', setup: { memory: { nums: [5, 5, 0, 9, 9, 0] } }, expect: { registers: { D: 10 } } },
    ],
  },
  {
    id: 'strings',
    title: 'Strings',
    module: 'Data structures',
    intro: 'A string is an array of characters that ends with 0.',
    content: [
      { type: 'text', text: 'You write the 0 yourself, after the text. Each byte is already a character, so you can print it as it is.' },
      { type: 'text', text: '1. Point HL at the text.\n2. Read a character with `LD A,(HL)`.\n3. Stop at 0, using `OR A` and `JR Z`.\n4. Print it with `RST 0x10`.\n5. Move on with `INC HL` and repeat.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,msg
next:   LD A,(HL)       ; read a character
        OR A            ; is it the 0 terminator?
        JR Z,done
        RST 0x10        ; print it
        INC HL          ; next character
        JR next
done:   HALT
msg:    DB "Hi!",0`,
        prints: 'Hi!',
      },
    ],
    task: ['Make a string `msg` holding `Hello, Z80!`.', 'Print it with a loop.'],
    starterCode: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel

        ; define msg with DB after HALT

        HALT
`,
    hints: hints(
      ['Use the loop from the example with your own text.', 'End the string with a 0, so that the loop knows where to stop.'],
      'The loop from the example.',
      `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,msg
next:   LD A,(HL)
        OR A
        JR Z,done
        RST 0x10
        INC HL
        JR next
done:   HALT
msg:    DB "Hello, Z80!",0`,
    ),
    tests: [
      {"name": "Hello, Z80!", "expect": {"output": "Hello, Z80!"}},
      {"name": "a shorter string", "setup": {"memory": {"msg": [72, 105, 33, 0]}}, "expect": {"output": "Hi!"}},
    ],
  },
  {
    id: 'search',
    title: 'Searching an array',
    module: 'Data structures',
    intro: 'A search looks at each element until it finds the one you want.',
    content: [
      { type: 'text', text: '`CP (HL)` compares A with the element that HL points at.' },
      { type: 'text', text: '1. Put the wanted value in A.\n2. Point HL at the array and put its length in B.\n3. Compare with `CP (HL)`.\n4. Jump out with `JR Z,found` on a match.\n5. Otherwise `INC HL` and `DJNZ`.\n6. After the loop, nothing matched.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,data
        LD B,5
        LD A,30         ; the value wanted
next:   CP (HL)
        JR Z,found
        INC HL
        DJNZ next
        LD A,'N'        ; not found
        JR show
found:  LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT
data:   DB 10,20,30,40,50`,
        prints: 'Y',
      },
    ],
    task: ['Make `text` holding the characters `Hello*Z80`.', 'If it contains `*`, put 1 in D.', 'Otherwise put 0 in D.'],
    starterCode: startWith('define text with DB after HALT'),
    hints: hints(
      ['Use the loop from the example. The array is text, and B is 9.', 'Set D to 0 before the loop. Set it to 1 only when you find a match.'],
      'Start D at 0, search, set D on a match.',
      `        ORG 0x8000
        LD HL,text
        LD B,9
        LD D,0
        LD A,'*'
next:   CP (HL)
        JR Z,found
        INC HL
        DJNZ next
        HALT
found:  LD D,1
        HALT
text:   DB "Hello*Z80"`,
    ),
    tests: [
      { name: 'star in the middle', expect: { registers: { D: 1 } } },
      { name: 'not present', setup: { memory: { text: [72, 101, 108, 108, 111, 45, 90, 56, 48] } }, expect: { registers: { D: 0 } } },
      { name: 'star at the very end', setup: { memory: { text: [72, 101, 108, 108, 111, 90, 56, 48, 0x2a] } }, expect: { registers: { D: 1 } } },
      { name: 'star just past the end is not searched', setup: { memory: { text: [72, 101, 108, 108, 111, 90, 56, 48, 49, 0x2a] } }, expect: { registers: { D: 0 } } },
    ],
  },
  {
    id: 'search-cpir',
    title: 'Searching with CPIR',
    module: 'Data structures',
    intro: 'One instruction can do the whole search for an exact value.',
    requires: { words: ['cpir'] },
    content: [
      { type: 'text', text: '`CPIR` ("compare, increment and repeat") compares A with `(HL)`, moves `HL` on and takes 1 from `BC`. It repeats until it finds a match or `BC` reaches 0.' },
      { type: 'text', text: '1. Put the wanted value in A.\n2. Point HL at the array.\n3. Put its length in BC.\n4. Run `CPIR`.\n5. Test Zero with `JR Z` or `JR NZ`. Zero is set if a match was found.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,data
        LD BC,5         ; five elements
        LD A,30         ; the value wanted
        CPIR
        JR Z,found
        LD A,'N'        ; not found
        JR show
found:  LD A,'Y'
show:   RST 0x10        ; prints Y
        HALT
data:   DB 10,20,30,40,50`,
        prints: 'Y',
      },
      {
        type: 'table',
        head: ['Compares 30 with', 'BC afterwards', 'HL then points at', 'Match?'],
        rows: [
          ['`10`', '`4`', '`20`', 'No'],
          ['`20`', '`3`', '`30`', 'No'],
          ['`30`', '`2`', '`40`', 'Yes, so it stops'],
        ],
      },
      { type: 'tip', text: 'After a match, `HL` points one place past it, because `CPIR` moves on before it stops.' },
      { type: 'tip', text: '`CPIR` can only look for an exact value. To find something else, such as a number over 30, write your own loop.' },
    ],
    task: ['Make `text` holding the five characters `KEY=7`.', 'Find the `=` with `CPIR` and put the character after it in D.', 'If there is no `=`, put 0 in D. An `=` is never the last character.'],
    starterCode: startWith('define text with DB after HALT'),
    hints: hints(
      ['Set up A, HL and BC as in the example. The length is 5.', 'After a match, HL already points at the character after the =. Read it with LD D,(HL).'],
      'Start D at 0, search, then read through HL on a match.',
      `        ORG 0x8000
        LD HL,text
        LD BC,5
        LD D,0
        LD A,'='
        CPIR
        JR NZ,done      ; no match
        LD D,(HL)       ; the character after it
done:   HALT
text:   DB "KEY=7"`,
    ),
    tests: [
      { name: 'KEY=7', expect: { registers: { D: 0x37 } } },
      { name: 'first character', setup: { memory: { text: [61, 57, 65, 66, 67] } }, expect: { registers: { D: 0x39 } } },
      { name: 'no equals sign', setup: { memory: { text: [75, 69, 89, 45, 55] } }, expect: { registers: { D: 0 } } },
      { name: 'equals just past the end is not searched', setup: { memory: { text: [75, 69, 89, 45, 55, 61, 56] } }, expect: { registers: { D: 0 } } },
    ],
  },
  {
    id: 'max-min',
    title: 'Largest and smallest',
    module: 'Data structures',
    intro: 'Keep the best value so far while you loop.',
    content: [
      { type: 'text', text: 'This finds the smallest value. Start with 255, because no byte is bigger. For the largest, start at 0 and turn the test round.' },
      { type: 'text', text: '1. Put 255 in C, the best so far.\n2. Read an element with `LD A,(HL)`.\n3. Compare it with `CP C`.\n4. Skip with `JR NC` if it is not smaller.\n5. Otherwise keep it with `LD C,A`.\n6. Move on with `INC HL` and `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,data
        LD B,4
        LD C,255        ; the best so far
next:   LD A,(HL)
        CP C
        JR NC,keep      ; not smaller
        LD C,A          ; a new best
keep:   INC HL
        DJNZ next
        HALT            ; C = 4
data:   DB 23,4,91,17`,
      },
    ],
    task: ['Make `list` with `DB`, after `HALT`, holding 23, 0, 91, 17 and 4.', 'Put the smallest value in C, ignoring any zeros.', 'At least one value is not 0.'],
    starterCode: startWith('define list with DB after HALT'),
    hints: hints(
      ['Use the loop from the example and start the best at 255.', 'Before comparing, test the element with OR A. If it is 0, jump past the code that keeps it.'],
      'Skip the zeros, then compare as before.',
      `        ORG 0x8000
        LD HL,list
        LD B,5
        LD C,255        ; the best so far
next:   LD A,(HL)
        OR A            ; is it 0?
        JR Z,keep       ; yes: ignore it
        CP C
        JR NC,keep      ; not smaller
        LD C,A
keep:   INC HL
        DJNZ next
        HALT            ; C = 4
list:   DB 23,0,91,17,4`,
    ),
    tests: [[23, 0, 91, 17, 4], [9, 0, 8, 0, 7], [200, 0, 0, 0, 0], [0, 0, 0, 0, 1], [5, 50, 60, 70, 80]].map((list) => ({
      name: list.join(', '),
      setup: { memory: { list } },
      expect: { registers: { C: Math.min(...list.filter((n) => n)) } },
    })),
  },
  {
    id: 'no-duplicates',
    title: 'Adding to a list',
    module: 'Data structures',
    intro: 'A list keeps its values and a count of how many it has.',
    content: [
      { type: 'text', text: '`DS 2` ("define space") reserves two empty bytes, so the list has room to grow. Nothing stops you writing past the end, so check first. `INC (HL)` adds 1 to the byte at HL.' },
      { type: 'text', text: '1. Read the count with `LD A,(length)`.\n2. Stop if the list is full, using `CP` and `JR NC`.\n3. Add the count to the list address with `ADD HL,DE`.\n4. Store the value there.\n5. Add 1 to the count.' },
      {
        type: 'code',
        code: `        ORG 0x8000
ROOM    EQU 4
        LD A,(length)
        CP ROOM
        JR NC,full
        LD E,A
        LD D,0
        LD HL,list
        ADD HL,DE       ; first free slot
        LD (HL),50
        LD HL,length
        INC (HL)
full:   HALT
length: DB 2
list:   DB 10,20
        DS 2            ; room to grow`,
      },
    ],
    task: ['`list` has room for 6 and `length` starts at 0.', 'Add the value in A to the end of the list, then add 1 to `length`.', 'Do nothing if the list is full.'],
    starterCode: startWith('A = value to add'),
    hints: hints(
      ['Put the value somewhere safe (C) because you need A for the length.', 'Compare the length with 6. If there is room, compute list + length, store C there, then INC the length.'],
      'Check, find the free slot, store, count.',
      `        ORG 0x8000
        LD C,A          ; keep the value
        LD A,(length)
        CP 6
        JR NC,full
        LD E,A
        LD D,0
        LD HL,list
        ADD HL,DE
        LD (HL),C
        LD HL,length
        INC (HL)
full:   HALT
length: DB 0
list:   DS 6`,
    ),
    tests: [
      { name: 'into an empty list', setup: { registers: { A: 9 } }, expect: { memory: { length: [1], list: [9] } } },
      { name: 'into a list of two', setup: { registers: { A: 3 }, memory: { length: [2], list: [1, 2] } }, expect: { memory: { length: [3], list: [1, 2, 3] } } },
      { name: 'full list', setup: { registers: { A: 7 }, memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } }, expect: { memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } } },
    ],
  },
  {
    id: 'block-copy',
    title: 'Copying a block',
    module: 'Data structures',
    intro: '`LDIR` ("load, increment and repeat") copies a row of bytes in one instruction.',
    content: [
      { type: 'text', text: 'It copies BC bytes, starting at HL, to the place starting at DE. `DS 3` reserves three empty bytes.' },
      { type: 'text', text: '1. Point HL at the bytes to copy.\n2. Point DE at the place to copy to.\n3. Put the number of bytes in BC.\n4. Copy with `LDIR`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,src
        LD DE,dst
        LD BC,3
        LDIR            ; copy 3 bytes from src to dst
        LD A,(dst)
        RST 0x10        ; prints H
        HALT
src:    DB "Hi!"
dst:    DS 3            ; three empty bytes`,
        prints: 'H',
      },
      { type: 'tip', text: 'BC must not be 0. `LDIR` would then copy 65536 bytes.' },
    ],
    task: ['Make `source` holding 1, 2, 3, 4, 5 and 6, and `target` with `DS 6`.', 'Copy `source` into `target`.'],
    starterCode: startWith('define source (DB) and target (DS) after HALT'),
    hints: hints(
      ['Put both blocks after HALT: source with DB and its six values, target with DS 6.', 'Set HL to the source address, DE to the target address and BC to the number of bytes (LD HL,source and so on), then you need one block instruction.'],
      'Define the two blocks, set up HL, DE and BC, then LDIR.',
      `        ORG 0x8000
        LD HL,source
        LD DE,target
        LD BC,6
        LDIR            ; copy BC bytes from (HL) to (DE)
        HALT
source: DB 1,2,3,4,5,6
target: DS 6`,
    ),
    tests: [
      { name: 'copy 1 to 6', expect: { memory: { source: [1, 2, 3, 4, 5, 6], target: [1, 2, 3, 4, 5, 6] } } },
      { name: 'copy other values', setup: { memory: { source: [9, 8, 7, 6, 5, 4], target: [0, 0, 0, 0, 0, 0, 0] } }, expect: { memory: { source: [9, 8, 7, 6, 5, 4], target: [9, 8, 7, 6, 5, 4, 0] } } },
      { name: 'zeros and 255', setup: { memory: { source: [0, 255, 0, 255, 0, 255] } }, expect: { memory: { target: [0, 255, 0, 255, 0, 255] } } },
    ],
  },
  {
    id: 'records',
    title: 'Records',
    module: 'Data structures',
    intro: 'A record keeps values that belong together side by side.',
    content: [
      { type: 'text', text: 'A player might have health, ammo and score. Each is a field, and its offset is how far it is from the start.' },
      { type: 'text', text: 'The record `player` is three bytes, one after another. Each constant is an `EQU` value that holds the offset of one field. It is a position, not the value stored there.' },
      {
        type: 'table',
        head: ['Constant', 'Field it names', 'Where it is', 'Value in `player`'],
        rows: [
          ['`HEALTH`\u00a0=\u00a00', 'health', 'first byte, `player`', '`100`'],
          ['`AMMO`\u00a0=\u00a01', 'ammo', 'one byte on, `player+1`', '`5`'],
          ['`SCORE`\u00a0=\u00a02', 'score', 'two bytes on, `player+2`', '`20`'],
        ],
      },
      { type: 'text', text: 'In `player+SCORE` the assembler adds the offset to the address of the label. So `player+SCORE` means `player+2`. This is a constant expression, worked out before the program runs.' },
      { type: 'text', text: '1. Name each offset with `EQU`.\n2. Point HL at a field with `LD HL,player+SCORE`.\n3. Read or write `(HL)`.' },
      {
        type: 'code',
        code: `HEALTH  EQU 0           ; offsets of each field
AMMO    EQU 1
SCORE   EQU 2
        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,player+SCORE ; HL = address of the score field
        LD A,(HL)
        LD C,A
        LD B,0
        CALL 0x2D2B
        CALL 0x2DE3     ; prints 20
        HALT
player: DB 100,5,20     ; health, ammo, score`,
        prints: '20',
      },
    ],
    task: ['Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `EQU`.', 'Make `hero` holding 3, 6 and 40: lives, keys and coins.', 'Take 1 from the `KEYS` field and add 15 to the `COINS` field.'],
    starterCode: startWith('define the record hero with DB after HALT'),
    hints: hints(
      ['Put the record after HALT: the label hero, then DB with the three values in order (lives, keys, coins).', 'Point HL straight at a field by adding its offset to the label, as in LD HL,hero+KEYS.', 'Work on each field with a read, a change and a write back, e.g. DEC (HL) works directly on memory.'],
      'Define the record, DEC (HL) on the keys byte, ADD to the coins byte.',
      `LIVES   EQU 0
KEYS    EQU 1
COINS   EQU 2
        ORG 0x8000
        LD HL,hero+KEYS
        DEC (HL)
        LD HL,hero+COINS
        LD A,(HL)
        ADD A,15
        LD (HL),A
        HALT
hero:   DB 3,6,40       ; lives, keys, coins`,
    ),
    tests: [
      { name: 'typical hero', expect: { memory: { hero: [3, 5, 55] } } },
      { name: 'last key', setup: { memory: { hero: [2, 1, 0] } }, expect: { memory: { hero: [2, 0, 15] } } },
      { name: 'coins reach 255', setup: { memory: { hero: [1, 9, 240] } }, expect: { memory: { hero: [1, 8, 255] } } },
    ],
  },
  {
    id: 'index-registers',
    title: 'Reading fields with IX',
    module: 'Data structures',
    intro: '`IX` is a pointer that stays at the start of a record while you reach any of its fields.',
    content: [
      { type: 'text', text: '`IX` is an "index register". Like HL, it holds an address. Unlike HL, you can add an offset inside the brackets: `(IX+2)` is the byte two places after that address.' },
      { type: 'text', text: 'HL can only use the byte it points at. To reach another field you must change HL, then keep track of where it is. IX does not move, so you can read the fields in any order.' },
      {
        type: 'table',
        head: ['To read the score', 'What happens to the pointer'],
        rows: [
          ['`LD HL,player+SCORE` then `LD A,(HL)`', 'HL now points at the score'],
          ['`LD A,(IX+SCORE)`', 'IX still points at the start'],
        ],
      },
      { type: 'text', text: 'IX instructions are longer and slower than HL ones. Use IX to work on several fields of one record. Use HL to go through bytes one after another.' },
      { type: 'text', text: '1. Point IX at the record with `LD IX,player`.\n2. Read a field with `LD A,(IX+SCORE)`.\n3. Change it.\n4. Store it with `LD (IX+SCORE),A`.' },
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
      { type: 'tip', text: 'There is also `IY`. Leave it alone, because the Spectrum ROM uses it.' },
      { type: 'tip', text: 'Most instructions that take `(HL)` also take `(IX+d)`, such as `ADD A,(IX+1)`.' },
    ],
    task: ['Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `EQU`.', 'Make `point` holding 3, 4 and 0: x, y and total.', 'Using `IX`, set the `TOTAL` field to x plus y. Then double the y field.'],
    starterCode: startWith('define the record point after HALT, then use IX on it'),
    hints: hints(
      ['Define point with DB after HALT, point IX at it with LD IX,point, then read x with LD A,(IX+XPOS) and add y with ADD A,(IX+YPOS).', 'Store the sum with LD (IX+TOTAL),A, then double y: read it, ADD A,A, write it back.'],
      'Define the record, compute the total first, then double y.',
      `XPOS    EQU 0
YPOS    EQU 1
TOTAL   EQU 2
        ORG 0x8000
        LD IX,point
        LD A,(IX+XPOS)
        ADD A,(IX+YPOS) ; x + y
        LD (IX+TOTAL),A
        LD A,(IX+YPOS)
        ADD A,A         ; y * 2
        LD (IX+YPOS),A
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
    title: 'A list of records',
    module: 'Data structures',
    intro: 'Records of the same shape can sit one after another under the same label.',
    content: [
      { type: 'text', text: 'Each record here is three bytes, so adding 3 to IX moves to the next one.' },
      { type: 'text', text: '1. Point IX at the first record.\n2. Put the record size in DE.\n3. Use the fields with `(IX+offset)`.\n4. Move on with `ADD IX,DE`.' },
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
    ],
    task: ['Name the offsets `HEALTH`, `AMMO` and `SCORE` (0, 1 and 2), and the record size `SIZE` (3), with `EQU`.', 'Make `players` with records (100, 2, 20), (80, 0, 40) and (60, 7, 0): health, ammo and score.', 'In every record, set the `AMMO` field to 10 and add 5 to the `SCORE` field.'],
    starterCode: startWith('define the list players after HALT, then use IX on it'),
    hints: hints(
      ['Define players after HALT: nine DB values, three records of health, ammo and score.', 'Point IX at players, put the number of players in B and the record size in DE. Each pass changes the ammo and score fields with (IX+offset), then moves IX on to the next record.'],
      'A loop of three passes: set the ammo, add to the score, then step IX on by three.',
      `HEALTH  EQU 0
AMMO    EQU 1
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
    id: 'lookup-tables',
    title: 'Lookup tables',
    module: 'Data structures',
    intro: 'A lookup table stores answers that you pick by index.',
    content: [
      { type: 'text', text: 'It can be shorter than working each answer out. This table holds powers of 2.' },
      { type: 'text', text: '1. Write the answers in order with `DB`.\n2. Point HL at the table.\n3. Put the index in E and 0 in D.\n4. Add them with `ADD HL,DE`.\n5. Read the answer with `LD A,(HL)`.' },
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
      { type: 'tip', text: 'An index past the end reads other bytes. Check the input if it could be too big.' },
    ],
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square, using the table `squares`, which is already in the editor.'],
    starterCode: `${startWith('A contains a digit 0-9')}squares: DB 0,1,4,9,16,25,36,49,64,81\n`,
    hints: hints(
      ['The digit is the index.', 'Use A as the index: copy it to E, clear D, and add the table address to it.'],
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
    intro: 'A jump table lets a number choose which code runs.',
    content: [
      { type: 'text', text: 'Use a jump table when a number, such as 0, 1 or 2, must pick which code runs. With many cases, it is shorter than comparing them one at a time.' },
      { type: 'text', text: 'No single instruction can jump to a case label. `JP (HL)` can jump to an address held in HL, so you work out an address from the number.' },
      { type: 'text', text: 'The table is a row of `JP` instructions, one for each case. Each `JP` is 3 bytes long: 1 byte that means "jump", then 2 bytes for the address. So choice 1 starts 3 bytes in and choice 2 starts 6 bytes in.' },
      { type: 'text', text: '1. Put the choice in DE: the choice in E and 0 in D.\n2. Point HL at the start of the table with `LD HL,table`.\n3. Add DE three times with `ADD HL,DE`, to move on 3 bytes for each choice.\n4. Jump there with `JP (HL)`. The `JP` found there takes you to the case.' },
      {
        type: 'table',
        head: ['Choice', 'Bytes into the table', 'Instruction there'],
        rows: [
          ['`0`', '`0`', '`JP case0`'],
          ['`1`', '`3`', '`JP case1`'],
          ['`2`', '`6`', '`JP case2`'],
        ],
      },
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
        ADD HL,DE
        ADD HL,DE       ; 3 bytes for each choice
        JP (HL)         ; land on a JP below
table:  JP case0
        JP case1
        JP case2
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
      { type: 'text', text: 'A jump does not come back, so each case must finish by itself and not run on into the next one.' },
      { type: 'tip', text: 'A choice past the end jumps to a random place. Check it first if it could be too big.' },
    ],
    task: ['A holds 0, 1 or 2.', 'Use a jump table to put 10, 20 or 30 in B.'],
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
        ADD HL,DE
        ADD HL,DE       ; each JP is 3 bytes
        JP (HL)
table:  JP case0
        JP case1
        JP case2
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
    title: 'Linked lists',
    module: 'Data structures',
    intro: 'In a linked list, each item says where the next one is.',
    content: [
      { type: 'text', text: 'In a normal list, the order of the values is their order in memory. That is fine until you want a new value in the middle. To put `4` between `5` and `9`, every later value must first move up to make room.' },
      {
        type: 'table',
        head: ['Place in memory', 'Before', 'After adding 4'],
        rows: [
          ['first', '`2`', '`2`'],
          ['second', '`5`', '`5`'],
          ['third', '`9`', '`4`, the new value'],
          ['fourth', '`7`', '`9`, moved'],
          ['fifth', 'free', '`7`, moved'],
        ],
      },
      { type: 'text', text: 'Here only two values move. Now picture a game with 100 enemies, where one more must go near the front. Almost all 100 must move, which takes time on every change. Removing one means moving them all back.' },
      { type: 'text', text: 'In a linked list, the order comes from the addresses, not from where the items are. A new item can go in any free space. You change two addresses and nothing moves, however long the list is.' },
      {
        type: 'table',
        head: ['Job', 'Normal list', 'Linked list'],
        rows: [
          ['Space for each value', '1 byte', '3 bytes'],
          ['Read the fifth value', 'go straight to it', 'pass the four before it'],
          ['Add or remove in the middle', 'move every later value', 'change addresses, move nothing'],
          ['Good for', 'short or fixed lists', 'lists that change often'],
        ],
      },
      { type: 'text', text: 'The price is 2 extra bytes for each item, and you cannot go straight to the fifth one. So use a normal list if it is short or rarely changes. Use a linked list when items are often added or removed.' },
      { type: 'text', text: 'Items can be anywhere in memory, so each says where the next is. An item is 3 bytes: a value, then the 2-byte address of the next item. The last item is the tail, with a next address of 0.' },
      { type: 'text', text: 'You also need to know where the list starts. A 2-byte variable called `head` holds the address of the first item, which is labelled `first`. You write it as `head: DW first`.' },
      { type: 'text', text: 'In memory, each address is stored low half first, then high half. Here `head` is at `$8018`, `first` is at `$801A` and the tail is at `$801D`.' },
      {
        type: 'table',
        head: ['Address', 'Holds', 'What it is'],
        rows: [
          ['`$8018` and `$8019`', '`$1A` and `$80`', '`head`: the address of `first`'],
          ['`$801A`', '`7`', 'value of `first`'],
          ['`$801B`', '`$1D`', 'low half of the next address'],
          ['`$801C`', '`$80`', 'high half of the next address'],
          ['`$801D`', '`8`', 'value of the tail'],
          ['`$801E` and `$801F`', '`0` and `0`', 'no next item'],
        ],
      },
      { type: 'text', text: '1. Put the address of `first` into HL with `LD HL,(head)`, so that the value of `first` can be read.\n2. Stop if HL is 0. `LD A,H` then `OR L` gives 0 only if both halves are 0.\n3. Read the value into A with `LD A,(HL)`. HL holds the address of the item, and the value is its first byte.\n4. Move on with `INC HL` and read the low half of the next address into E with `LD E,(HL)`.\n5. Move on with `INC HL` and read the high half of the next address into D with `LD D,(HL)`. DE now holds the next address.\n6. Move that address into HL with `EX DE,HL` ("exchange"). Then jump back to step 2.' },
      { type: 'text', text: 'Why can step 1 load `head` into HL at once, but not later steps? `head` is at a fixed address, which you can write into the instruction. The brackets copy the 2 bytes stored there into HL. Later the address you need to read from is in HL, and there is no `LD HL,(HL)`. So you read one half at a time.' },
      { type: 'text', text: 'You cannot write `LD HL,DE`, because the Z80 has no such instruction. You could copy one half at a time with `LD H,D` and `LD L,E`, but `EX DE,HL` moves it in one instruction. `EX DE,HL` swaps the two pairs: HL gets what DE held, and DE gets what HL held.' },
      { type: 'text', text: 'You only care about the new HL. DE is left with the old position, which is not needed, and the next pass writes over it.' },
      {
        type: 'table',
        head: ['After', 'HL', 'DE', 'Meaning'],
        rows: [
          ['`LD HL,(head)`', '`$801A`', 'not set yet', 'HL has the address of `first`'],
          ['`LD A,(HL)`', '`$801A`', 'not set yet', 'A is 7, the value of `first`'],
          ['`INC HL`', '`$801B`', 'not set yet', 'on the low half'],
          ['`LD E,(HL)`', '`$801B`', 'E is `$1D`', 'low half saved'],
          ['`INC HL`', '`$801C`', 'E is `$1D`', 'on the high half'],
          ['`LD D,(HL)`', '`$801C`', '`$801D`', 'next address complete'],
          ['`EX DE,HL`', '`$801D`', '`$801C`', 'swapped: HL is on the tail'],
        ],
      },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,(head)    ; HL = the address of first
next:   LD A,H
        OR L            ; is the address 0?
        JR Z,done
        LD A,(HL)       ; the value at the address in HL
        ADD A,'0'
        RST 0x10        ; prints 7, then 8
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR next
done:   HALT
head:   DW first
first:  DB 7
        DW tail
tail:   DB 8
        DW 0            ; the last item`,
        prints: '78',
      },
    ],
    task: ['Add up the values in the list.', 'Leave the total in B.'],
    starterCode: `        ORG 0x8000

        ; add up the values into B

        HALT

head:   DW first
first:  DB 7
        DW second
second: DB 8
        DW tail
tail:   DB 9
        DW 0
`,
    hints: hints(
      ['Use the loop from the example. Only what you do with each value changes.', 'Set B to 0 first. For each value, copy B to A, add (HL), and copy the answer back.'],
      'Walk the list and keep the total in B.',
      `        ORG 0x8000
        LD B,0
        LD HL,(head)
next:   LD A,H
        OR L
        JR Z,done
        LD A,B
        ADD A,(HL)      ; add this value
        LD B,A
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR next
done:   HALT
head:   DW first
first:  DB 7
        DW second
second: DB 8
        DW tail
tail:   DB 9
        DW 0`,
    ),
    tests: [
      { name: '7 + 8 + 9', expect: { registers: { B: 24 } } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], tail: [3] } }, expect: { registers: { B: 6 } } },
    ],
  },
  {
    id: 'list-insert',
    title: 'Adding to a linked list',
    module: 'Data structures',
    intro: 'To add an item to a linked list, you change two addresses.',
    content: [
      { type: 'text', text: 'A linked list can grow in the middle without moving any item. The new item goes in any free space, and two addresses change.' },
      {
        type: 'table',
        head: ['Item', 'Next address before', 'Next address after'],
        rows: [
          ['`first`', '`tail`', '`extra`'],
          ['`extra`', 'none yet', '`tail`'],
          ['`tail`', '`0`', '`0`'],
        ],
      },
      { type: 'text', text: '1. Name the place of the next address `NEXT`, which is 1, after the value byte.\n2. Copy where `first` points into the new item, with `LD HL,(first+NEXT)` and `LD (extra+NEXT),HL`.\n3. Then point `first` at the new item, with `LD HL,extra` and `LD (first+NEXT),HL`.' },
      { type: 'text', text: 'Why `first+NEXT` and not `INC HL`? You know which item you want before the program runs, so the assembler can work out the address. One instruction then copies both bytes.' },
      { type: 'text', text: 'The printing loop cannot do this. Its item changes on every pass, so its address is only in HL. There you step along with `INC HL`.' },
      { type: 'text', text: 'The order matters. `first` holds the only note of where the rest of the list is. Overwrite it too soon and the new item would copy its own address, so it points at itself.' },
      {
        type: 'code',
        code: `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,(first+NEXT)
        LD (extra+NEXT),HL
        LD HL,extra
        LD (first+NEXT),HL
        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 7
        DW tail
tail:   DB 9
        DW 0
extra:  DB 8
        DW 0`,
        prints: '789',
      },
      { type: 'tip', text: 'To add at the front, change where the list starts instead of an item.' },
    ],
    task: ['Name the offset `NEXT` (1) with `EQU`.', 'The list is `first`, `second` and `tail`, holding 2, 5 and 9. `extra` holds 4 and is not in the list.', 'Add `extra` between `second` and `tail`. The code below prints the list, which should show `2549`.'],
    starterCode: `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen

        ; add extra between second and tail, before printing

        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 2
        DW second
second: DB 5
        DW tail
tail:   DB 9
        DW 0
extra:  DB 4
        DW 0
`,
    hints: hints(
      ['Two addresses change. Set the one inside extra first.', 'Copy the next address held in second into extra, then point second at extra.'],
      'Point the new item onwards, then point the list at it.',
      `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,(second+NEXT)
        LD (extra+NEXT),HL
        LD HL,extra
        LD (second+NEXT),HL
        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 2
        DW second
second: DB 5
        DW tail
tail:   DB 9
        DW 0
extra:  DB 4
        DW 0`,
    ),
    tests: [
      { name: '2, 5, 4, 9', expect: { output: '2549' } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], extra: [3], tail: [4] } }, expect: { output: '1234' } },
    ],
  },
  {
    id: 'list-remove',
    title: 'Removing from a linked list',
    module: 'Data structures',
    intro: 'To remove an item, make the one before it point past it.',
    content: [
      { type: 'text', text: 'Removing an item moves nothing either. You make the item before it skip past it.' },
      {
        type: 'table',
        head: ['Item', 'Next address before', 'Next address after'],
        rows: [
          ['`first`', '`second`', '`tail`'],
          ['`second`', '`tail`', '`tail`, but never reached'],
          ['`tail`', '`0`', '`0`'],
        ],
      },
      { type: 'text', text: '1. Find the item before the one to remove. Here that is `first`.\n2. Read the next address of `second` with `LD HL,(second+NEXT)`. It says what comes afterwards.\n3. Store it in `first` with `LD (first+NEXT),HL`, so the list goes straight there.' },
      { type: 'text', text: 'The removed item is still in memory, but nothing leads to it. Its 3 bytes are free for a new item.' },
      {
        type: 'code',
        code: `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,(second+NEXT)
        LD (first+NEXT),HL
        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 7
        DW second
second: DB 8
        DW tail
tail:   DB 9
        DW 0`,
        prints: '79',
      },
      { type: 'tip', text: 'Removing the first item is different: nothing is before it, so you change where the list starts.' },
    ],
    task: ['Name the offset `NEXT` (1) with `EQU`.', 'The list is `first`, `second`, `third` and `tail`, holding 2, 5, 6 and 9.', 'Remove `third` from the list. The code below prints the list, which should show `259`.'],
    starterCode: `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen

        ; remove third, before the list is printed

        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 2
        DW second
second: DB 5
        DW third
third:  DB 6
        DW tail
tail:   DB 9
        DW 0
`,
    hints: hints(
      ['Which item is just before third? Its address is the one to change.', 'Copy the next address held in third into second.'],
      'Make second point where third pointed.',
      `        ORG 0x8000
NEXT    EQU 1
        LD A,2
        CALL 0x1601     ; open the screen
        LD HL,(third+NEXT)
        LD (second+NEXT),HL
        LD HL,(head)
show:   LD A,H
        OR L
        JR Z,done
        LD A,(HL)
        ADD A,'0'
        RST 0x10        ; prints each value
        INC HL
        LD E,(HL)       ; low half of the next address
        INC HL
        LD D,(HL)       ; high half, so DE = the next item
        EX DE,HL        ; swap, so HL = the next item
        JR show
done:   HALT
head:   DW first
first:  DB 2
        DW second
second: DB 5
        DW third
third:  DB 6
        DW tail
tail:   DB 9
        DW 0`,
    ),
    tests: [
      { name: '2, 5, 9', expect: { output: '259' } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], third: [3], tail: [4] } }, expect: { output: '124' } },
    ],
  },
]
