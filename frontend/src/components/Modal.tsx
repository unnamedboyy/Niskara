import { useEffect } from 'react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}

export default function Modal({ title, open, onClose, children }: Props) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[1px] md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[88dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 text-ink md:max-w-md md:rounded-2xl md:p-6"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden="true" />

        <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-3">
          <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line text-lg leading-none text-muted transition-colors hover:bg-bg hover:text-ink"
          >
            ×
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}
