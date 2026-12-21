import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BottomBar } from './layout/BottomBar'
import { HrdSidebar } from './layout/HrdSidebar'
import { TopNav } from './layout/TopNav'

interface LayoutProps {
  title?: string
  subtitle?: string
  fullBleed?: boolean
  children: ReactNode
}

export default function Layout({
  title,
  subtitle,
  fullBleed = false,
  children,
}: LayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const role = user?.role ?? 'EMPLOYEE'
  const isHrd = role === 'HRD'

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-ink">
      {isHrd && (
        <div className="hidden h-full shrink-0 overflow-y-auto md:flex">
          <HrdSidebar userEmail={user?.email} onLogout={handleLogout} />
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div
          aria-hidden="true"
          className={[
            'hero-bg-fade pointer-events-none absolute inset-x-0 top-0',
            isHrd ? 'h-64 opacity-80 md:h-72' : 'h-72 md:h-80',
          ].join(' ')}
        />

        {!isHrd && (
          <div className="relative z-10 shrink-0">
            <TopNav userEmail={user?.email} onLogout={handleLogout} />
          </div>
        )}

        <header
          className={[
            'relative z-10 flex shrink-0 items-center justify-between border-b px-4 py-3 md:hidden',
            isHrd
              ? 'border-line/60 bg-surface/80 backdrop-blur-sm'
              : 'border-line/40 bg-surface/70 backdrop-blur-sm',
          ].join(' ')}
        >
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
              {isHrd ? 'Niskara · HRD' : 'Niskara'}
            </p>
            <h1 className="truncate text-xl font-semibold text-ink">{title}</h1>
          </div>
          {user?.email && (
            <span className="ml-3 max-w-[140px] truncate text-xs text-muted">
              {user.email}
            </span>
          )}
        </header>

        <main
          className={[
            'relative z-10 w-full flex-1 pb-24 md:pb-10',
            fullBleed
              ? ''
              : isHrd
                ? 'mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8'
                : 'mx-auto max-w-[640px] px-4 py-6 md:px-6 md:py-8',
          ].join(' ')}
        >
          {!fullBleed && (
            <div className="mb-6 hidden border-b border-line/70 pb-4 md:block">
              <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">
                  {title}
                </h1>
              </div>
              {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
            </div>
          )}

          {children}
        </main>
      </div>

      <BottomBar role={role} onLogout={handleLogout} />
    </div>
  )
}