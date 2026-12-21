import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const IDLE_LIMIT_MS = 10 * 60 * 1000
const WARNING_MS = 60 * 1000
const STORAGE_KEY = 'lastActivity'
const EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click']

export default function IdleLogout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const lastWrite = useRef(0)

  useEffect(() => {
    if (!user) return

    const touch = () => {
      const now = Date.now()
      if (now - lastWrite.current > 1000) {
        lastWrite.current = now
        localStorage.setItem(STORAGE_KEY, String(now))
      }
    }

    localStorage.setItem(STORAGE_KEY, String(Date.now()))
    EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }))

    const timer = setInterval(() => {
      const last = Number(localStorage.getItem(STORAGE_KEY) ?? Date.now())
      const idle = Date.now() - last

      if (idle >= IDLE_LIMIT_MS) {
        clearInterval(timer)
        logout()
        navigate('/login', { replace: true })
      } else if (idle >= IDLE_LIMIT_MS - WARNING_MS) {
        setSecondsLeft(Math.ceil((IDLE_LIMIT_MS - idle) / 1000))
      } else {
        setSecondsLeft(null)
      }
    }, 1000)

    return () => {
      clearInterval(timer)
      EVENTS.forEach((e) => window.removeEventListener(e, touch))
    }
  }, [user, logout, navigate])

  if (!user || secondsLeft === null) return null

  return (
    <div
      role="status"
      className="fixed bottom-20 right-4 z-50 max-w-xs rounded-xl border border-warn bg-surface p-4 text-ink md:bottom-5"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-warn">
        <span className="inline-block h-2 w-2 rounded-full bg-warn" aria-hidden="true" />
        <span>Sesi akan berakhir</span>
      </div>
      <p className="mt-1.5 text-sm text-muted tabular-nums">
        Tidak ada aktivitas. Keluar otomatis dalam{' '}
        <span className="font-semibold text-ink">{secondsLeft} detik</span>. Gerakkan mouse atau
        tekan tombol apa saja untuk tetap masuk.
      </p>
    </div>
  )
}
