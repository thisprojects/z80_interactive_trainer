import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import Display, { PALETTE, BRIGHT_PALETTE, pixelColour, rowOffset } from './Display.jsx'

const blank = () => ({ pixels: new Uint8Array(6144), attributes: new Uint8Array(768).fill(0x38), border: 2 })

afterEach(() => vi.restoreAllMocks())

describe('Display', () => {
  it('finds pixel rows where the Spectrum keeps them', () => {
    expect([rowOffset(0), rowOffset(1), rowOffset(8), rowOffset(64), rowOffset(191)]).toEqual([0, 0x100, 0x20, 0x800, 0x17e0])
  })
  it('takes ink, paper and bright from the colour byte', () => {
    const d = blank()
    d.pixels[0] = 0x80
    d.attributes[0] = 0x0a // blue paper, red ink
    expect([pixelColour(d.pixels, d.attributes, 0, 0), pixelColour(d.pixels, d.attributes, 1, 0)]).toEqual([PALETTE[2], PALETTE[1]])
    d.attributes[0] = 0x4a
    expect(pixelColour(d.pixels, d.attributes, 0, 0)).toBe(BRIGHT_PALETTE[2])
  })
  it('draws the border and every pixel, and names the border for screen readers', () => {
    const fillRect = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect })
    render(<Display display={blank()} />)
    expect(screen.getByRole('img', { name: 'Spectrum display, red border' })).toBeInTheDocument()
    expect(fillRect).toHaveBeenCalledTimes(1 + 256 * 192)
  })
  it('renders without a canvas context', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    render(<Display display={blank()} />)
    expect(screen.getByRole('img')).toBeInTheDocument()
  })
})
