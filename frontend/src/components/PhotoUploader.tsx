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
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        className="hidden"
        onChange={(e) => handleSelect(e.target.files?.[0])}
      />

      {preview ? (
        <img src={preview} alt="Preview" className="w-full max-h-72 object-contain rounded border" />
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed rounded p-8 text-gray-500 hover:bg-gray-50"
        >
          Ambil / pilih foto bukti bekerja
        </button>
      )}

      {preview && (
        <button
          type="button"
          onClick={() => {
            onChange(null)
            if (inputRef.current) inputRef.current.value = ''
          }}
          className="text-sm text-red-600"
        >
          Ganti foto
        </button>
      )}
    </div>
  )
}