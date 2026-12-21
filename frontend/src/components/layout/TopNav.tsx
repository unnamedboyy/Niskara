import { IconLogout } from './Icons'

interface TopNavProps {
  userEmail?: string
  onLogout: () => void
}

export function TopNav({ userEmail, onLogout }: TopNavProps) {
  return (
    <header className="hidden border-b border-line bg-surface md:block">
      <div className="mx-auto flex h-16 max-w-[640px] items-center justify-between px-6">
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          <span className="font-serif text-2xl font-semibold leading-tight text-ink">
            Niskara
          </span>
          {userEmail && <span className="truncate text-xs text-muted">{userEmail}</span>}
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium text-danger transition-colors hover:bg-bg"
        >
          <IconLogout className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </header>
  )
}