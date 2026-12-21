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

function CameraIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path
        d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
}

export default function CameraCapture({ file, onChange, onError }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [active, setActive] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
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
      onError('Browser tidak mendukung kamera atau halaman belum menggunakan HTTPS.')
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

        onChange(
          new File([blob], `capture-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          }),
        )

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
      <div className="overflow-hidden rounded-xl border border-line bg-bg p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink">Foto berhasil diambil</p>
            <p className="text-xs text-muted">Periksa foto sebelum mengirim absensi.</p>
          </div>
          <span className="rounded-full border border-success px-3 py-1 text-xs font-medium text-success">
            Siap
          </span>
        </div>

        <img
          src={preview}
          alt="Preview foto absensi"
          className="aspect-[3/4] max-h-96 w-full rounded-lg border border-line bg-surface object-contain"
        />

        <button
          type="button"
          onClick={retake}
          className="mt-3 min-h-11 w-full rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-bg"
        >
          Ulangi Foto
        </button>
      </div>
    )
  }

  if (active) {
    return (
      <div className="overflow-hidden rounded-xl border border-line bg-bg p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
          <p className="text-sm font-medium text-ink">Kamera aktif</p>
        </div>

        <video
          ref={videoRef}
          playsInline
          muted
          className="aspect-[3/4] max-h-96 w-full rounded-lg border border-line bg-ink object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={capture}
            className="min-h-11 rounded-lg bg-primary px-4 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90"
          >
            Ambil Foto
          </button>

          <button
            type="button"
            onClick={stopCamera}
            className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-bg"
          >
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
      className="flex min-h-44 w-full flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg px-5 py-8 text-center transition-colors hover:border-primary"
    >
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-primary">
        <CameraIcon />
      </span>

      <span className="text-sm font-medium text-ink">Ambil Foto Kehadiran</span>
      <span className="mt-1 text-xs text-muted">
        Aktifkan kamera depan untuk bukti absensi.
      </span>

      <span className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-xs font-medium text-primary-ink">
        Buka Kamera
      </span>
    </button>
  )
}
