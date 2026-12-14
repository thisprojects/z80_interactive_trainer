"""Builds the tape for one test case.

The solution is assembled by pasmo, unchanged. A small loader around it sets up the case, jumps to the
solution and, when it ends, writes the registers and the checked memory onto screen rows 21 to 23 as
dots. A Fuse debugger breakpoint on the final HALT is what hands control back to the loader.
"""
import subprocess

from screen import DUMP_ADDRESS, DUMP_BYTES, DUMP_HEADER, KEY_WAIT_MARK, MAGIC

LOADER, RECORD, BUFFER = 0xF200, 0xF700, 0xF800
KEY_ROWS = [['CAPS', 'Z', 'X', 'C', 'V'], ['A', 'S', 'D', 'F', 'G'], ['Q', 'W', 'E', 'R', 'T'], ['1', '2', '3', '4', '5'],
            ['0', '9', '8', '7', '6'], ['P', 'O', 'I', 'U', 'Y'], ['ENTER', 'L', 'K', 'J', 'H'], ['SPACE', 'SYM', 'M', 'N', 'B']]
# the junk the trainer leaves in registers and free memory when it tests a task
LEFTOVER = 0xA9
LEFTOVER_REGISTERS = {'A': LEFTOVER, 'F': 0xFF, 'BC': 0xB5C3, 'DE': 0xD7E9, 'HL': 0x6A5B, 'IX': 0x7C4D}
PAIRS = {'B': 'BC', 'C': 'BC', 'D': 'DE', 'E': 'DE', 'H': 'HL', 'L': 'HL'}


def pasmo(source, output, mode):
    done = subprocess.run(['pasmo', mode, source, output, output + '.sym'], capture_output=True, text=True)
    if done.returncode:
        raise RuntimeError('pasmo: ' + (done.stderr or done.stdout).strip())


def db(label, data):
    lines = ''.join('        DB ' + ','.join(map(str, data[i:i + 16])) + '\n' for i in range(0, len(data), 16))
    return f'{label}:\n{lines}'


def starting_registers(case):
    leftovers = case['kind'] != 'example'
    regs = dict(LEFTOVER_REGISTERS) if leftovers else dict.fromkeys(LEFTOVER_REGISTERS, 0)
    for name, value in case['regs'].items():
        name = name.upper()
        if name in regs:
            regs[name] = value
        elif name in PAIRS:
            pair = PAIRS[name]
            if name == pair[0]:
                regs[pair] = (regs[pair] & 0x00FF) | (value << 8)
            else:
                regs[pair] = (regs[pair] & 0xFF00) | value
        else:
            raise RuntimeError(f'the loader cannot set register {name}')
    return regs


def copy(source, target, length):
    return [f'        LD HL,{source}', f'        LD DE,{target}', f'        LD BC,{length}', '        LDIR']


def fill(address, length, value):
    return [f'        LD HL,{address}', f'        LD (HL),{value}', f'        LD DE,{address + 1}',
            f'        LD BC,{length - 1}', '        LDIR']


def wait_for_keys(held):
    """Loop until exactly these keys are down, so the solution starts with them held."""
    return ['h_keys: LD HL,want', '        LD BC,0xFEFE', 'h_row:  IN A,(C)', '        CPL', '        AND 0x1F',
            '        CP (HL)', '        JR NZ,h_keys', '        INC HL', '        RLC B', '        JR C,h_row'], \
        db('want', [sum(1 << bit for bit, key in enumerate(row) if key in held) for row in KEY_ROWS])


