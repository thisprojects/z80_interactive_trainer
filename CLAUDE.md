# Z80 Trainer

Interactive Z80 assembly trainer: React + Vite + Tailwind, CodeMirror 6 editor, 30% instruction pane and 70% editor. Three tabs in the top bar: **Learn** (lessons: a topic is explained in the left pane, then a coding task is set) and **Challenges** (harder tasks that combine what the lessons taught), each with a dropdown, and **Sandbox** (free-form: cheat sheet on the left, editor on the right, program output in a box beneath it; `SandboxPane.jsx`, `useSandbox` in `useActivity.js`). Code is assembled and run in the browser by a built-in assembler and emulator (no Spectrum ROM, no external Z80 libraries). `README.md` has the commands and layout; `docs/` has the details.

## Commands
`npm run dev`, `npm test`, `npm run lint`, `npm run e2e`, `npm run build`, `npm run check:assembler` (see the README). Run `npm test`, `npm run lint` and `npm run e2e` before finishing a change. CPU reference check: `python -I tools/compare_cpu.py` (in this workspace the Python venv is `../venv`, so use `../venv/bin/python -I tools/compare_cpu.py`; install nothing outside that venv). Real-emulator check (macOS): see "Testing in Fuse". CI is `.github/workflows/ci.yml` (lint/test/build, CPU reference, assembler reference, e2e).

## Testing in Fuse
`tools/fuse/run.py` assembles every lesson and challenge solution, and every worked example, with `pasmo`, runs it on a 48K Spectrum in Fuse, and compares what it left with the test's expected values. Run it after changing solutions, tests, examples or the ROM stand-ins: the unit tests use our own emulator, so they cannot show where it differs from the real machine.

```sh
python3 -I tools/fuse/run.py                  # every case (10 to 15 minutes: run it in the background)
python3 -I tools/fuse/run.py fizzbuzz im2     # only these lessons or challenges
python3 -I tools/fuse/run.py --self-test      # give wrong expected values; each must be caught
```

- Needs `/Applications/Fuse.app` (or set `FUSE`), `pasmo`, `node` and `swiftc`. Fuse windows open and close while it runs, and may take focus. Run one copy at a time.
- How it works: a loader (`harness.py`) sets up the case around the unchanged solution. A Fuse debugger breakpoint on the final `HALT` hands control back to it, it writes the registers and checked memory onto screen rows 21 to 23 as dots, and `screen.py` decodes a screenshot of the window.
- Fuse 1.5.6 sometimes crashes while opening its window. A case is tried four times; rerun one that still says `crashed` before treating it as a fault.
- Cases that hold or press keys need the terminal to be allowed under System Settings > Privacy & Security > Accessibility; otherwise they are reported as `SKIP`, not passed.
- Not checked: all but the last three notes of a `beeps` list, T-state limits (`tstates`), `requires`, and, for examples that print nothing, anything beyond running to the end.
- Output of more than 22 lines stops a real Spectrum at "scroll?", which the trainer does not do, so keep tests to one screen.
- Only stop Fuse processes you started yourself.

## Writing lessons
Readability comes first: a beginner reading a lesson once, top to bottom, must understand it. These rules are for writing and editing lessons; `docs/lessons.md` covers the structure, schema and tests. `src/data/style.test.js` enforces the lengths, punctuation, intros, step lists, hint formatting and code line width. The rest needs a careful read.

**Teaching**
- One idea per lesson. If the title needs "and" to join two unrelated things, split it.
- Every lesson breaks its method down step by step, as a numbered list with one step to a line. Name the instruction used in each step, and keep the wording plain.
- Order: what it is for, how it works, a worked example, then any traps (as tips).
- Explain every term, instruction, flag and ROM address before using it. If something is explained later, say so in words ("in the control flow lessons"), never by lesson number.
- Give the long form of every mnemonic and assembler directive at its first occurrence in the course, counting the intro: `LD` ("load"), `DJNZ` ("decrement and jump if not zero"). Jump conditions count too: `JR NZ` ("jump relative if not zero"), and the same for `Z`, `C` and `NC`. An example's code counts as an occurrence. After adding or moving a lesson, check that the long form is still at the first occurrence.
- Say why as well as what. A rule the learner cannot see a reason for gets forgotten.
- Where values change step by step (bits, flags, the stack, a loop), show one worked case with real numbers, in a table if there are several steps.
- Do not repeat an earlier lesson. Refer back to it in a few words.
- Where the trainer behaves differently from a real Spectrum, tell the learner.
- Limits never justify cutting a reason. If a lesson cannot fit them and still explain why, split it.

**Language**
- Plain British English, speaking to the learner as "you". No contractions.
- Short sentences (30 words at most) and short paragraphs (80 words at most). Aim for under 200 words of text and tips in a lesson, and at most two tips.
- Split a sentence in two rather than joining it with a semicolon.
- Never call anything easy, obvious or simple to do.
- Use one word for one thing throughout (Carry, Zero, P/V, "subroutine", "register pair").
- Three or more steps done in order are a numbered list, one step to a line (`\n` in the string).
- Every lesson has an `intro`: one or two sentences, at most 25 words.

**Formatting**
- Put instructions, labels, numbers in code form and addresses in `backticks` in intros, text, tips, captions, table cells and tasks. A register named on its own ("register A", "in HL") needs none. Hints are shown as plain text, so use no backticks there.
- Use straight quotes and apostrophes. Every table column has a heading.

