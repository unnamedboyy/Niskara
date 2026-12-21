import { useCallback, useEffect, useRef, useState } from 'react'

interface Props {
  file: File | null
  onChange: (file: File | null) => void
  onError: (msg: string) => void
}

function cameraErrorMessage(err: unknown): string {
  const name = (err as { name?: string })?.name
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Izin kamera ditolak. Izinkan akses kamera di browser, lalu coba lagi.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Kamera tidak ditemukan di perangkat ini.'
    case 'NotReadableError':
      return 'Kamera sedang dipakai aplikasi lain.'
    default:
      return 'Tidak dapat mengakses kamera.'
  }
}

export default function CameraCapture({ file, onChange, onError }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [active, setActive] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setActive(false)
  }, [])

  useEffect(() => stopCamera, [stopCamera])

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (active && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [active])

  const startCamera = async () => {
    onError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      onError('Browser ini tidak mendukung kamera, atau halaman tidak dibuka lewat localhost/HTTPS.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      setActive(true)
    } catch (err) {
      onError(cameraErrorMessage(err))
    }
  }

  const capture = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) {
      onError('Kamera belum siap, tunggu sebentar.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          onError('Gagal mengambil foto.')
          return
        }
        onChange(new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' }))
        stopCamera()
      },
      'image/jpeg',
      0.85,
    )
  }

  const retake = () => {
    onChange(null)
    startCamera()
  }

  if (preview) {
    return (
      <div className="space-y-2">
        <img src={preview} alt="Hasil foto" className="w-full max-h-72 object-contain rounded border" />
        <button type="button" onClick={retake} className="text-sm text-red-600">
          Ulangi foto
        </button>
      </div>
    )
  }

  if (active) {
    return (
      <div className="space-y-2">
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full max-h-72 rounded border bg-black object-contain -scale-x-100"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={capture}
            className="flex-1 bg-blue-600 text-white rounded py-2 font-medium"
          >
            Ambil Foto
          </button>
          <button type="button" onClick={stopCamera} className="border rounded px-4 py-2 bg-white">
            Batal
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={startCamera}
      className="w-full border-2 border-dashed rounded p-8 text-gray-500 hover:bg-gray-50"
    >
      Buka kamera
    </button>
  )
}