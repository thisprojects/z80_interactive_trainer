# Assembler and emulator reference

The trainer assembles your code in the browser (`src/z80/assembler.js`) and runs it on a built-in Z80 core (`src/z80/cpu.js`). Output is real Z80 machine code; the test suite compares it byte-for-byte with `pasmo` (`npm run check:assembler`).

## Source format

```
        ORG 0x8000          ; comments start with a semicolon
start:  LD A,5              ; a label ends with ':' (the colon is optional in column 0)
        ADD A,B
        JR NZ,start
        HALT
msg:    DB "Hi",0
```

- Mnemonics, registers, labels and directives are not case-sensitive.
- One instruction per line. Indented lines need a colon on any label. An un-indented word that is not an instruction is read as a label, except that the name of an unsupported instruction on its own (`INI`, `RETN`...) is an error so it is never silently ignored.
- Labels cannot be named like a register or condition: `A B C D E H L AF BC DE HL SP IX IY NZ Z NC PO PE P M`.
- Nor can they be named like an instruction, a directive or another word `pasmo` keeps for itself, such as `add`, `end`, `high`, `mod`, `if`, `local`, `i` or `ixh`.
- A label can only be defined once. `EQU` constants share the same namespace.

## Numbers, characters and expressions

| Form | Examples |
| --- | --- |
| Decimal | `42` |
| Hexadecimal | `0x2A`, `$2A`, `2Ah` (a leading digit is required: `0FFh`) |
| Binary | `%101010`. `0b101010` is also accepted, but `pasmo` rejects it, so the course does not use it |
| Character | `'A'`, `"A"` (one character; escapes `\n \r \t \0 \\ \' \"`) |
| Current address | `$` |

Operators, lowest to highest precedence: `|`, `^`, `&`, `+` `-`, `*` `/` `<<` `>>`, then unary `- + ~` and parentheses. This follows `pasmo`: shifts bind as tightly as `*`, and `/` and `>>` treat their operands as unsigned 16-bit numbers, dropping any remainder. A `-` or `~` at the start of a sum must not be followed by `+` or `-` at the same level (`-1+2` is an error: write `(-1)+2` or `-(1+2)`), because `pasmo` applies the sign to the whole sum. As in `pasmo`, the sign straight after `IX` or `IY` in an offset belongs to the first term only: `(IX-2+1)` is offset -1. Shift counts must be 0-31 and dividing by zero is an error. There is no modulo operator (`%` introduces a binary number).

An operand that is wholly in parentheses is a memory address: `LD A,(0x9000)` reads memory, but `LD A,(1+2)*3` is the number 9.

## Directives

| Directive | Meaning |
| --- | --- |
| `ORG n` | Set the address of the following bytes (0-65535). The default is `0x8000`. |
| `label EQU expr` | Define a constant. Resolved immediately when possible. |
| `DB a,b,...` / `DEFB` | Bytes (-128..255) and text: `"strings"` (with escapes; one character in double quotes can start a sum, as in `"A"+128`) or `'strings'` of two or more characters (no escapes; `''` is a quote). |
| `DW a,b,...` / `DEFW` | 16-bit words (-32768..65535), stored little-endian. |
| `DS n[,fill]` / `DEFS` | `n` bytes (0-65536) of `fill` (default 0). |
| `label DEFL expr` | A value that later `DEFL` lines can change. |
| `END [label]` | Set the start address explicitly. |

Rules worth knowing:
- The program starts at its **first instruction**, not at data that comes before it. `END label` overrides this.
- Blocks that overlap in memory (for example two `ORG` ranges) are an error, as is running past address 65535.
- `DS` and `ORG` need their value straight away, so they can use an `EQU` only if it was defined earlier and does not depend on a later definition (the error message says so). `BIT` and `RST` accept constants defined later.
- Relative jumps (`JR`, `DJNZ`) must reach their target within -128..127 bytes.

## Supported instructions

