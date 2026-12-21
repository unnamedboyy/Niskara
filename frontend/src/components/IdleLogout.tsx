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
    <div className="fixed bottom-4 right-4 z-50 bg-yellow-100 border border-yellow-400 text-yellow-900 rounded-lg shadow p-4 max-w-xs">
      <div className="font-medium">Sesi akan berakhir</div>
      <div className="text-sm">
        Tidak ada aktivitas. Keluar otomatis dalam {secondsLeft} detik. Gerakkan mouse atau tekan tombol
        apa saja untuk tetap masuk.
      </div>
    </div>
  )
}