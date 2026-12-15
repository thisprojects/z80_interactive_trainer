import { useState } from 'react'
import challenges from './data/challenges.js'
import lessons from './data/lessons.js'
import { useActivity, useProgress, useSandbox, useTab, CHALLENGE_KEYS, LESSON_KEYS } from './hooks/useActivity.js'
import { runChallenge, runProgram } from './z80/runner.js'
import NavBar from './components/NavBar.jsx'
import InstructionPane from './components/InstructionPane.jsx'
import LessonPane from './components/LessonPane.jsx'
import EditorPane from './components/EditorPane.jsx'
import OutputPanel from './components/OutputPanel.jsx'
import CheatSheet from './components/CheatSheet.jsx'
import SandboxPane from './components/SandboxPane.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'

export default function App({ onHome }) {
  const [tab, setTab] = useTab()
  const [showCheatSheet, setShowCheatSheet] = useState(false)
  const { done, markDone, clear: clearProgress } = useProgress()
  const [pendingReset, setPendingReset] = useState(null) // 'single' or 'all' while the pop-up is open
  const lessonState = useActivity(lessons, LESSON_KEYS)
  const challengeState = useActivity(challenges, CHALLENGE_KEYS)

  const sandboxState = useSandbox()
  const [heldKeys, setHeldKeys] = useState('') // keys held down while the sandbox program runs

  const sandbox = tab === 'sandbox'
  const learning = tab === 'learn'
  const current = learning ? lessonState : challengeState
  const { item, code, setCode, select, result, setResult, resetCount } = current

  const buildsOn = learning ? [] : (item.uses ?? []).map((id) => lessons.find((l) => l.id === id)?.title).filter(Boolean)

  const runSandbox = () => {
    try {
      const run = runProgram(sandboxState.code, { keys: heldKeys.split(/[\s,]+/).filter(Boolean) })
      sandboxState.setResult({
        output: run.output, timedOut: run.timedOut, truncated: run.machine.truncated,
        text: run.machine.shownText(), display: run.machine.display(), beeps: run.machine.beeps.length,
        registers: run.machine.getRegisters(), unopened: run.machine.printedUnopened,
      })
    } catch (err) {
      sandboxState.setResult({ error: err.message, output: err.output })
    }
  }

  const run = () => {
    if (sandbox) return runSandbox()
    const verdict = runChallenge(item, code)
    setResult(verdict)
    if (verdict.passed) markDone(item.id)
  }

  // Reset cannot be undone, so both kinds ask first, in a pop-up that explains what is lost.
  const noun = sandbox ? 'program' : learning ? 'lesson' : 'challenge'
  const confirmReset = () => {
    if (pendingReset === 'all') {
      lessonState.resetAll()
      challengeState.resetAll()
      sandboxState.reset()
      clearProgress()
    } else {
      (sandbox ? sandboxState : current).reset()
    }
    setPendingReset(null)
  }

  const changeTab = (next) => {
    setTab(next)
    setShowCheatSheet(false)
  }
  const goTo = (offset) => lessonState.select(lessons[lessonState.index + offset].id)
  const next = () => (lessonState.index === lessons.length - 1 ? changeTab('challenges') : goTo(1))

  // Ctrl/Cmd+Enter runs the program. Captured before CodeMirror sees it, because the
  // editor would otherwise treat it as "insert a blank line".
  const onKeyDownCapture = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !showCheatSheet && !pendingReset) {
      e.preventDefault()
      e.stopPropagation()
      run()
    }
  }

  return (
    <div className="flex h-dvh flex-col" onKeyDownCapture={onKeyDownCapture}>
      <NavBar
        onHome={onHome}
        tab={tab}
        onTabChange={changeTab}
        items={learning ? lessons : challenges}
        selectedId={item.id}
        onSelect={select}
        done={done}
        onRun={run}
        onReset={() => setPendingReset('single')}
        onResetAll={() => setPendingReset('all')}
        showCheatSheet={showCheatSheet}
        onToggleCheatSheet={() => setShowCheatSheet((v) => !v)}
      />
      {sandbox ? (
        <SandboxPane
          code={sandboxState.code}
          onChange={sandboxState.setCode}
          result={sandboxState.result}
          editorKey={`sandbox:${sandboxState.resetCount}`}
          keys={heldKeys}
          onKeysChange={(value) => {
            setHeldKeys(value)
            sandboxState.setResult(null)
          }}
        />
      ) : showCheatSheet ? <CheatSheet /> : (
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,2fr)_minmax(0,3fr)] md:grid-cols-[3fr_7fr] md:grid-rows-1">
          {learning ? (
            <LessonPane
              lesson={item}
              index={lessonState.index}
              total={lessons.length}
              done={done.has(item.id)}
              onPrevious={() => goTo(-1)}
              onNext={next}
            />
          ) : (
            <InstructionPane challenge={item} done={done.has(item.id)} buildsOn={buildsOn} />
          )}
          <div className="flex min-h-0 min-w-0 flex-col">
            <EditorPane key={`${tab}:${item.id}:${resetCount}`} code={code} onChange={setCode} />
            <OutputPanel result={result} />
          </div>
        </main>
      )}
      {pendingReset === 'single' && (
        <ConfirmDialog title={`Reset this ${noun}?`} confirmLabel="Reset single" onConfirm={confirmReset} onCancel={() => setPendingReset(null)}>
          <p>This puts the starting code back in the editor and deletes the changes you saved for this {noun}.</p>
          <p>Your other lessons, challenges and ticks are not touched. This cannot be undone.</p>
        </ConfirmDialog>
      )}
      {pendingReset === 'all' && (
        <ConfirmDialog title="Reset everything?" confirmLabel="Reset all" onConfirm={confirmReset} onCancel={() => setPendingReset(null)}>
          <p>This puts the starting code back in every lesson, every challenge and the sandbox, and removes all your completion ticks.</p>
          <p>Everything you have written and finished in this browser is deleted. This cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
