import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    return <Navigate to={user.role === 'HRD' ? '/hrd/employees' : '/absen'} replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const u = await login(email, password)
      navigate(u.role === 'HRD' ? '/hrd/employees' : '/absen', { replace: true })
    } catch (err) {
      if (isAxiosError(err) && err.response) {
        if (err.response.status === 429) {
          setError('Terlalu banyak percobaan login. Coba lagi dalam satu menit.')
        } else {
          const msg = err.response.data?.message
          setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Login gagal')
        }
      } else {
        setError('Tidak dapat terhubung ke server')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-dvh bg-bg text-ink md:grid md:grid-cols-2">
      <div
        aria-hidden="true"
        className="hero-bg-fade pointer-events-none absolute inset-x-0 top-0 h-[78dvh] md:hidden"
      />

      <section className="relative z-10 flex min-h-[34dvh] flex-col items-center justify-center px-6 py-8 text-center md:min-h-dvh md:items-start md:border-r md:border-line md:px-14 md:text-left">
        <div
          aria-hidden="true"
          className="hero-bg-fade pointer-events-none absolute inset-0 hidden md:block"
        />
        <div className="relative z-10">
          <h1 className="font-serif text-5xl font-semibold tracking-tight text-ink md:text-6xl lg:text-7xl">
            Niskara
          </h1>
          <p className="mx-auto mt-3 max-w-sm font-serif text-base italic leading-relaxed text-ink/85 md:mx-0 md:max-w-md md:text-xl">
            Hadir tak harus terlihat di meja yang sama.
          </p>
        </div>
      </section>

      <section className="relative z-10 flex items-start justify-center bg-transparent px-6 pb-10 pt-3 md:items-center md:bg-surface md:px-12 md:py-14 lg:px-16">
        <div className="w-full max-w-sm">
          <div className="mb-7 text-left">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink md:text-3xl">
              Masuk
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Gunakan email dan password yang terdaftar untuk melanjutkan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-danger/40 bg-surface/95 px-4 py-3 text-sm text-danger backdrop-blur-sm"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-ink">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="nama@perusahaan.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-line/80 bg-surface/90 px-4 text-ink placeholder:text-muted/70 backdrop-blur-sm transition-colors focus:border-primary focus:outline-none md:bg-bg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-line/80 bg-surface/90 py-3 pl-4 pr-12 text-ink placeholder:text-muted/70 backdrop-blur-sm transition-colors focus:border-primary focus:outline-none md:bg-bg"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                      <path d="m2 2 20 20" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 min-h-12 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-8 border-t border-line/60 pt-4 text-center text-xs text-muted">
            Copyright © 2026 Kaisar Simatupang. All rights reserved.
          </p>
        </div>
      </section>

    </div>
  )
}
