import { useEffect, useRef } from 'react'

// The Spectrum's picture as the program has left it in screen memory: 256x192 pixels, one colour
// byte per 8x8 cell, inside the border. Text printed with the ROM routines is shown in the text
// screen instead, because drawing it would need the ROM's character set.
export const PALETTE = ['#000000', '#0000d7', '#d70000', '#d700d7', '#00d700', '#00d7d7', '#d7d700', '#d7d7d7']
export const BRIGHT_PALETTE = ['#000000', '#0000ff', '#ff0000', '#ff00ff', '#00ff00', '#00ffff', '#ffff00', '#ffffff']
export const COLOUR_NAMES = ['black', 'blue', 'red', 'magenta', 'green', 'cyan', 'yellow', 'white']
const BORDER = 24

// The address offset of the byte holding pixel row y: the Spectrum's rows are not stored in order.
export const rowOffset = (y) => ((y & 0xc0) << 5) | ((y & 7) << 8) | ((y & 0x38) << 2)

// The colour of one pixel, from the pixel bytes and the colour bytes. Flashing is not animated.
export function pixelColour(pixels, attributes, x, y) {
  const attr = attributes[(y >> 3) * 32 + (x >> 3)]
  const set = pixels[rowOffset(y) + (x >> 3)] & (0x80 >> (x & 7))
  return (attr & 0x40 ? BRIGHT_PALETTE : PALETTE)[set ? attr & 7 : (attr >> 3) & 7]
}

export default function Display({ display }) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = ref.current?.getContext?.('2d')
    if (!ctx) return
    ctx.fillStyle = PALETTE[display.border]
    ctx.fillRect(0, 0, 256 + 2 * BORDER, 192 + 2 * BORDER)
    for (let y = 0; y < 192; y++) {
      for (let x = 0; x < 256; x++) {
        ctx.fillStyle = pixelColour(display.pixels, display.attributes, x, y)
        ctx.fillRect(BORDER + x, BORDER + y, 1, 1)
      }
    }
  }, [display])
  return (
    <canvas
      ref={ref}
      width={256 + 2 * BORDER}
      height={192 + 2 * BORDER}
      role="img"
      aria-label={`Spectrum display, ${COLOUR_NAMES[display.border]} border`}
      className="block w-full max-w-[304px] rounded border border-slate-600"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}
