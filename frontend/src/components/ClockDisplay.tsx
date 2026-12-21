import { useEffect, useState } from 'react'

interface Props {
  dark?: boolean
}

export default function ClockDisplay({ dark = false }: Props) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="text-center">
      <div
        className={[
          'font-serif text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl md:text-7xl',
          dark ? 'text-primary-ink' : 'text-ink',
        ].join(' ')}
      >
        {now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })}
      </div>

      <div
        className={[
          'mt-2 text-sm capitalize sm:text-base',
          dark ? 'text-primary-ink/80' : 'text-muted',
        ].join(' ')}
      >
        {now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
      </div>
    </div>
  )
}
