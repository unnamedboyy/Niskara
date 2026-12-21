import { NavLink } from 'react-router-dom'
import { IconClipboard, IconClock, IconHistory, IconLogout, IconUsers } from './Icons'
import type { Role } from '../../types'

interface BottomBarProps {
  role: Role
  onLogout: () => void
}

export function BottomBar({ role, onLogout }: BottomBarProps) {
  const itemClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium transition-colors',
      isActive ? 'text-primary' : 'text-muted hover:text-ink',
    ].join(' ')

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-sm md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 py-1">
        {role === 'HRD' ? (
          <>
            <NavLink to="/hrd/employees" className={itemClass}>
              <IconUsers className="h-5 w-5" />
              <span>Karyawan</span>
            </NavLink>

            <NavLink to="/hrd/attendances" className={itemClass}>
              <IconClipboard className="h-5 w-5" />
              <span>Monitoring</span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/absen" end className={itemClass}>
              <IconClock className="h-5 w-5" />
              <span>Absen</span>
            </NavLink>

            <NavLink to="/absen#riwayat" className={itemClass}>
              <IconHistory className="h-5 w-5" />
              <span>Riwayat</span>
            </NavLink>
          </>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium text-danger transition-colors hover:bg-bg"
        >
          <IconLogout className="h-5 w-5" />
          <span>Keluar</span>
        </button>
      </div>
    </nav>
  )
}
