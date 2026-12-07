// A small emulated text screen the size of the Spectrum's main screen: 32 columns by 22 lines.
// Lines wrap at COLS characters and the oldest lines scroll off the top once there are more than ROWS.
export const COLS = 32
export const ROWS = 22

// Turn the output string into lines of at most COLS characters.
export function screenLines(output) {
  const lines = []
  for (const text of output.split('\n')) {
    if (text === '') lines.push('')
    for (let i = 0; i < text.length; i += COLS) lines.push(text.slice(i, i + COLS))
  }
  return lines
}

// The lines still on the screen.
export function layoutScreen(output) {
  return screenLines(output).slice(-ROWS)
}

export default function Screen({ output }) {
  const all = screenLines(output)
  const gone = Math.max(0, all.length - ROWS)
  return (
    <div>
      {gone > 0 && (
        <p className="mb-1 text-xs text-slate-400">
          {gone} earlier {gone === 1 ? 'line has' : 'lines have'} scrolled off the top. A Spectrum would pause to ask &quot;scroll?&quot;.
        </p>
      )}
      {/* The results area is shorter than 22 lines, so the screen scrolls inside it. column-reverse starts
          it at the bottom, where the newest lines are, without any script. */}
      <div
        role="img"
        aria-label={`Screen output: ${output}`}
        tabIndex={all.length > 1 ? 0 : undefined}
        className="inline-flex max-h-44 flex-col-reverse overflow-y-auto rounded border border-slate-600 bg-black p-2"
      >
        <pre aria-hidden="true" className="m-0 text-xs leading-tight text-emerald-300" style={{ minWidth: `${COLS}ch` }}>
          {all.slice(-ROWS).join('\n') || ' '}
        </pre>
      </div>
    </div>
  )
}
