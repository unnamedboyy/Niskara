import { useEffect, useState } from 'react'
import api from '../api/client'

interface Props {
  photoPath: string
  className?: string
}

export default function AuthImage({ photoPath, className }: Props) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let url: string | null = null
    let cancelled = false

    const filename = photoPath.split('/').pop() ?? photoPath
    api
      .get(`/attendances/photo/${filename}`, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        url = URL.createObjectURL(res.data)
        setSrc(url)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [photoPath])

  if (failed) return <div className="text-sm text-danger">Foto gagal dimuat</div>
  if (!src) return <div className="text-sm text-muted">Memuat foto...</div>
  return <img src={src} alt="Bukti absensi" className={className} />
}
