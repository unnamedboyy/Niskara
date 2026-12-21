import { NavLink } from 'react-router-dom'
import { IconClipboard, IconLogout, IconUsers } from './Icons'

interface HrdSidebarProps {
  userEmail?: string
  onLogout: () => void
}

export function HrdSidebar({ userEmail, onLogout }: HrdSidebarProps) {
  const navClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors',
      isActive ? 'bg-primary text-primary-ink' : 'text-ink hover:bg-bg',
    ].join(' ')

  return (
    <aside className="hidden w-64 shrink-0 border-r border-line bg-surface md:flex md:flex-col md:justify-between">
      <div className="p-6">
        <div className="border-b border-line pb-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Portal HRD</p>
          <p className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink">Niskara</p>
          {userEmail && <p className="mt-2 truncate text-xs text-muted">{userEmail}</p>}
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Navigasi HRD">
          <NavLink to="/hrd/employees" className={navClass}>
            <IconUsers className="h-4 w-4 shrink-0" />
            <span>Data Karyawan</span>
          </NavLink>

          <NavLink to="/hrd/attendances" className={navClass}>
            <IconClipboard className="h-4 w-4 shrink-0" />
            <span>Monitoring Absensi</span>
          </NavLink>
        </nav>
      </div>

      <div className="border-t border-line p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-medium text-danger transition-colors hover:bg-bg"
        >
          <IconLogout className="h-4 w-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  )
}
