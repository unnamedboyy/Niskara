import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout({ title, children }: { title: string; children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'font-semibold text-blue-600' : 'text-gray-600'

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <h1 className="font-bold">{title}</h1>
            {user?.role === 'HRD' && (
              <nav className="flex gap-4 text-sm">
                <NavLink to="/hrd/employees" className={linkClass}>
                  Data Karyawan
                </NavLink>
                <NavLink to="/hrd/attendances" className={linkClass}>
                  Monitoring Absensi
                </NavLink>
              </nav>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500 hidden sm:inline">{user?.email}</span>
            <button
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
              className="text-red-600"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 space-y-4">{children}</main>
    </div>
  )
}