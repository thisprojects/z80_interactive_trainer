# Intent: a shorter, core-basics course

## Why

The trainer and the book (*An Introduction to Z80 Assembly Language*) are designed to be used together. The trainer is free and the book is paid for.

- **The trainer is for practising paradigms and idioms:** variables, conditionals, loops, subroutines and data structures. These are the patterns a learner uses in almost every program.
- **The book is for the wider picture:** single-purpose routines, machine features and specialist instructions.

The course has 87 lessons. This plan cuts it to 44.

## What earns a lesson

A lesson stays only if the answer to all three is yes:

1. Is it a pattern the learner will reuse in many different programs?
2. Is it needed to understand variables, conditionals, loops, subroutines or data structures (or to see a program's results)?
3. Can it be taught as one small idea, with a task as small as its example?

Code that would normally be written once as a single-use routine (printing hex, `DAA` arithmetic, checksums, division) does not earn a lesson.

## How each lesson works

- One idea.
- A short reason: what it is for.
- The method as numbered steps, one instruction or action to a step.
- One small, complete worked example.
- A task that is the example with one small change. No new topics and no extra steps.

The writing rules in `CLAUDE.md` still apply.

## The course, step by step

Ids in `backticks` are existing lessons. "Rewrite" and "absorbs" mark where the content changes. The steps under each lesson are what that lesson teaches, in order.

### 1. Values and variables

1. **Registers and LD** (`registers-and-ld`, absorbs `bits-and-bytes`)
   1. Pick a register.
   2. Put a number from 0 to 255 in it with `LD`.
2. **Copying between registers** (`copying-registers`)
   1. Load the first register.
   2. Copy it to the second with `LD`.
3. **Ways to write a number** (`number-forms`)
   1. Write the value in decimal, hex, binary or as a character.
   2. See that the register holds the same value each time.
4. **Variables in memory** (`memory`, rewrite around named variables)
   1. Name a byte with a label and `DEFB`.
   2. Read it with `LD A,(label)`.
   3. Change it.
   4. Store it with `LD (label),A`.
5. **Named constants** (`constants`)
   1. Name a value with `EQU`.
   2. Use the name instead of the number.
6. **Register pairs** (`sixteen-bit`)
   1. Load a pair such as HL with a number up to 65535.
   2. Read its high and low halves.
7. **16-bit variables** (`words`)
   1. Define the variable with `DEFW`.
   2. Load it into a pair.
   3. Store the pair back.

### 2. Changing values

8. **Adding** (`adding`)
   1. Load A.
   2. Add with `ADD A`.
9. **Subtracting** (`subtracting`)
   1. Load A.
   2. Take away with `SUB`.
10. **Adding and taking away one** (`inc-dec`)
    1. Load a register.
    2. Use `INC` or `DEC`.
11. **Doubling and halving** (`doubling-halving`)
    1. Load a register.
    2. Double it with `SLA`, or halve it with `SRL`.
12. **Masks** (`masks`)
    1. Keep bits with `AND`.
    2. Turn bits on with `OR`.
    3. Flip bits with `XOR`.

### 3. Seeing results

13. **Printing a character** (`print-char`, absorbs `newlines`)
    1. Open the screen with `CALL 0x1601`.
    2. Put the character in A.
    3. Print it with `RST 0x10`.
    4. Print character 13 to start a new line.
14. **Printing a number** (`print-number`)
    1. Put the number in BC.
    2. Call the two ROM routines.
15. **Printing text** (`print-string`)
    1. Define the text.
    2. Put its address and length in registers.
    3. Call the ROM routine.

### 4. Conditional logic

16. **Labels and jumps** (`jumps`)
    1. Name a line with a label.
    2. Jump to it with `JR`.
17. **If** (`if-equal`, absorbs the key point of `flag-rules`)
    1. Compare with `CP`.
    2. Skip the block with `JR NZ`.
    3. Write the block, then the label after it.
18. **If / else and less than** (`if-else`)
    1. Compare with `CP`.
    2. Jump to the "else" part with `JR NC`.
    3. Write the "then" part and jump past "else".
19. **And, or** (`ranges`)
    1. For "and", leave as soon as one test fails.
    2. For "or", enter as soon as one test passes.
20. **Single bits as true or false** (`testing-bits`, absorbs `bit-twiddle`)
    1. Set a flag bit with `SET`, or clear it with `RES`.
    2. Test it with `BIT`.
    3. Act on the result with `JR Z` or `JR NZ`.

### 5. Loops

21. **Counted loop** (`loop-counter`)
    1. Set a counter.
    2. Do the work.
    3. Change the counter.
    4. Compare, and jump back.
22. **DJNZ** (`djnz`)
    1. Put the number of repeats in B.
    2. Do the work.
    3. Repeat with `DJNZ`.
23. **While loop** (`while-loops`)
    1. Test at the top.
    2. Leave if the test fails.
    3. Do the work and jump back.
24. **Running total** (`accumulate`)
    1. Set the total to 0.
    2. Add to it on each pass.
    3. Store the answer.
25. **Loops inside loops** (`nested-loops`)
    1. Set the outer counter.
    2. Set the inner counter at the start of each outer pass.
    3. Close the inner loop, then the outer one.

### 6. Subroutines

26. **CALL and RET** (`subroutine`)
    1. Name a block of code.
    2. End it with `RET`.
    3. Run it with `CALL`.
27. **Parameters and return values** (`parameters`)
    1. Decide which registers carry the inputs and the answer.
    2. Load the inputs and `CALL`.
    3. Use the answer.
28. **The stack** (`stack`)
    1. Save a pair with `PUSH`.
    2. Get it back with `POP`, last in first out.
29. **Keeping registers safe** (`preserving`)
    1. `PUSH` what the subroutine changes.
    2. Do the work.
    3. `POP` in reverse order and `RET`.

### 7. Data structures

30. **Pointers** (`pointers`)
    1. Put an address in HL.
    2. Read or write `(HL)`.
    3. Move on with `INC HL`.
31. **Arrays** (`arrays`)
    1. Define the elements with `DEFB`.
    2. Add the index to the start address.
    3. Read the element.
32. **Looping over an array** (`array-loop`, absorbs `lengths`)
    1. Point HL at the start.
    2. Put the length in B, counted with `$`.
    3. Use `(HL)`, then `INC HL`, then `DJNZ`.
33. **End markers** (`array-terminator`)
    1. End the array with 0.
    2. Read an element and stop if it is 0.
    3. Otherwise use it and move on.
34. **Strings** (`strings`)
    1. Define text with a 0 at the end.
    2. Walk it until the 0.
35. **Searching** (`search`, rewrite as a plain loop, not `CPIR`)
    1. Put the wanted value in A.
    2. Compare it with each element using `CP (HL)`.
    3. Stop when found, or at the end.
36. **Largest value** (`max-min`)
    1. Take the first element as the best so far.
    2. Compare each of the others.
    3. Replace the best when one is larger.
37. **Adding to a list** (`no-duplicates`, rewrite without the duplicate check)
    1. Read the count.
    2. Stop if the list is full.
    3. Write at start plus count.
    4. Add one to the count.
38. **Copying a block** (`block-copy`)
    1. Source in HL, destination in DE, length in BC.
    2. Copy with `LDIR`.
39. **Records** (`records`)
    1. Lay out the fields side by side.
    2. Name each offset with `EQU`.
    3. Read a field at start plus offset.
40. **Fields with IX** (`index-registers`)
    1. Point IX at the record.
    2. Read or write `(IX+offset)`.
41. **A list of records** (`ix-stepping`)
    1. Put the record size in DE.
    2. Use the field.
    3. Move on with `ADD IX,DE`.
42. **Lookup tables** (`lookup-tables`)
    1. Store the answers in a table.
    2. Use the input as the index.
    3. Read the answer.
43. **Jump tables** (`jump-tables`)
    1. Store addresses with `DEFW`.
    2. Double the choice to index the table.
    3. Load the address into HL.
    4. Jump with `JP (HL)`.
44. **Linked lists** (`linked-queue`, rewrite as walking only)
    1. Give each item a value and the address of the next.
    2. Use the value.
    3. Load the next address.
    4. Stop when it is 0.

## Changes made while building it

- **Variables and words only load and store.** They come before adding, so their tasks no longer do sums. The register pairs task copies a pair instead of adding two.
- **`ADD HL,DE` is taught in the arrays lesson.**
- **Comparisons with high-level languages are gone,** so that each lesson has one example.
- **Accumulate is titled "Building a total".**

## What is cut

| Topic | Lessons removed |
| --- | --- |
| Carry arithmetic and wider numbers | `carry`, `adc-sbc-hl`, `sum-32` |
| Rotates | `rotate-bits`, `rotate-register`, `rotate-a-carry`, `rotate-carry` |
| Single-use routines | `shift-multiply`, `bit-loop`, `binary-division`, `hex-digit`, `checksum`, `sorting`, `compare-strings`, `text-to-number` |
| Decimal arithmetic | `bcd`, `bcd-bytes`, `digit-rotates` |
| Specialist instructions and techniques | `parity`, `block-steps`, `exchange`, `shadow-registers`, `inline-data`, `document-routines`, `stack-pointer`, `stack-params`, `queue-join` |
| How the machine works | `fetch`, `memory-map` |
| Time and interrupts | `t-states`, `frame-delays`, `im2` |
| Signed numbers | `wraparound`, `signed-halving`, `sign-flag`, `overflow`, `signed-overflow`, `sign-extend` |

## Challenges

A challenge may only need instructions and techniques that the new course teaches. These have been removed from `challenges.js` and `solutions.js`:

| Challenge | Needs something that is not taught |
| --- | --- |
| `absolute-value` | signed numbers, `NEG` |
| `bcd-total`, `bcd-add` | decimal arithmetic, `DAA` |
| `bit-reverse` | rotates |
| `divide-16` | division, rotates |
| `even-parity` | parity |
| `popcount` | looping over the bits of a byte |
| `xor-checksum` | checksums |
| `bubble-sort` | sorting |
| `string-compare` | comparing strings |
| `insert-gap` | copying backwards with `LDDR` |
| `add-unique` | keeping a list free of duplicates, `CPIR` |

`countdown` and `fizzbuzz` stay. When the lessons are cut, their `uses` lists should name `print-char` in place of `newlines`.

## Done when

- The Learn tab shows the 44 lessons above, in this order.
- Every instruction a task or challenge needs is taught in a lesson that remains.
- No lesson, hint or challenge refers to a removed lesson.
- `docs/lessons.md`, `solutions.js` and the challenge `uses` lists match the new course.
- `npm test`, `npm run lint` and `npm run e2e` pass, and the Fuse check passes.
