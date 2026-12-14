#!/usr/bin/env python3
"""Run lesson and challenge solutions, and lesson examples, in the Fuse emulator (macOS).

    python3 -I tools/fuse/run.py                 every case
    python3 -I tools/fuse/run.py fizzbuzz im2    only these lessons or challenges
    python3 -I tools/fuse/run.py --self-test     give wrong expected values; each must be caught

Needs Fuse.app, pasmo, node and swiftc. Fuse windows open and close while it runs.
Results and screenshots go to a new temporary folder, printed at the start.
"""
import json
import os
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # -I leaves the script's folder off the path
from harness import build  # noqa: E402
from screen import DUMP_HEADER, KEY_WAIT_MARK, MAGIC, Screen  # noqa: E402

FUSE = os.environ.get('FUSE', '/Applications/Fuse.app/Contents/MacOS/Fuse')
KEY_CODES = {'A': 0, 'S': 1, 'D': 2, 'F': 3, 'H': 4, 'G': 5, 'Z': 6, 'X': 7, 'C': 8, 'V': 9, 'B': 11, 'Q': 12, 'W': 13,
             'E': 14, 'R': 15, 'Y': 16, 'T': 17, '1': 18, '2': 19, '3': 20, '4': 21, '6': 22, '5': 23, '9': 25, '7': 26,
             '8': 28, '0': 29, 'O': 31, 'U': 32, 'I': 34, 'P': 35, 'ENTER': 36, 'L': 37, 'J': 38, 'K': 40, 'N': 45,
             'M': 46, 'SPACE': 49, 'CAPS': 56}
NO_KEYS = 'NOT RUN: macOS does not let this terminal send key presses'
OUT = None  # the temporary folder, set by main()


def check(case, screen):
    """What differs between the screen Fuse ended with and what the case expects."""
    def word(i):
        return screen.byte(i) | screen.byte(i + 1) << 8

    expect, bad = case['expect'], []
    af, bc, de, hl, ix, iy, sp, frames = (word(i) for i in range(2, 18, 2))
    record = [screen.byte(i) for i in range(18, DUMP_HEADER)]
    if record[16]:  # ended with RET: judge SP as it was before it
        sp = (sp - 2) & 0xFFFF
    regs = dict(A=af >> 8, F=af & 255, B=bc >> 8, C=bc & 255, D=de >> 8, E=de & 255, H=hl >> 8, L=hl & 255,
                BC=bc, DE=de, HL=hl, IX=ix, IY=iy, SP=sp)
    for name, wanted in expect.get('registers', {}).items():
        if regs[name.upper()] != wanted:
            bad.append(f'{name}={regs[name.upper()]} want {wanted}')
    at = DUMP_HEADER
    for _, wanted, label in expect['memory']:
        got = [screen.byte(at + i) for i in range(len(wanted))]
        at += len(wanted)
        if got != wanted:
            i = next(i for i in range(len(wanted)) if got[i] != wanted[i])
            bad.append(f'memory {label}+{i}={got[i]} want {wanted[i]}')
    rows = expect.get('rows', expect.get('screen'))
    if rows is not None and screen.text() != rows:
        bad.append(f'screen {screen.text()} want {rows}')
    if 'border' in expect and screen.border() != expect['border']:
        bad.append(f"border {screen.border()} want {expect['border']}")
    if 'frames' in expect and frames != expect['frames']:
        bad.append(f"frames {frames} want {expect['frames']}")
    if 'beeps' in expect:
        # only the last three calls are recorded, oldest first here
        got = [[record[i] | record[i + 1] << 8, record[i + 2] | record[i + 3] << 8] for i in (12, 8, 0)]
        got = got[3 - min(record[4], 3):]
        if record[4] != len(expect['beeps']) or got != expect['beeps'][-3:]:
            bad.append(f"{record[4]} beeps ending {got}, want {expect['beeps']}")
    if 'speakerChanges' in expect and record[6] != expect['speakerChanges']:
        bad.append(f"speaker changes {record[6]} want {expect['speakerChanges']}")
    return bad


def press(pid, key, down):
    subprocess.run([f'{OUT}/keypost', str(pid), str(KEY_CODES[key.upper()]), '1' if down else '0'])


def press_keys(pid, keys):
    """Either a list of keys to hold, or the trainer's timeline of presses, played with real pauses."""
    if isinstance(keys[0], str):
        for key in keys:
            press(pid, key, True)
        return
    time.sleep(1)
    down = []
    for step in keys + [{'down': []}]:
        for key in down:
            press(pid, key, False)
        down = step['down']
        for key in down:
            press(pid, key, True)
        time.sleep(.6)


def capture(pid, folder):
    window = subprocess.run([f'{OUT}/winid', str(pid)], capture_output=True, text=True).stdout.strip()
    if not window or subprocess.run(['screencapture', '-x', '-o', '-l', window, f'{folder}/shot.png'],
                                    capture_output=True).returncode:
        return None
    subprocess.run(['sips', '-s', 'format', 'bmp', f'{folder}/shot.png', '--out', f'{folder}/shot.bmp'], capture_output=True)
    try:
        return Screen(f'{folder}/shot.bmp')
    except (OSError, ValueError):
        return None


