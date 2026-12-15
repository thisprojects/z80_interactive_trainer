# Writing lessons

The trainer has two groups of tasks. **Lessons** (the Learn tab) form a course: each explains one idea in the left pane, then sets a small coding task in the editor. **Challenges** (see [`challenges.md`](challenges.md)) are harder and combine ideas from the course. Lessons live in `src/data/lessons/`, one file per module, gathered in order by `src/data/lessons.js`. The schema is documented, and enforced, in `src/data/lessonSchema.js`.

## The course

The modules run in this order, and a lesson may use anything taught before it:

1. Values and registers: `LD`, copying, bits and bytes, number forms.
2. Arithmetic and bits: add, subtract, bytes and negative numbers (wraparound, `NEG`), increment, shifts (`SLA`/`SRL`, `SRA` for signed numbers), masks, `SET`/`RES`, 16-bit values, carry, one lesson for each pair of rotates (`RLCA`/`RRCA`, `RLC`/`RRC`, `RLA`/`RRA`, `RL`/`RR`), `SBC HL`.
3. Printing to the screen: opening the screen (`CALL 0x1601`), `RST 0x10` for characters and newlines, and the ROM number printer (`CALL 0x2D2B`, `CALL 0x2DE3`).
4. Memory and data types: addresses, pointers, arrays, words, 32-bit sums with `ADD`/`ADC HL`, `EQU`, instructions as bytes, the Spectrum memory map, lengths with `$`.
5. Control flow: jumps, flags and `CP`, if/else, `BIT`, combined conditions, signed overflow, signed comparison, sign extension, parity.
6. Loops: counters, `DJNZ`, while loops, accumulating, nesting, which instructions set flags (16-bit counts), shift-and-add multiplying, counting bits, binary division, hex digits, decimal arithmetic (`DAA`), multi-byte BCD, `RLD`/`RRD`.
7. Arrays and strings: looping over arrays, strings, `LDIR`, `CPIR`, maximum and minimum, checksums, sorting, removing duplicates, comparing strings, text to number, `LDI`/`CPI`.
8. Subroutines: `CALL`/`RET`, parameters, the stack, preserving registers, `EX DE,HL`, `EXX`, data after a `CALL` with `EX (SP),HL`, documenting routines, the stack pointer.
9. Data structures: records, `IX`, stepping `IX` through a list of records, parameters on the stack, lookup tables, jump tables (`JP (HL)`), linked lists and queues (walking, removing, joining).
10. Errors, debugging and planning: guarding loops, the carry flag as an error signal, bug hunting, error codes, passing errors up, fatal stops, memory and register dumps, assertions, planning.
11. Waiting for the frame: `EI`, `HALT` as a one-frame wait, `DI` then `HALT` to finish.
12. Screen, keyboard and sound: pixels, colour, ROM screen routines, keyboard ports and scanning, WAIT-KEY, border colour, beeper, bit-banging.
13. Time and interrupts: T-states, the FRAMES counter, your own handler in interrupt mode 2.
14. Assembler and tools: `HIGH`/`LOW`, macros, `IF`/`DEFL`, the real toolchain.
15. Projects: two programs that combine the course.

Custom handlers need interrupt mode 2: in mode 1, and for the `RST` vectors, a real Spectrum has ROM at those addresses.

## A lesson's shape

- `content` is a list of blocks shown in order: `text` (with `` `inline code` ``), `code` (a worked example), `compare` (a high-level language beside the Z80 version: "in Python you would write this, in Z80 you write that"), `tip` and `table`.
- `task` and `starterCode` set the exercise. The task should use the idea just taught but be *slightly different* from the worked example, so it cannot be answered by copying. Say what to do; the lesson text and hints are where the how belongs.
- A lesson about a feature that a result cannot show (a macro, `IF`, `$`) names it in `requires.words`, so the task cannot be passed without it.
- `tests` are checked exactly as for challenges. Use several cases including edge cases, and set up the registers or memory the task describes. Tests start with junk in every register and in free memory from 0x8000, as a real machine might: if a task says a register starts at 0, put it in `setup`, and set up any byte you expect to be unchanged. In a task that prints, a register input must be B: `CALL 0x1601` overwrites the other main registers.
- **Data-type lessons make the learner create the data.** When a lesson teaches a variable, array, word, record and so on, the task says what to define ("create an array called `scores` holding 10, 20, 30, 40") and the tests look at it by label. A memory key in `setup` or `expect` can be an address (`0x9000`) or the name of a label the learner's program defines (`scores`). In `setup` a label key overwrites the learner's data before the run, so one task can be tested with several data sets; in `expect` it checks the bytes at that label. A missing label fails the test with "no such label". Pick label names that are not register names.
- `hints` go from a pointer, to a more concrete pointer, to a final hint that is a **spoiler** (`spoiler: true`, with `body` and the full commented `code`). Every lesson has one so nobody is stuck.

## What the tests enforce

- Every `code` block is a complete program that runs to `HALT` (and prints what its `prints` says), unless it has `fragment: true`, in which case it must at least assemble. `compare` blocks must assemble.
- The lesson's reference solution is its spoiler code, so the spoiler is proven to pass the tests, and the starter code is proven to fail them.
- Every instruction form the solution needs has been shown in the lesson's own text or examples or an earlier lesson's. A form is the instruction plus the operands that change what it is: `ADD IX,DE` is a different form from `ADD A,B`, and `LD A,(IX+d)` from `LD A,(HL)`. If it fails, teach the instruction first (a sentence or a worked example is enough).
- Ids are unique across lessons and challenges; modules stay together in order.
- The measurable writing rules in `CLAUDE.md` (lengths, punctuation, intros, hint formatting, code line width) pass, checked by `src/data/style.test.js`.

`npm run e2e` types every solution into the real editor.

## Adding one

1. Add the lesson object to the right module file in `src/data/lessons/` (or start a new module file and add it to `src/data/lessons.js`). Use the helpers in `lessons/helpers.js` for starter code and hints.
2. Run `npm test`, `npm run lint` and `npm run e2e`.
3. If a challenge should now build on it, add its id to that challenge's `uses`.

The spoiler code ships in the app (it is hidden until the learner opens it); `solutions.js` is still tests-only and takes its lesson entries from the spoilers.
