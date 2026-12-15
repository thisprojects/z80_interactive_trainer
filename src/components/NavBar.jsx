import { useEffect, useRef, useState } from 'react'
import ItemMenu from './ItemMenu.jsx'

const TAB_LABELS = { learn: 'Learn', challenges: 'Challenges', sandbox: 'Sandbox' }

// The Reset button. It opens a small menu underneath with the two kinds of reset, and the
// page then asks for confirmation before anything is deleted.
function ResetMenu({ onReset, onResetAll }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const choose = (action) => {
    setOpen(false)
    action()
  }
  const itemClass = 'block w-full cursor-pointer px-3 py-1.5 text-left text-sm text-slate-200 hover:bg-slate-700'

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="cursor-pointer rounded border border-slate-600 px-3 py-1 text-sm text-slate-200 hover:bg-slate-800"
      >
        Reset <span aria-hidden="true" className="text-slate-400">▾</span>
      </button>
      {open && (
        <div role="menu" aria-label="Reset" className="absolute right-0 top-full z-50 mt-1 w-40 rounded border border-slate-600 bg-slate-800 py-1 shadow-xl">
          <button type="button" role="menuitem" onClick={() => choose(onReset)} className={itemClass}>Reset single</button>
          <button type="button" role="menuitem" onClick={() => choose(onResetAll)} className={itemClass}>Reset all</button>
        </div>
      )}
    </div>
  )
}

export default function NavBar({
  tab = 'challenges', onTabChange, items, selectedId, onSelect, done, onRun, onReset, onResetAll,
  showCheatSheet = false, onToggleCheatSheet, onHome,
}) {
  return (
    <nav className="relative z-40 flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-slate-700 bg-slate-900 px-2 py-2 sm:gap-x-4 sm:px-4">
      {onHome && (
        <button
          type="button"
          onClick={onHome}
          aria-label="All trainers"
          title="All trainers"
          className="cursor-pointer rounded border border-slate-600 px-2 py-1 text-sm text-slate-200 hover:bg-slate-800"
        >
          ← Home
        </button>
      )}
      <h1 className="whitespace-nowrap text-base font-bold tracking-tight text-emerald-400 sm:text-lg">Z80 Trainer</h1>
      {onTabChange && (
        <div role="tablist" aria-label="Section" className="flex overflow-hidden rounded border border-slate-600 text-xs sm:text-sm">
          {Object.entries(TAB_LABELS).map(([id, label]) => {
            const selected = !showCheatSheet && tab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTabChange(id)}
                className={`cursor-pointer px-2 py-1 sm:px-3 ${selected ? 'bg-emerald-700 font-semibold text-white' : 'text-slate-200 hover:bg-slate-800'}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
      {!showCheatSheet && tab !== 'sandbox' && (
        <ItemMenu
          items={items}
          selectedId={selectedId}
          onSelect={onSelect}
          noun={tab === 'learn' ? 'lesson' : 'challenge'}
          done={done}
        />
      )}
      <div className="ml-auto flex gap-2">
        {onToggleCheatSheet && tab !== 'sandbox' && (
          <button
            type="button"
            onClick={onToggleCheatSheet}
            aria-pressed={showCheatSheet}
            className="cursor-pointer rounded border border-slate-600 px-3 py-1 text-sm text-slate-200 hover:bg-slate-800"
          >
            {showCheatSheet ? 'Back' : 'Cheat sheet'}
          </button>
        )}
        {!showCheatSheet && (
          <>
            <ResetMenu onReset={onReset} onResetAll={onResetAll} />
            <button
              type="button"
              onClick={onRun}
              title="Run (Ctrl/Cmd+Enter)"
              className="cursor-pointer rounded bg-emerald-700 px-4 py-1 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Run
            </button>
          </>
        )}
      </div>
    </nav>
  )
}
