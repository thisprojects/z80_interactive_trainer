"""Reads Fuse's window: a screenshot is decoded back into text, border colour and the loader's dump."""
import struct

FONT_ROM = '/Applications/Fuse.app/Contents/Resources/48.rom'
with open(FONT_ROM, 'rb') as rom:
    FONT = rom.read()[0x3D00:0x4000]
GLYPHS = {FONT[i * 8:i * 8 + 8]: chr(32 + i) for i in range(96)}

DUMP_ADDRESS = 0x50A0       # screen row 21
DUMP_BYTES = 96 * 8         # three rows
DUMP_HEADER = 35            # magic, registers, SP, FRAMES and the debugger's records
MAGIC = (0x5A, 0x38)        # the dump is complete
KEY_WAIT_MARK = (0xAA, 0x55)  # the loader is ready for key presses
DARK = 330                  # red + green + blue below this is an ink dot


def read_bmp(path):
    with open(path, 'rb') as f:
        data = f.read()
    start = struct.unpack_from('<I', data, 10)[0]
    width, height = struct.unpack_from('<ii', data, 18)
    size = struct.unpack_from('<H', data, 28)[0] // 8
    stride = (width * size + 3) & ~3

    def pixel(x, y):
        row = height - 1 - y if height > 0 else y
        i = start + row * stride + x * size
        return data[i + 2], data[i + 1], data[i]

    return width, abs(height), pixel


def glyph(bits):
    """The ROM character in a cell. Smoothing can blur a dot or two, so allow that if only one is close."""
    near = sorted((sum(bin(a ^ b).count('1') for a, b in zip(bits, shape)), char) for shape, char in GLYPHS.items())
    return near[0][1] if near[0][0] <= 2 and near[1][0] > near[0][0] else '#'


class Screen:
    def __init__(self, bmp_path):
        width, height, self.pixel = read_bmp(bmp_path)
        # Fuse draws 320x240 (the picture and its border) below the title bar.
        # Calibrated against dots at known corners of the picture.
        self.scale = width / 320
        self.top = height - 240 * self.scale - .9

    def point(self, x, y):
        """The colour at (x, y) of the 320x240 picture, border included."""
        return self.pixel(int((x + .5) * self.scale), int(self.top + (y + .5) * self.scale))

    def bits(self, x, y):
        """Eight dots from (x, y) of the 256x192 screen as a byte."""
        value = 0
        for i in range(8):
            value = value * 2 + (sum(self.point(32 + x + i, 24 + y)) < DARK)
        return value

    def cell(self, row, column):
        return bytes(self.bits(column * 8, row * 8 + line) for line in range(8))

    def byte(self, i):
        """Byte i of the loader's dump."""
        line, column = divmod(i, 96)
        return self.bits(column % 32 * 8, (21 + column // 32) * 8 + line)

    def dump_starts(self, mark):
        return (self.byte(0), self.byte(1)) == mark

    def text(self):
        """Rows 0 to 20 as text, without trailing blanks."""
        rows = [''.join(glyph(self.cell(r, c)) for c in range(32)).rstrip() for r in range(21)]
        while rows and not rows[-1]:
            rows.pop()
        return rows

    def border(self):
        r, g, b = self.point(8, 120)
        return (b > 100) + 2 * (r > 100) + 4 * (g > 100)