def loader(case, image):
    """The loader's source. `image` is the solution as pasmo assembled it."""
    low = min(address for address, length in case['segments'] if length)
    blocks = [(address, list(image[address - low:address - low + length])) for address, length in case['segments'] if length]
    regs = starting_registers(case)
    held = [k.upper() for k in case['keys'] if isinstance(k, str)]

    code = [f'        ORG {LOADER}', 'h_start: DI', '        LD SP,0xFE00']
    code += fill(0x8000, 0x7000, LEFTOVER if case['kind'] != 'example' else 0)
    data = ''
    for i, (address, block) in enumerate(blocks + case['mem']):
        code += copy(f'img{i}', address, len(block))
        data += db(f'img{i}', block)
    code += ['        CALL 0x0DAF', '        LD A,7', '        OUT (0xFE),A'] + fill(RECORD, 32, 0)
    if case['keys']:
        code += [f'        LD A,{KEY_WAIT_MARK[0]}', f'        LD ({DUMP_ADDRESS}),A',
                 f'        LD A,{KEY_WAIT_MARK[1]}', f'        LD ({DUMP_ADDRESS + 1}),A']
    if held:
        wait, wanted = wait_for_keys(held)
        code += wait
        data += wanted
    # start at the top of a frame with FRAMES at 0 and interrupts off, then load the registers
    code += ['        LD HL,h_ret', '        LD (0xF000),HL', '        EI', '        HALT', '        DI',
             '        LD HL,0', '        LD (0x5C78),HL', '        LD SP,0xF000', f"        LD IX,{regs['IX']}",
             f"        LD HL,{(regs['A'] << 8) | regs['F']}", '        PUSH HL', '        POP AF',
             f"        LD BC,{regs['BC']}", f"        LD DE,{regs['DE']}", f"        LD HL,{regs['HL']}",
             f"        JP {case['entry']}"]
    # a final RET arrives at h_ret; a final HALT is redirected to h_done by the debugger
    code += ['h_ret:  PUSH HL', f'        LD HL,{RECORD + 16}', '        LD (HL),1', '        POP HL',
             'h_done: LD (h_sp),SP', '        LD SP,0xFE00', '        DI',
             '        PUSH IY', '        PUSH IX', '        PUSH HL', '        PUSH DE', '        PUSH BC', '        PUSH AF',
             '        LD IY,0x5C3A', '        LD HL,0', '        ADD HL,SP']
    # the dump: magic, AF BC DE HL IX IY, SP, FRAMES, what the debugger recorded, then the checked memory
    code += [f'        LD DE,{BUFFER + 2}', '        LD BC,12', '        LDIR',
             '        LD HL,(h_sp)', f'        LD ({BUFFER + 14}),HL',
             '        LD HL,(0x5C78)', f'        LD ({BUFFER + 16}),HL']
    code += copy(RECORD, BUFFER + 18, DUMP_HEADER - 18) + [f'        LD DE,{BUFFER + DUMP_HEADER}']
    size = DUMP_HEADER
    for address, wanted, _ in case['expect']['memory']:
        code += [f'        LD HL,{address}', f'        LD BC,{len(wanted)}', '        LDIR']
        size += len(wanted)
    if size > DUMP_BYTES:
        raise RuntimeError(f'{size} bytes to check do not fit on three screen rows')
    code += [f'        LD HL,{MAGIC[0] | MAGIC[1] << 8}', f'        LD ({BUFFER}),HL']
    code += fill(0x5AA0, 96, 0x38)  # black on white for rows 21 to 23
    code += [f'        LD HL,{BUFFER}', f'        LD DE,{DUMP_ADDRESS}', '        LD A,8',
             'h_line: PUSH DE', '        LD BC,96', '        LDIR', '        POP DE', '        INC D', '        DEC A',
             '        JR NZ,h_line', 'h_stop: JR h_stop', 'h_sp:   DW 0']
    return '\n'.join(code) + '\n' + data + '        END h_start\n'


def debugger_commands(case, done_address):
    """Fuse debugger commands: end the run at the final HALT, and record sound output."""
    commands = []
    count = 0

    def breakpoint_at(where, *actions):
        nonlocal count
        count += 1
        commands.extend([f'br {where}', f'com {count}', *actions, 'continue', 'end'])

    if case['end'] is not None:
        breakpoint_at(hex(case['end']), f'set z80:pc {done_address}')
    if 'beeps' in case['expect']:  # record the last three calls of the ROM beeper, and how many there were
        # each call moves the older two along: bytes 0 to 3 are the newest, then 8 to 11, then 12 to 15
        breakpoint_at('0x03b5', *[f'set {RECORD + 12 + i} [{RECORD + 8 + i}]' for i in range(4)],
                      *[f'set {RECORD + 8 + i} [{RECORD + i}]' for i in range(4)],
                      *[f'set {RECORD + i} z80:{r}' for i, r in enumerate('lhed')],
                      f'set {RECORD + 4} [{RECORD + 4}]+1')
    if 'speakerChanges' in case['expect']:  # count changes of bit 4 written to port 0xFE
        last, changes = RECORD + 5, RECORD + 6
        breakpoint_at('port write 0x00fe', f'set {changes} [{changes}] + (((z80:a ^ [{last}]) & 0x10) / 0x10)',
                      f'set {last} z80:a')
    return '\n'.join(commands)


def build(case, folder):
    """Writes folder/h.tap and returns the debugger commands that go with it."""
    with open(f'{folder}/s.asm', 'w') as f:
        f.write(case['source'] + '\n')
    pasmo(f'{folder}/s.asm', f'{folder}/s.bin', '--bin')
    with open(f'{folder}/s.bin', 'rb') as f:
        image = f.read()
    with open(f'{folder}/h.asm', 'w') as f:
        f.write(loader(case, image))
    pasmo(f'{folder}/h.asm', f'{folder}/h.tap', '--tapbas')
    with open(f'{folder}/h.tap.sym') as f:
        symbols = {line.split()[0]: int(line.split()[2].rstrip('H'), 16) for line in f if 'EQU' in line}
    return debugger_commands(case, symbols['h_done'])