| Group | Forms |
| --- | --- |
| Load | `LD r,r'` `LD r,n` `LD r,(HL)` `LD (HL),r` `LD (HL),n` `LD rr,nn` `LD SP,HL` `LD A,(BC)` `LD A,(DE)` `LD (BC),A` `LD (DE),A` `LD A,(nn)` `LD (nn),A` `LD HL,(nn)` `LD (nn),HL` `LD (nn),BC/DE/SP` `LD BC/DE/SP,(nn)` |
| Stack | `PUSH` / `POP` with `BC DE HL AF` |
| Exchange | `EX DE,HL` `EX AF,AF'` `EXX` `EX (SP),HL` `EX (SP),IX` `EX (SP),IY` |
| 8-bit arithmetic and logic | `ADD ADC SUB SBC AND XOR OR CP` with `r`, `n` or `(HL)`; `ADD`, `ADC` and `SBC` need `A,` (`ADD A,5`); `SUB`, `AND`, `XOR`, `OR` and `CP` take one operand (`SUB 5`) and reject `SUB A,5`, as pasmo does |
| 16-bit arithmetic | `ADD HL,rr` `ADC HL,rr` `SBC HL,rr` `INC rr` `DEC rr` (`rr` = `BC DE HL SP`) |
| Increment | `INC r` `DEC r` including `(HL)` |
| Accumulator | `RLCA RRCA RLA RRA CPL NEG SCF CCF DAA` |
| Rotate and shift | `RLC RRC RL RR SLA SRA SLL SRL` on `r` or `(HL)` |
| Bits | `BIT b,r` `SET b,r` `RES b,r` |
| Jumps | `JP nn` `JP cc,nn` `JP (HL)` `JR e` `JR cc,e` (cc = `NZ Z NC C`) `DJNZ e` |
| Calls | `CALL nn` `CALL cc,nn` `RET` `RET cc` `RST n` (n = 0, 8, ... 56) |
| Block and search | `LDI` `LDD` `LDIR` `LDDR` `CPI` `CPD` `CPIR` `CPDR` |
| Index registers | `IX` and `IY` with `(IX+d)` offsets (-128..127): `LD IX,nn` `LD IX,(nn)` `LD (nn),IX` `LD SP,IX` `INC IX` `DEC IX` `ADD IX,rr` (`rr` = `BC DE SP IX`) `PUSH IX` `POP IX` `JP (IX)`, and on `(IX+d)`: `LD r,(IX+d)` `LD (IX+d),r` `LD (IX+d),n` `INC` `DEC` the ALU group `ADD ADC SUB SBC AND XOR OR CP` the shifts `RLC RRC RL RR SLA SRA SLL SRL` and `BIT SET RES`. `IY` works the same way. |
| I/O | `IN A,(n)` `IN r,(C)` `OUT (n),A` `OUT (C),r` (see below) |
| Other | `NOP` `HALT` `RLD` `RRD` `LD I,A` `LD A,I` `LD R,A` `LD A,R` |
| Interrupts | `EI` `DI` `IM 0` `IM 1` `IM 2` `RETI` `RETN` (see Interrupts below) |

`r` is `A B C D E H L` (or `(HL)` where noted); `cc` for `JP`, `CALL` and `RET` is `NZ Z NC C PO PE P M`.

## Macros and conditional assembly

As in `pasmo`:

- `name MACRO p1,p2` … `ENDM` defines a macro; write `name a,b` to copy its lines in. Define it before using it. A parameter cannot be named after a register or an assembler word, and a label inside a macro is defined again on each use (there is no `LOCAL`). Macros cannot be defined inside macros.
- `IF expr` … `ELSE` … `ENDIF` assembles one part or the other. The expression may use only symbols defined above it.
- `HIGH x` and `LOW x` give the two bytes of a value. Where an operator follows, add brackets.
- There is no `INCLUDE`: there are no files here.

## Not supported (clear errors)

The block I/O instructions (`INI`, `INIR`, `OTIR` and friends) and the undocumented halves of the index registers (`IXH`, `IXL`, `IYH`, `IYL`).

## Running a program

