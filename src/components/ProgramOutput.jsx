import Screen from './Screen.jsx'
import Display from './Display.jsx'

// Everything a run produced that can be seen (or would be heard): the text, the picture and any beeps.
export default function ProgramOutput({ text, display, beeps = 0 }) {
  return (
    <>
      {text !== undefined && <Screen output={text} />}
      {display && <Display display={display} />}
      {beeps > 0 && (
        <p className="text-sm text-slate-300">Beeped {beeps === 1 ? 'once' : `${beeps} times`} (no sound is played here).</p>
      )}
    </>
  )
}
