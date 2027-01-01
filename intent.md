# Intent: a shorter, core-basics course

## Why

The trainer and the book (*An Introduction to Z80 Assembly Language*) are designed to be used together. The trainer is free and the book is paid for.

- **The trainer is for practising paradigms and idioms:** variables, conditionals, loops, subroutines and data structures. These are the patterns a learner uses in almost every program.
- **The book is for the wider picture:** single-purpose routines, machine features and specialist instructions.

The course had 87 lessons. This plan cut it to 44, and it has grown to 50 since, with lessons that meet the rules below.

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
6. **Constant expressions** (`expressions`)
   1. Check that every part is a number, an `EQU` name or a label.
   2. Write the sum where the number would go.
   3. Use `label+1` for the byte after a label.
7. **Register pairs** (`sixteen-bit`)
   1. Load a pair such as HL with a number up to 65535.
   2. Read its high and low halves.
8. **16-bit variables** (`words`)
   1. Define the variable with `DEFW`.
   2. Load it into a pair.
   3. Store the pair back.

### 2. Changing values

9. **Adding** (`adding`)
   1. Load A.
   2. Add with `ADD A`.
10. **Subtracting** (`subtracting`)
   1. Load A.
   2. Take away with `SUB`.
11. **Adding and taking away one** (`inc-dec`)
    1. Load a register.
    2. Use `INC` or `DEC`.
12. **Doubling and halving** (`doubling-halving`)
    1. Load a register.
    2. Double it with `SLA`, or halve it with `SRL`.
13. **Keeping bits with a mask** (`masks`)
   1. Put the byte in A.
   2. Write a mask with a 1 under each bit to keep.
   3. Keep those bits with `AND`.
14. **Setting and flipping bits** (`setting-flipping-bits`)
   1. Write a mask with a 1 under each bit to change.
   2. Turn bits on with `OR`, or flip them with `XOR`.
   3. Flip every bit with `CPL`.

### 3. Seeing results

15. **Printing a character** (`print-char`, absorbs `newlines`)
    1. Open the screen with `CALL 0x1601`.
    2. Put the character in A.
    3. Print it with `RST 0x10`.
    4. Print character 13 to start a new line.
16. **Printing a number** (`print-number`)
    1. Put the number in BC.
    2. Call the two ROM routines.
17. **Printing text** (`print-string`)
    1. Define the text.
    2. Put its address and length in registers.
    3. Call the ROM routine.

### 4. Conditional logic

18. **Labels and jumps** (`jumps`)
    1. Name a line with a label.
    2. Jump to it with `JR`.
19. **If** (`if-equal`, absorbs the key point of `flag-rules`)
    1. Compare with `CP`.
    2. Skip the block with `JR NZ`.
    3. Write the block, then the label after it.
20. **If / else and less than** (`if-else`)
    1. Compare with `CP`.
    2. Jump to the "else" part with `JR NC`.
    3. Write the "then" part and jump past "else".
21. **And, or** (`ranges`)
    1. For "and", leave as soon as one test fails.
    2. For "or", enter as soon as one test passes.
22. **Single bits as true or false** (`testing-bits`, absorbs `bit-twiddle`)
    1. Set a flag bit with `SET`, or clear it with `RES`.
    2. Test it with `BIT`.
    3. Act on the result with `JR Z` or `JR NZ`.

### 5. Loops

23. **Counted loop** (`loop-counter`)
    1. Set a counter.
    2. Do the work.
    3. Change the counter.
    4. Compare, and jump back.
24. **DJNZ** (`djnz`)
    1. Put the number of repeats in B.
    2. Do the work.
    3. Repeat with `DJNZ`.
25. **While loop** (`while-loops`)
    1. Test at the top.
    2. Leave if the test fails.
    3. Do the work and jump back.
26. **Running total** (`accumulate`)
    1. Set the total to 0.
    2. Add to it on each pass.
    3. Store the answer.
27. **Loops inside loops** (`nested-loops`)
    1. Set the outer counter.
    2. Set the inner counter at the start of each outer pass.
    3. Close the inner loop, then the outer one.

### 6. Subroutines

28. **CALL and RET** (`subroutine`)
    1. Name a block of code.
    2. End it with `RET`.
    3. Run it with `CALL`.
29. **Conditional calls and returns** (`conditional-call`)
   1. Set the flags.
   2. Choose the condition that means "do it".
   3. Write it after `CALL` or `RET`.
30. **Parameters and return values** (`parameters`)
    1. Decide which registers carry the inputs and the answer.
    2. Load the inputs and `CALL`.
    3. Use the answer.