- The machine has 64 KB of RAM. The stack pointer starts at `0xF000`. All registers start at 0 unless a challenge sets them.
- A program ends at `HALT` (with interrupts off, which is how every program starts), or at a `RET` with nothing of its own on the stack, which on a Spectrum returns to BASIC. The word at `0xF000` holds that return address. After 200,000 instructions it is stopped with "Program did not finish".
- Screen output uses real ZX Spectrum ROM routines, the same ones the reference book uses. The emulator stands in for them (there is no ROM), so code at the addresses below is never run. Running anywhere else in the ROM (below `0x4000`, apart from the interrupt handler) stops the program with an error:
  - `CALL 0x1601` (CHAN-OPEN) opens the channel numbered in A. Channel 2 (the main screen) and channel 1 (the keyboard, for WAIT-KEY) are supported; printing to channel 1 is not. Every program that prints starts with `LD A,2` / `CALL 0x1601`. As on the real machine, only B, IX, IY and the shadow set come through it: A, the flags, C, DE and HL are left with what the 48K ROM leaves. Call it before loading your own values. A task that prints and takes a register as input must use B (or IX). Text printed without it is still shown here, but a task that checks output fails, and the Sandbox says why: on a Spectrum it need not reach the main screen.
  - `RST 0x10` (PRINT-A-1) prints the character in A. Code 13 is a newline. Characters 32 to 126 print as themselves and other codes print `?`, because colour and cursor control codes are not emulated. As on the real machine it keeps BC, DE, HL and HL', but changes A, the flags, BC', DE' and AF'.
  - `CALL 0x2D2B` (STACK-BC) hands the number in BC to the ROM, then `CALL 0x2DE3` (PRINT-FP) prints it as decimal digits, 0 to 65535. The real routines destroy A, BC, DE, HL, the flags and BC', DE', AF'. The emulator leaves in them what the 48K ROM leaves, so a program that relies on an old value fails here too.
  - `CALL 0x0DAF` (CL-ALL) clears the screen. `CALL 0x0DD9` (CL-SET) sets the print position, with B = 24 - row and C = 33 - column. `CALL 0x203C` (PR-STRING) prints BC characters from DE.
  - `CALL 0x15D4` (WAIT-KEY) returns in A the next key pressed. It needs channel 1 open and interrupts on. Only unshifted keys and capitals are translated.
  - `CALL 0x03B5` (BEEPER) takes the pitch in HL and the length in DE. No sound is played; the call is recorded. It overwrites IX, sets the border back to the colour in BORDCR (`0x5C48`) and returns with interrupts on.
  - These leave in the registers what the 48K ROM leaves.
  - Output appears on a 32x22 text screen, the size of the Spectrum's main screen (older lines scroll off; there is no `scroll?` pause), and is capped at 20,000 characters.
- Port 0xFE is the only port. `OUT` sets the border (bits 0 to 2) and the speaker line (bit 4). `IN` reads the keyboard half-rows picked by the high byte of the port (a 0 bit is a pressed key). Any other port stops the program with an error. The held keys come from the test (`setup.keys`) or from the box in the Sandbox.
- Screen memory is real: pixels from `0x4000`, colours from `0x5800` (starting at black on white). The picture is drawn when a program changes it or the border. Text printed by the ROM routines is shown separately as text and is not drawn into screen memory, so a program cannot read it back from there. Flashing is not animated.
- Flags S, Z, H, P/V, N and C follow a real Z80 (checked against the Python `z80` package). The undocumented bits 3 and 5 are not modelled.

## Interrupts

- Interrupts are **off** when a program starts. `EI` turns them on after the instruction that follows it; `DI` turns them off. With them on, a frame interrupt arrives every 69,888 T-states (`FRAME_TSTATES` in `machine.js`), as on a 48K Spectrum. One that arrives while interrupts are off is missed. Instruction timing is standard; memory contention is not modelled.
- In modes 0 and 1 the interrupt runs the Spectrum ROM's handler at `0x0038`, which the emulator stands in for: it counts FRAMES (`0x5C78`) and returns with `EI` / `RET`. That address is ROM, so it cannot be replaced.
- In mode 2 (`IM 2`) the handler's address is read from `I * 256 + 255` (a real program fills a 257-byte table, because the low byte is not guaranteed), so you can have your own handler, ending in `EI` / `RETI`.
- `HALT` with interrupts off ends the run (a sleeping `HALT` counts as 1,000 instructions towards the limit). `HALT` with interrupts on sleeps until the next frame, so a program that has used `EI` ends with `DI` then `HALT`.
- A test can check `frames: n` (frames passed), `tstates: {min, max}`, `border`, `beeps` (a list of `[HL, DE]`), `speakerChanges` and `screen` (the rows of text).
- Tests start with junk in A, the flags, BC, DE, HL, IX and in memory from 0x8000 that the program does not fill, because a real program cannot count on any of it being 0. Examples and the Sandbox start from 0.
- A test that checks `SP` sees it as it was before a final `RET`, so ending with `RET` or `HALT` is judged alike.

## Cheat sheet

The in-app **Cheat sheet** page (`src/data/cheatsheet.js`) lists the supported instructions and common patterns. When the supported instruction set changes, update it too; `npm test` assembles and runs every example on it.
