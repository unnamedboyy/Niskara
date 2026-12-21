import { useEffect, useState } from 'react'

export default function ClockDisplay() {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="text-center">
      <div className="text-4xl font-bold tabular-nums">
        {now.toLocaleTimeString('id-ID')}
      </div>
      <div className="text-gray-500">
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