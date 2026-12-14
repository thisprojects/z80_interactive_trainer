import { TextScreen, COLS, ROWS } from '../z80/textScreen.js'

export { COLS, ROWS }

// Turn the output string into lines of at most COLS characters.
export function screenLines(output) {
  const screen = new TextScreen()
  screen.write(output)
  return screen.lines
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