**Code (examples, starter code and spoilers)**
- Upper-case mnemonics and registers, lower-case `snake_case` labels, `0x` for hex and `%` for binary.
- `ORG 0x8000`, data after the final `HALT`, scratch addresses from `0x9000`.
- Instructions start in column 9, labels in column 1. Comments say what a line achieves or what values result, not what the mnemonic means. Keep lines to 70 characters.
- Examples are complete programs, short enough to take in at once (aim for 20 lines or fewer). Use `fragment: true` only when a whole program would hide the point.

**Task, hints and tests**
- The task is as simple as the example: the same technique with one small change. The learner is a beginner, so add no extra steps and no new topics.
- Tasks must differ slightly from the examples: use different label and variable names, different values and different constants or amounts, not those of the worked example. The technique stays the same.
- The task must not be passed by copying the example. Change something the learner has to think about, and check that the example code fails the tests.
- **Explain the task properly.** The learner must be able to do it from the task points alone, without guessing or opening a hint. Each point says what to make or change, and gives every name and value it needs:
  - every constant: its name, its value and how to define it;
  - every label: its name, what it holds and in what order, and what each value means;
  - every field or variable changed: by name, not only by position ("the second field"), with the amount.
- Examples of task points that had to be rewritten:
  - Records. Before: "Make `player` holding 100, 5 and 20." / "Take 1 from the second field." / "Add 10 to the third field." This named no constants, did not say what the values meant and copied the example's `player`. After: "Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `EQU`." / "Make `hero` holding 3, 6 and 40: lives, keys and coins." / "Take 1 from the `KEYS` field and add 15 to the `COINS` field."
  - Reading fields with IX. Before: "Make `point` holding 3, 4 and 0." / "Set the third field to the sum of the first two." / "Then double the second field." After: "Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `EQU`." / "Make `point` holding 3, 4 and 0: x, y and total." / "Using `IX`, set the `TOTAL` field to x plus y. Then double the y field." The solution then uses the names, such as `(IX+XPOS)`, not bare numbers.
- At most three task points. State every input, output, limit and label name the tests rely on.
- One to three hints, each more concrete than the last, then the spoiler.
- Tests include the edge cases the lesson warns about (zero, one item, the limit of a comparison).
- Tests must reject likely wrong answers. Try the obvious mistake (a missed empty-list check, a hard-coded result) and confirm it fails.
- **Do not give away a challenge.** No example or spoiler may solve a challenge, or do so with a small change. Teach the idea on a different problem, and check the challenges that list the lesson in `uses`, and any on the same topic.

**After a change**
- Run every number you quote. Tests check `prints`, not values in comments, tables or text.
- After moving, splitting or renaming a lesson, check what pointed at it: phrases such as "the last lesson", challenge `uses` lists and the course list in `docs/lessons.md`.

## Where things are
- `src/z80/`: `assembler.js` (two-pass), `preprocessor.js` (macros and IF), `cpu.js`, `machine.js` (memory, screen, ports, output cap), `rom.js` (ROM routine stand-ins), `keyboard.js`, `textScreen.js`, `runner.js` (runs a challenge's tests), `z80Language.js` (highlighting).
- `src/data/`: `lessons.js` (the course; one file per module in `lessons/`), `lessonSchema.js`, `challenges.js`, `challengeSchema.js` (document and validate the schemas), `solutions.js` (reference solutions, imported by tests only so they stay out of the bundle; an e2e test enforces this for challenges; the spoiler hints in `lessons/` and `challenges.js` do ship, hidden until opened, and a lesson's reference solution is its spoiler code), `cheatsheet.js`.
- `src/components/`, `src/hooks/useActivity.js` (selection, code, completion ticks and tab, saved in localStorage), `src/App.jsx`: the UI. `e2e/`: Playwright tests. `tools/`: reference checks and samples. `docs/`: documentation.

## Rules for changes
- **Lessons:** teach one idea, then set a task that needs only what has been taught so far (a test checks the instructions). Guide: `docs/lessons.md`. Every worked example must run, and the last hint is a `spoiler: true` hint with the full solution. Follow "Writing lessons" below.
- **Challenges:** every challenge lists the lessons it builds on in `uses`. The instruction pane says what to do, never how; method help goes in `hints`. Full guide: `docs/challenges.md`. Every challenge needs a solution in `solutions.js`, several test cases, and progressive hints ending in a `spoiler: true` hint with the commented full solution.
- **Assembler/CPU:** keep output byte-identical to `pasmo` (`npm run check:assembler`) and flags identical to the Python `z80` package (`tools/compare_cpu.py`). Update `docs/assembler.md` when behaviour or the supported instruction set changes.
- **Other trainers:** this course is the source of truth for `../6502_trainer` and `../gameboy_trainer`. Carry a lesson or writing-rule change across to them, in code idiomatic to their processor, and say which changes do not apply.
- **Match the real machine (ZX Spectrum):** never invent mnemonics, `RST` vectors, ports, ROM routines or other machine behaviour. Only use what would work on a real Z80 / ZX Spectrum, and only teach code that is commonly and idiomatically used there. If the emulator stands in for the Spectrum ROM, it must trap a real ROM entry point and behave as the real routine does. For example, `RST 16` prints the character in A and character code 13 is a newline. `RST 8` (error handler) and `RST 24` (collect character) are not print routines. If you are unsure that something exists or behaves that way on a real Spectrum, say so and check rather than guess.
- **Docs:** don't hard-code test counts or dates in prose; point at the command that prints them.
- Don't import `solutions.js` from app code. Don't install packages outside the project or its venv without asking.
- **Git:** never run `git commit` or `git push` (or otherwise publish to the remote). Leave changes uncommitted in the working tree; the owner commits and pushes.
