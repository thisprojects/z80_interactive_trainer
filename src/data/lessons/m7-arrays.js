import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'array-loop',
    title: 'Looping over an array',
    module: 'Arrays and strings',
    intro: 'Combine a pointer in HL with a counter in B to visit every element.',
    content: [
      { type: 'text', text: 'The array is processed one byte at a time, in order. Here each element is a single digit, so adding `\'0\'` turns it into a character to print.' },
      { type: 'text', text: 'To work through an array:\n1. Point HL at the first element.\n2. Load B with the number of elements.\n3. Work on `(HL)`.\n4. Move on with `INC HL`.\n5. Repeat with `DJNZ`.' },
      { type: 'compare', high: 'for x in list:\n    show(x)', z80: '        LD HL,list\n        LD B,3\nnext:   LD A,(HL)\n        ADD A,\'0\'\n        RST 0x10\n        INC HL\n        DJNZ next\n        HALT\nlist:   DB 7,8,9' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,list
        LD B,3          ; three elements
next:   LD A,(HL)
        ADD A,'0'       ; turn the digit into its character
        RST 0x10        ; print the element
        LD A,13
        RST 0x10        ; and a new line
        INC HL          ; move to the next one
        DJNZ next
        HALT
list:   DB 7,8,9`,
        prints: '7\n8\n9\n',
      },
      { type: 'tip', text: 'Writing back works the same way: `LD (HL),A` stores over the element HL points at, so you can change an array in place.' },
    ],
    task: ['Create an array called values holding the five bytes 3, 5, 7, 9 and 11.', 'Double every element in place, using a loop.'],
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
    title: 'Ending an array with 0',
    module: 'Arrays and strings',
    intro: 'Put a 0 after the last element, and a loop can find the end by itself, with no counter.',
    content: [
      { type: 'text', text: 'A counter in B works when you know the length. Another way is to end the array with a 0 byte, a "terminator", so the data marks its own end.' },
      { type: 'text', text: '`OR A` keeps A and sets Zero when A is 0. So 0 can no longer be a real element.' },
      { type: 'text', text: 'To loop up to a terminator:\n1. Point HL at the first element.\n2. Read it with `LD A,(HL)`.\n3. Test it with `OR A`, and leave with `JR Z,done`.\n4. Work on the element.\n5. Move on with `INC HL` and go back with `JR`.' },
      { type: 'compare', high: 'i = 0\nwhile list[i] != 0:\n    show(list[i])\n    i += 1', z80: '        LD HL,list\nnext:   LD A,(HL)\n        OR A\n        JR Z,done\n        ADD A,\'0\'\n        RST 0x10\n        INC HL\n        JR next\ndone:   HALT\nlist:   DB 7,8,9,0' },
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
      { type: 'tip', text: 'Now you can add or remove elements and the loop needs no change. Just keep the 0 at the end. Forget it and the loop runs on into whatever bytes follow.' },
    ],
    task: ['Create an array called nums holding the bytes 4, 9, 15 and 2, followed by a 0 to end it.', 'Add up all the elements, without counting them, and leave the total in register D.'],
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
    title: 'Strings: text in memory',
    module: 'Arrays and strings',
    intro: 'A string is an array of characters, so the 0 terminator you have just met works for text too.',
    content: [
      { type: 'text', text: '`DB "text"` stores the character codes of the text, one byte each, and you add the 0 yourself. The print loop is the one from the last lesson, with one step fewer: each byte is already a character, so there is no `\'0\'` to add.' },
      { type: 'text', text: 'To print a string:\n1. Point HL at the text.\n2. Read a character with `LD A,(HL)`.\n3. Stop at the 0, using `OR A` and `JR Z`.\n4. Print it with `RST 0x10`.\n5. Move on with `INC HL` and repeat.' },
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
    task: ['Create a string called `msg` holding `Hello, Z80!` and print it.'],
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
    id: 'block-copy',
    title: 'Copying blocks of memory',
    module: 'Arrays and strings',
    intro: '`LDIR` ("load, increment, repeat") copies a whole block in one instruction.',
    content: [
      { type: 'text', text: 'The Z80 has a block instruction that copies without a loop of your own. `LDIR` ("load, increment, repeat") leaves BC at 0. In the example, `DS 3` ("define space") reserves three zero bytes.' },
      { type: 'text', text: 'To copy a block:\n1. Point HL at the source.\n2. Point DE at the destination.\n3. Put the number of bytes in BC.\n4. Copy with `LDIR`.' },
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
      { type: 'tip', text: 'If the destination overlaps the source and sits above it, `LDIR` would overwrite bytes it has not copied yet. Use `LDDR` ("load, decrement, repeat") instead: it works backwards, so start HL and DE at the last byte of each block.' },
      { type: 'tip', text: 'A count of 0 does not copy nothing. BC is reduced before it is tested, so `LDIR` with BC = 0 copies 65,536 bytes, and `LDDR` does the same. If a length can be 0, check it first.' },
    ],
    task: ['Create a six-byte array called source holding 1, 2, 3, 4, 5 and 6, and an empty six-byte block called target.', 'Copy the whole of source into target. Do not change source.'],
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
    id: 'search',
    title: 'Searching with CPIR',
    module: 'Arrays and strings',
    intro: '`CPIR` ("compare, increment, repeat") scans a block for a value in A without a loop.',
    content: [
      { type: 'text', text: '`CPIR` ("compare, increment, repeat") stops at the first byte equal to A, or when BC runs out.\nIf it found the value, Zero is set and HL is one past it. If not, Zero is clear.' },
      { type: 'text', text: 'To search a block:\n1. Put the value to find in A.\n2. Point HL at the block.\n3. Put its length in BC.\n4. Search with `CPIR`.\n5. Use `JR NZ` to handle "not found".' },
      { type: 'compare', high: 'if 30 in data:\n    show("Y")', z80: '        LD A,30\n        CPIR\n        JR NZ,missing\n        ; found it\nmissing:' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD A,2
        CALL 0x1601     ; open the main screen channel
        LD HL,data
        LD BC,5         ; look at up to 5 bytes
        LD A,30
        CPIR
        JR NZ,missing   ; Z clear: not found
        LD A,'Y'
        JR show
missing: LD A,'N'
show:   RST 0x10        ; prints Y
        HALT
data:   DB 10,20,30,40,50`,
        prints: 'Y',
      },
      { type: 'tip', text: '`CPI` ("compare, increment") is the single-step version: it compares once, moves HL on and counts BC down. A loop of `CPI` lets you do extra work between bytes.' },
      { type: 'tip', text: '`CPIR` with BC = 0 searches 65,536 bytes, not none. If the block can be empty, check the length before you search.' },
    ],
    task: ['Create a block of text called text holding the nine characters Hello*Z80.', 'If the byte 0x2A (the star character) appears anywhere in text, put 1 in register D. Otherwise D must be 0.'],
    starterCode: startWith('define text with DB after HALT'),
    hints: hints(
      ['Define text after HALT with DB "Hello*Z80". It is nine bytes long and has no zero on the end.', 'Put the value you are searching for in A, then use CPIR. After CPIR, the Zero flag is set only if the value was found.'],
      'Define text, clear D, search, and set D if found.',
      `        ORG 0x8000
        LD HL,text
        LD BC,9         ; nine bytes to look at
        LD A,0x2A       ; the value to find
        LD D,0
        CPIR
        JR NZ,done      ; not found
        LD D,1
done:   HALT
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
    id: 'max-min',
    title: 'Largest and smallest',
    module: 'Arrays and strings',
    intro: 'Keep the best value seen so far, and replace it when you find a better one.',
    content: [
      { type: 'text', text: 'Keep the best so far in C. Any byte can match or beat 255. For the largest, start at 0 and turn the test round.' },
      { type: 'text', text: 'It is often useful to know where the best one was too. This example keeps its address in DE.' },
      { type: 'text', text: 'To find the smallest byte:\n1. Start the best so far at 255 in C.\n2. Read an element with `LD A,(HL)`.\n3. Compare it with `CP C`.\n4. If it is smaller, keep it with `LD C,A`.\n5. Move on with `INC HL` and `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,data
        LD DE,data      ; where the best one is
        LD C,255        ; the best so far
        LD B,4
next:   LD A,(HL)
        CP C
        JR NC,keep      ; not smaller
        LD C,A          ; a new best
        LD D,H
        LD E,L          ; remember where it was
keep:   INC HL
        DJNZ next
        HALT            ; C = 4, DE = the address of the 4
data:   DB 23,4,91,17`,
      },
    ],
    task: ['HL holds the address of a list and B its length.', 'Leave the smallest value in C.'],
    starterCode: `        ORG 0x8000

        ; HL = first byte, B = count

        HALT
`,
    hints: hints(
      ['Use the loop from the example. You do not need to remember where the value was.', 'Start C at 255 and change it when you find a smaller byte.'],
      'The example without DE.',
      `        ORG 0x8000
        LD C,255        ; the best so far
next:   LD A,(HL)
        CP C
        JR NC,keep
        LD C,A
keep:   INC HL
        DJNZ next
        HALT`,
    ),
    tests: [
      {"name": "23, 4, 91, 17", "setup": {"registers": {"HL": 36864, "B": 4}, "memory": {"36864": [23, 4, 91, 17]}}, "expect": {"registers": {"C": 4}}},
      {"name": "9, 8, 7", "setup": {"registers": {"HL": 36864, "B": 3}, "memory": {"36864": [9, 8, 7]}}, "expect": {"registers": {"C": 7}}},
      {"name": "200", "setup": {"registers": {"HL": 36864, "B": 1}, "memory": {"36864": [200]}}, "expect": {"registers": {"C": 200}}},
    ],
  },
  {
    id: 'checksum',
    title: 'Checksums',
    module: 'Arrays and strings',
    intro: 'Boil a block down to a couple of bytes, so you can tell later whether it has changed.',
    content: [
      { type: 'text', text: 'A checksum is worked out from the data while it is known to be good, and kept. Later you work it out again: a different answer means something changed.' },
      { type: 'text', text: 'The simplest one adds up the bytes, letting the total wrap round. It cannot tell when two bytes swap places. A second total, the sum of the first totals, makes the order matter.' },
      { type: 'table', head: ["Bytes", "First total", "Second total"], rows: [["3 then 5", "3, 8", "3, 11"], ["5 then 3", "5, 8", "5, 13"]] },
      { type: 'text', text: 'To work out both totals:\n1. Set DE to 0.\n2. Read a byte with `LD A,(HL)`.\n3. Add it to the first total in D, using `ADD`.\n4. Add D to the second total in E.\n5. Move on with `INC HL` and `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,data
        LD B,5
        LD DE,0         ; both totals start at 0
next:   LD A,(HL)
        ADD A,D
        LD D,A          ; D = total of the bytes
        ADD A,E
        LD E,A          ; E = total of the totals
        INC HL
        DJNZ next
        HALT            ; D = 195, E = 242
data:   DB 23,4,91,17,60`,
      },
      { type: 'tip', text: 'No small checksum catches every change. It is a test for damage, not proof.' },
    ],
    task: ['HL holds the address of a block of bytes and B its length.', 'Work out the two totals: the total of the bytes in D, and the total of the totals in E.'],
    starterCode: `        ORG 0x8000

        ; HL = first byte, B = length

        HALT
`,
    hints: hints(
      ['The example does this for its own list. HL and B are already set for you.', 'Start DE at 0, then use the loop from the example.'],
      'The loop from the example.',
      `        ORG 0x8000
        LD DE,0         ; both totals start at 0
next:   LD A,(HL)
        ADD A,D
        LD D,A
        ADD A,E
        LD E,A
        INC HL
        DJNZ next
        HALT`,
    ),
    tests: [
      {"name": "five bytes", "setup": {"registers": {"HL": 36864, "B": 5}, "memory": {"36864": [23, 4, 91, 17, 60]}}, "expect": {"registers": {"D": 195, "E": 242}}},
      {"name": "one byte", "setup": {"registers": {"HL": 36864, "B": 1}, "memory": {"36864": [9]}}, "expect": {"registers": {"D": 9, "E": 9}}},
      {"name": "totals that wrap", "setup": {"registers": {"HL": 36864, "B": 3}, "memory": {"36864": [200, 200, 200]}}, "expect": {"registers": {"D": 88, "E": 176}}},
    ],
  },
  {
    id: 'sorting',
    title: 'Sorting: one pass of bubble sort',
    module: 'Arrays and strings',
    intro: 'Swap neighbours that are in the wrong order. One trip along a list carries one value to the far end.',
    content: [
      { type: 'text', text: 'Walk the list, comparing each element with the one after it, and swap a pair that is the wrong way round. This trip is called a pass. A list of N elements has N - 1 pairs to compare.' },
      { type: 'text', text: 'After one pass in ascending order, the largest value has reached the end. The rest may still be out of order.' },
      { type: 'text', text: 'For each pair in a pass:\n1. Read the left value with `LD A,(HL)`.\n2. Move to the right one with `INC HL`.\n3. Compare them with `CP (HL)`.\n4. Swap them if the left is larger.\n5. Repeat with `DJNZ`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,list
        LD B,3          ; 4 elements, 3 pairs
pair:   LD A,(HL)
        INC HL
        CP (HL)
        JR C,fine       ; left < right
        JR Z,fine       ; equal
        LD E,(HL)       ; swap them
        LD (HL),A
        DEC HL
        LD (HL),E
        INC HL
fine:   DJNZ pair
        HALT            ; list is now 3,7,1,9
list:   DB 9,3,7,1`,
      },
      { type: 'tip', text: 'To sort the whole list, make pass after pass until one of them swaps nothing. The challenge Sort It Out asks you to do that.' },
    ],
    task: ['Create a list called `marks` holding 40, 75, 12, 99 and 63.', 'Make one pass, so that the largest mark ends up last.'],
    starterCode: `        ORG 0x8000

        ; define marks with DB after HALT

        HALT
`,
    hints: hints(
      ['Use the pass from the example on your own list.', 'Five numbers make four pairs.'],
      'The example with four pairs.',
      `        ORG 0x8000
        LD HL,marks
        LD B,4          ; 5 marks, 4 pairs
pair:   LD A,(HL)
        INC HL
        CP (HL)
        JR C,fine
        JR Z,fine
        LD E,(HL)
        LD (HL),A
        DEC HL
        LD (HL),E
        INC HL
fine:   DJNZ pair
        HALT
marks:  DB 40,75,12,99,63`,
    ),
    tests: [
      {"name": "the five marks", "expect": {"memory": {"marks": [40, 12, 75, 63, 99]}}},
      {"name": "descending input", "setup": {"memory": {"marks": [5, 4, 3, 2, 1]}}, "expect": {"memory": {"marks": [4, 3, 2, 1, 5]}}},
    ],
  },
  {
    id: 'no-duplicates',
    title: 'Adding to a list',
    module: 'Arrays and strings',
    intro: 'Reserve room, keep the length in memory, and check for room before you write.',
    content: [
      { type: 'text', text: 'A list cannot grow by itself. Reserve space with `DS n` (n zero bytes) and keep the length in its own byte. Nothing stops you writing past the end.' },
      { type: 'text', text: 'To add a value to a list:\n1. Read the length with `LD A,(length)`.\n2. Stop if it is full, using `CP` and `JR NC`.\n3. Add the length to the list address with `ADD HL,DE`.\n4. Store the value with `LD (HL),n`.\n5. Add 1 to the length with `INC (HL)`.' },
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
      { type: 'text', text: 'To keep values unique, search first with `CPIR` and add only when it is not found. `CPIR` with BC = 0 searches 65,536 bytes, so skip the search when the list is empty.' },
    ],
    task: ['length holds how many bytes are in list, which has room for 6.', 'Add the value in A to the end of the list, unless the list is full. Define both labels, starting with length 0.'],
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
    id: 'compare-strings',
    title: 'Comparing strings',
    module: 'Arrays and strings',
    intro: 'Walk two strings side by side. Where you stop decides which question you are answering.',
    content: [
      { type: 'text', text: 'Two strings are compared one pair of characters at a time.' },
      { type: 'text', text: 'This example asks whether `text` starts with `word`. The answer is yes if `word` runs out before any difference is found. It does not matter that `text` carries on.' },
      { type: 'text', text: 'To compare two strings:\n1. Point DE at one and HL at the other.\n2. Read a character with `LD A,(DE)`.\n3. Stop at the end, using `OR A`.\n4. Compare with `CP (HL)`, and stop if they differ.\n5. Move on with `INC DE` and `INC HL`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD DE,word
        LD HL,text
        LD B,0          ; assume no
next:   LD A,(DE)
        OR A            ; end of word?
        JR Z,yes
        CP (HL)
        JR NZ,done      ; different
        INC DE
        INC HL
        JR next
yes:    LD B,1
done:   HALT
word:   DB "cat",0
text:   DB "catalogue",0`,
      },
    ],
    task: ['Create two zero-terminated strings of the same length: left holding apple and right holding ample.', 'Count in C the positions where their characters differ.'],
    starterCode: START,
    hints: hints(
      ['Do not stop at the first difference: count it and carry on. Stop only at the 0.', 'Test the character from left for 0, then CP (HL). JR Z skips the INC C when they match.'],
      'Walk to the end, counting the mismatches.',
      `        ORG 0x8000
        LD DE,left
        LD HL,right
        LD C,0
next:   LD A,(DE)
        OR A
        JR Z,done       ; end of both
        CP (HL)
        JR Z,same
        INC C
same:   INC DE
        INC HL
        JR next
done:   HALT
left:   DB "apple",0
right:  DB "ample",0`,
    ),
    tests: [
      { name: 'apple and ample', expect: { registers: { C: 1 } } },
      { name: 'identical', setup: { memory: { right: [97, 112, 112, 108, 101, 0] } }, expect: { registers: { C: 0 } } },
      { name: 'grape', setup: { memory: { right: [103, 114, 97, 112, 101, 0] } }, expect: { registers: { C: 4 } } },
    ],
  },
  {
    id: 'text-to-number',
    title: 'Turning text into numbers',
    module: 'Arrays and strings',
    intro: 'A digit character is not its value: the character 7 is the number 55.',
    content: [
      { type: 'text', text: 'Subtract `\'0\'` to turn a digit character into its value. The digits sit in order in the character set, so `\'7\' - \'0\'` is 7.' },
      { type: 'text', text: 'For a number of several digits, work left to right: multiply the total so far by 10, then add the next digit. There is no multiply instruction, so times 10 is built from additions: four times the value, plus the value, then doubled.' },
      { type: 'text', text: 'To convert two digits:\n1. Read the first with `LD A,(HL)`.\n2. Turn it into a value with `SUB \'0\'`.\n3. Multiply it by 10, using `ADD`.\n4. Read the second digit and `SUB \'0\'`.\n5. Add the two with `ADD A,B`.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,digits
        LD A,(HL)
        SUB '0'         ; the tens: 4
        LD B,A
        ADD A,A
        ADD A,A         ; x4
        ADD A,B         ; x5
        ADD A,A         ; x10 = 40
        LD B,A
        INC HL
        LD A,(HL)
        SUB '0'         ; the units: 2
        ADD A,B         ; A = 42
        HALT
digits: DB "42"`,
      },
      { type: 'tip', text: 'Text typed by a person may hold other characters. A real program checks each one before using it.' },
    ],
    task: ['Create a string called `number` holding the two digits `73`.', 'Leave its value, 73, in B.'],
    starterCode: `        ORG 0x8000

        ; define number with DB after HALT

        HALT
`,
    hints: hints(
      ['Follow the example, with your own two digits.', 'Turn the first digit into a number, multiply it by 10, then add the second.'],
      'The example, with the answer copied to B.',
      `        ORG 0x8000
        LD HL,number
        LD A,(HL)
        SUB '0'         ; the tens
        LD B,A
        ADD A,A
        ADD A,A
        ADD A,B
        ADD A,A         ; x10
        LD B,A
        INC HL
        LD A,(HL)
        SUB '0'         ; the units
        ADD A,B
        LD B,A
        HALT
number: DB "73"`,
    ),
    tests: [
      {"name": "73", "expect": {"registers": {"B": 73}}},
      {"name": "05", "setup": {"memory": {"number": [48, 53]}}, "expect": {"registers": {"B": 5}}},
      {"name": "99", "setup": {"memory": {"number": [57, 57]}}, "expect": {"registers": {"B": 99}}},
    ],
  },
  {
    id: 'block-steps',
    title: 'One byte at a time: LDI, LDD and CPDR',
    module: 'Arrays and strings',
    intro: 'The block instructions have single-step and backwards forms.',
    content: [
      { type: 'text', text: '`LDI` ("load, increment") copies one byte from (HL) to (DE), moves both up and counts BC down. `LDD` moves down. Afterwards P/V is set while BC is not 0, so you can do work between bytes.' },
      { type: 'text', text: 'To copy with `LDI`:\n1. Point HL at the source and DE at the destination.\n2. Put the count in BC.\n3. Copy one byte with `LDI`.\n4. Go back with `JP PE` while BC is not 0.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,source
        LD DE,target
        LD BC,6
next:   LDI             ; copy one byte
        JP PE,next      ; until BC is 0
        HALT
source: DB "ABCDEF"
target: DS 6`,
      },
      { type: 'text', text: '`CPD` ("compare, decrement") and `CPDR` ("compare, decrement, repeat") search backwards: start HL at the last byte. When `CPDR` finds a match, Z is set and HL is one below it.' },
      {
        type: 'code',
        code: `        ORG 0x8000
        LD HL,text+4    ; last character
        LD BC,5
        LD A,'l'
        CPDR            ; finds the LAST l
        INC HL          ; step back up onto it
        HALT
text:   DB "hello"`,
      },
    ],
    task: ['Create a five-byte block called `source` holding 1, 2, 3, 4 and 5, and a five-byte block called `target`.', 'Use `LDI` to copy `source` into `target`.'],
    starterCode: `        ORG 0x8000

        ; define source and target after HALT

        HALT
`,
    hints: hints(
      ['Use the first loop from the example.', 'Load BC with the number of bytes, which is 5.'],
      'The example with five bytes.',
      `        ORG 0x8000
        LD HL,source
        LD DE,target
        LD BC,5
next:   LDI
        JP PE,next
        HALT
source: DB 1,2,3,4,5
target: DS 5`,
    ),
    requires: {"words": ["ldi"]},
    tests: [
      {"name": "copied", "expect": {"memory": {"target": [1, 2, 3, 4, 5]}}},
      {"name": "other data", "setup": {"memory": {"source": [9, 8, 7, 6, 0]}}, "expect": {"memory": {"target": [9, 8, 7, 6, 0]}}},
    ],
  },
]
