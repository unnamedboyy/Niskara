import { useEffect, useRef, useState } from 'react'

interface Props {
  file: File | null
  onChange: (file: File | null) => void
  onError: (msg: string) => void
}

const MAX_SIZE = 5 * 1024 * 1024

export default function PhotoUploader({ file, onChange, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const handleSelect = (f: File | undefined) => {
    if (!f) return
    if (!['image/jpeg', 'image/png'].includes(f.type)) {
      onError('Foto harus berformat JPG atau PNG')
      return
    }
    if (f.size > MAX_SIZE) {
      onError('Ukuran foto maksimal 5 MB')
      return
    }
    onError('')
    onChange(f)
  }

  return (
    <div className="space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        className="hidden"
        onChange={(e) => handleSelect(e.target.files?.[0])}
      />

      {preview ? (
        <img
          src={preview}
          alt="Preview"
          className="max-h-72 w-full rounded-xl border border-line bg-bg object-contain"
        />
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="min-h-11 w-full rounded-xl border border-dashed border-line bg-bg p-8 text-sm text-muted transition-colors hover:border-primary hover:text-ink"
        >
          Ambil atau pilih foto bukti bekerja
        </button>
      )}

      {preview && (
        <button
          type="button"
          onClick={() => {
            onChange(null)
            if (inputRef.current) inputRef.current.value = ''
          }}
          className="min-h-11 rounded-lg border border-danger px-4 text-sm font-medium text-danger transition-colors hover:bg-bg"
        >
          Ganti foto
        </button>
      )}
    </div>
  )
}