31. **The stack** (`stack`)
    1. Save a pair with `PUSH`.
    2. Get it back with `POP`, last in first out.
32. **Keeping registers safe** (`preserving`)
    1. `PUSH` what the subroutine changes.
    2. Do the work.
    3. `POP` in reverse order and `RET`.

### 7. Data structures

33. **Pointers** (`pointers`)
    1. Put an address in HL.
    2. Read or write `(HL)`.
    3. Move on with `INC HL`.
34. **Arrays** (`arrays`)
    1. Define the elements with `DEFB`.
    2. Add the index to the start address.
    3. Read the element.
35. **Looping over an array** (`array-loop`, absorbs `lengths`)
    1. Point HL at the start.
    2. Put the length in B, counted with `$`.
    3. Use `(HL)`, then `INC HL`, then `DJNZ`.
36. **End markers** (`array-terminator`)
    1. End the array with 0.
    2. Read an element and stop if it is 0.
    3. Otherwise use it and move on.
37. **Strings** (`strings`)
    1. Define text with a 0 at the end.
    2. Walk it until the 0.
38. **Searching** (`search`, a plain loop, so that the method is seen before `CPIR`)
    1. Put the wanted value in A.
    2. Compare it with each element using `CP (HL)`.
    3. Stop when found, or at the end.
39. **Searching with CPIR** (`search-cpir`)
   1. Put the wanted value in A, the start in HL and the length in BC.
   2. Run `CPIR`.
   3. Test Zero to see whether it was found.
40. **Largest and smallest** (`max-min`)
   1. Start the best so far at 255 for the smallest, or 0 for the largest.
   2. Compare each element with it.
   3. Replace the best when the element beats it.
41. **Adding to a list** (`no-duplicates`, without the duplicate check)
    1. Read the count.
    2. Stop if the list is full.
    3. Write at start plus count.
    4. Add one to the count.
42. **Copying a block** (`block-copy`)
    1. Source in HL, destination in DE, length in BC.
    2. Copy with `LDIR`.
43. **Records** (`records`)
    1. Lay out the fields side by side.
    2. Name each offset with `EQU`.
    3. Read a field at start plus offset.
44. **Fields with IX** (`index-registers`)
    1. Point IX at the record.
    2. Read or write `(IX+offset)`.
45. **A list of records** (`ix-stepping`)
    1. Put the record size in DE.
    2. Use the field.
    3. Move on with `ADD IX,DE`.
46. **Lookup tables** (`lookup-tables`)
    1. Store the answers in a table.
    2. Use the input as the index.
    3. Read the answer.
47. **Jump tables** (`jump-tables`)
    1. Store addresses with `DEFW`.
    2. Double the choice to index the table.
    3. Load the address into HL.
    4. Jump with `JP (HL)`.
48. **Linked lists** (`linked-queue`, rewrite as walking only)
    1. Give each item a value and the address of the next.
    2. Use the value.
    3. Load the next address.
    4. Stop when it is 0.
49. **Adding to a linked list** (`list-insert`)
    1. Name the offset of the next address with `EQU`.
    2. Copy the earlier item's next address into the new item.
    3. Point the earlier item at the new one.
50. **Removing from a linked list** (`list-remove`)
    1. Find the item before the one to remove.
    2. Read the next address of the item to remove.
    3. Store it in the item before.

## Changes made while building it

- **Variables and words only load and store.** They come before adding, so their tasks no longer do sums. The register pairs task copies a pair instead of adding two.
- **`ADD HL,DE` is taught in the arrays lesson.**
- **Comparisons with high-level languages are gone,** so that each lesson has one example.
- **Accumulate is titled "Building a total".**
- **Some ideas were split or added later:** setting and flipping bits, constant expressions, conditional calls and returns, `CPIR`, and adding to and removing from a linked list.
- **A task must not be passed by copying the example.** Several tasks were changed for this.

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
| `add-unique` | keeping a list free of duplicates (removed before `CPIR` had a lesson) |

`countdown` and `fizzbuzz` stay. When the lessons are cut, their `uses` lists should name `print-char` in place of `newlines`.

## Done when

- The Learn tab shows the 50 lessons above, in this order.
- Every instruction a task or challenge needs is taught in a lesson that remains.
- No lesson, hint or challenge refers to a removed lesson.
- `docs/lessons.md`, `solutions.js` and the challenge `uses` lists match the new course.
- `npm test`, `npm run lint` and `npm run e2e` pass, and the Fuse check passes.
