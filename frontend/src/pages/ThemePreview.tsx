import { THEME_LABEL } from '../theme'
import { useTimeTheme } from '../hooks/useTimeTheme'

const SWATCHES = [
  ['bg', 'bg-bg'],
  ['surface', 'bg-surface'],
  ['ink', 'bg-ink'],
  ['muted', 'bg-muted'],
  ['line', 'bg-line'],
  ['primary', 'bg-primary'],
  ['accent', 'bg-accent'],
  ['danger', 'bg-danger'],
  ['success', 'bg-success'],
  ['warn', 'bg-warn'],
] as const

export default function ThemePreview() {
  const theme = useTimeTheme()

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto max-w-3xl space-y-8 p-6">
        <header className="space-y-1 border-b border-line pb-4">
          <p className="text-sm uppercase tracking-widest text-muted">
            Tema aktif: {THEME_LABEL[theme]}
          </p>
          <h1 className="text-5xl">Niskara</h1>
          <p className="text-muted">
            Tambahkan ?tema=pagi, siang, sore, atau malam pada alamat untuk mencoba tiap tema.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-2xl">Tipografi</h2>
          <p className="font-serif text-6xl tabular-nums">08.45</p>
          <p className="font-serif text-xl italic text-muted">
            Hadir tak harus terlihat di meja yang sama.
          </p>
          <p>
            Teks isi memakai sans-serif. Angka pada tabel{' '}
            <span className="tabular-nums">7 j 30 m</span> rapi sejajar.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">Tombol dan lencana</h2>
          <div className="flex flex-wrap items-center gap-3">
            <button className="min-h-11 rounded-lg bg-primary px-5 font-medium text-primary-ink">
              Clock In
            </button>
            <button className="min-h-11 rounded-lg border border-line bg-surface px-5 font-medium">
              Sekunder
            </button>
            <button className="min-h-11 rounded-lg border border-danger px-5 font-medium text-danger">
              Nonaktifkan
            </button>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full border border-success px-3 py-1 text-success">Aktif</span>
            <span className="rounded-full border border-line px-3 py-1 text-muted">Nonaktif</span>
            <span className="rounded-full border border-warn px-3 py-1 text-warn">Belum clock out</span>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">Kartu dan form</h2>
          <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <label className="block text-sm text-muted">Email</label>
            <input
              className="min-h-11 w-full rounded-lg border border-line bg-bg px-3"
              placeholder="nama@perusahaan.com"
            />
            <p className="text-sm text-danger">Contoh pesan galat.</p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">Palet</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {SWATCHES.map(([name, cls]) => (
              <div key={name} className="space-y-1">
                <div className={`h-14 rounded-lg border border-line ${cls}`} />
                <p className="text-xs text-muted">{name}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}