def run_fuse(case, folder, commands):
    """Returns (state, screen): 'done' once the loader has written its dump."""
    keys = case['keys']
    speed = 100 if keys else 1000  # key presses are timed by hand, so run at real speed for them
    fuse = subprocess.Popen([FUSE, '--machine', '48', '--no-sound', f'--speed={speed}', '--debugger-command', commands,
                             '--tape', f'{folder}/h.tap'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        started = time.time()
        pressed = False
        while time.time() - started < (60 if keys else 20):
            time.sleep(.5)
            if fuse.poll() is not None:
                return 'crashed', None
            screen = capture(fuse.pid, folder)
            if screen is None:
                if time.time() - started > 8:
                    return 'no window', None
            elif screen.dump_starts(MAGIC):
                time.sleep(.3)  # the dump is drawn a scan line at a time
                return 'done', capture(fuse.pid, folder) or screen
            elif keys and not pressed and screen.dump_starts(KEY_WAIT_MARK):
                pressed = True
                press_keys(fuse.pid, keys)
        return 'did not finish', None
    finally:
        fuse.kill()
        fuse.wait()


def run_case(number, case):
    """A list of what is wrong; empty means the case passed."""
    folder = f"{OUT}/{number:03}-{case['id']}"
    os.makedirs(folder, exist_ok=True)
    try:
        commands = build(case, folder)
        for _ in range(4):  # Fuse 1.5.6 sometimes crashes while opening its window
            state, screen = run_fuse(case, folder, commands)
            if state not in ('crashed', 'no window'):
                break
        return check(case, screen) if state == 'done' else [state]
    except Exception as error:  # report it against this case and carry on with the rest
        return [f'{type(error).__name__}: {error}']


def prepare():
    """Compiles the three small macOS helpers and exports the cases."""
    for name in ('winid', 'keypost', 'cankey'):
        subprocess.run(['swiftc', '-O', f'{HERE}/{name}.swift', '-o', f'{OUT}/{name}'], check=True)
    subprocess.run(['node', f'{HERE}/export.mjs', f'{OUT}/cases.json'], check=True)
    with open(f'{OUT}/cases.json') as f:
        return json.load(f)


def self_test(cases):
    """Every kind of check, each given a wrong expected value. All must fail."""
    changes = {
        'registers': lambda e: e['registers'].update({k: v ^ 1 for k, v in e['registers'].items()}),
        'memory': lambda e: e['memory'][0][1].__setitem__(0, e['memory'][0][1][0] ^ 1),
        'rows': lambda e: e.update(rows=['wrong']),
        'border': lambda e: e.update(border=e['border'] ^ 1),
        'frames': lambda e: e.update(frames=e['frames'] + 1),
        'beeps': lambda e: e.update(beeps=[[1, 1]]),
        'speakerChanges': lambda e: e.update(speakerChanges=e['speakerChanges'] + 1),
    }
    missed = 0
    for number, (kind, change) in enumerate(changes.items()):
        case = next(c for c in cases if c['expect'].get(kind) not in (None, [], {}) and not c['keys'])
        case = json.loads(json.dumps(case))
        change(case['expect'])
        bad = run_case(900 + number, case)
        caught = bool(bad) and bad[0] not in ('crashed', 'no window', 'did not finish')
        missed += not caught
        print('caught' if caught else 'MISSED', kind, bad[:1], flush=True)
    return 1 if missed else 0


def main(args):
    global OUT
    OUT = tempfile.mkdtemp(prefix='z80-fuse-')
    print(f'results in {OUT}', flush=True)
    cases = prepare()
    if args == ['--self-test']:
        return self_test(cases)
    chosen = [(n, c) for n, c in enumerate(cases) if not args or c['id'] in args]
    if not chosen:
        print(f'no lesson or challenge called {" ".join(args)}')
        return 2
    can_type = subprocess.run([f'{OUT}/cankey'], capture_output=True, text=True).stdout.strip() == 'true'
    results = []

    def report(number, case, bad):
        label = f"{case['kind']} {case['id']}: {case['name']}"
        results.append((label, bad))
        verdict = 'PASS' if not bad else 'SKIP' if bad == [NO_KEYS] else 'FAIL'
        detail = f"  -> {'; '.join(bad)[:300]}" if bad else ''
        print(f'{len(results)}/{len(chosen)} {verdict} {label}{detail}', flush=True)

    with ThreadPoolExecutor(3) as pool:
        plain = [(n, c) for n, c in chosen if not c['keys']]
        for (number, case), bad in zip(plain, pool.map(lambda item: run_case(*item), plain)):
            report(number, case, bad)
    for number, case in chosen:  # key presses: one at a time
        if case['keys']:
            report(number, case, run_case(number, case) if can_type else [NO_KEYS])

    skipped = sum(bad == [NO_KEYS] for _, bad in results)
    failed = sum(bool(bad) for _, bad in results) - skipped
    print(f'\n{len(results) - failed - skipped} passed, {failed} failed, {skipped} not run, of {len(results)}')
    with open(f'{OUT}/results.json', 'w') as f:
        json.dump(results, f, indent=1)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
