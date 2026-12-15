import { useEffect, useId, useRef } from 'react'

// A pop-up that explains what an action will do and asks before going ahead. It replaces
// window.confirm so the explanation can have a title and more than one sentence. Escape,
// the Cancel button and a click on the dark backdrop all cancel. Focus starts on Cancel,
// so pressing Enter by accident never destroys anything.
export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }) {
  const titleId = useId()
  const cancelRef = useRef(null)

  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onCancel()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}
      onKeyDown={onKeyDown}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded border border-slate-600 bg-slate-800 p-5 shadow-xl"
      >
        <h2 id={titleId} className="text-base font-bold text-slate-100">{title}</h2>
        <div className="mt-2 space-y-2 text-sm text-slate-300">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded border border-slate-600 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded bg-red-700 px-3 py-1 text-sm font-semibold text-white hover:bg-red-800"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
