import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import CameraCapture from '../components/CameraCapture'
import ClockDisplay from '../components/ClockDisplay'
import Layout from '../components/Layout'
import { useTimeTheme } from '../hooks/useTimeTheme'
import { THEME_LABEL } from '../theme'
import type { Attendance, Paginated } from '../types'
import { formatTime, formatWorkMinutes } from '../utils/format'

interface TodayStatus {
  hasCheckedIn: boolean
  hasCheckedOut: boolean
  attendance: Attendance | null
}

export default function AttendancePage() {
  const theme = useTimeTheme()
  const [today, setToday] = useState<TodayStatus | null>(null)
  const [history, setHistory] = useState<Attendance[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    const [t, mine] = await Promise.all([
      api.get<TodayStatus>('/attendances/today'),
      api.get<Paginated<Attendance>>('/attendances/me'),
    ])

    setToday(t.data)
    setHistory(mine.data.data)
  }, [])

  useEffect(() => {
    load().catch(() => setError('Gagal memuat data absensi. Silakan coba kembali.'))
  }, [load])

  const submit = async (kind: 'in' | 'out') => {
    if (!file) {
      setError('Ambil foto terlebih dahulu.')
      return
    }

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const form = new FormData()
      form.append('photo', file)

      if (kind === 'in' && note.trim()) {
        form.append('note', note.trim())
      }

      await api.post(
        kind === 'in' ? '/attendances' : '/attendances/check-out',
        form,
      )

      setSuccess(
        kind === 'in'
          ? 'Clock in berhasil dicatat.'
          : 'Clock out berhasil dicatat.',
      )

      setFile(null)
      setNote('')
      await load()
    } catch (err) {
      if (isAxiosError(err) && err.response) {
        const msg = err.response.data?.message
        setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Gagal menyimpan absensi.')
      } else {
        setError('Tidak dapat terhubung ke server.')
      }
    } finally {
      setLoading(false)
    }
  }

  const att = today?.attendance

  const statusLabel = !today
    ? 'Memuat status'
    : !today.hasCheckedIn
      ? 'Belum clock in'
      : !today.hasCheckedOut
        ? 'Belum clock out'
        : 'Selesai'

  const statusClass = !today
    ? 'border-line text-muted'
    : !today.hasCheckedIn
      ? 'border-line text-muted'
      : !today.hasCheckedOut
        ? 'border-warn text-warn'
        : 'border-success text-success'

  return (
    <Layout title=" " subtitle=" ">
      <div className="space-y-6">
        {/* Kartu utama jam & status */}
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted">
              Tema {THEME_LABEL[theme]}
            </span>
            <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusClass}`}>
              {statusLabel}
            </span>
          </div>

          <div className="py-7">
            <ClockDisplay />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-line pt-5">
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Masuk</p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-ink tabular-nums">
                {att?.checkInAt ? formatTime(att.checkInAt) : '--:--'}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {today?.hasCheckedIn ? 'Tercatat' : 'Belum tercatat'}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Pulang</p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-ink tabular-nums">
                {att?.checkOutAt ? formatTime(att.checkOutAt) : '--:--'}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {today?.hasCheckedOut ? 'Tercatat' : 'Belum tercatat'}
              </p>
            </div>
          </div>
        </section>

        {/* Notifikasi */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/40 bg-surface px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-success/40 bg-surface px-4 py-3 text-sm text-success"
          >
            {success}
          </div>
        )}

        {/* Aksi clock in / clock out */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <div className="mb-5 border-b border-line pb-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Aksi Hari Ini</p>
            <h2 className="mt-1 text-2xl font-semibold text-ink">
              {today && !today.hasCheckedIn
                ? 'Mulai aktivitas'
                : today && !today.hasCheckedOut
                  ? 'Selesaikan aktivitas'
                  : today
                    ? 'Ringkasan hari ini'
                    : 'Menyiapkan absensi'}
            </h2>
          </div>

          {!today && (
            <div className="rounded-xl border border-line bg-bg p-8 text-center text-sm text-muted">
              Memuat data absensi...
            </div>
          )}

          {today && !today.hasCheckedIn && (
            <div className="space-y-4">
              <CameraCapture file={file} onChange={setFile} onError={setError} />

              <div className="space-y-1.5">
                <label htmlFor="attendance-note" className="block text-sm font-medium text-ink">
                  Catatan aktivitas <span className="font-normal text-muted">(opsional)</span>
                </label>
                <textarea
                  id="attendance-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Fokus penyelesaian fitur backend"
                  maxLength={255}
                  rows={3}
                  className="w-full rounded-xl border border-line bg-bg px-3.5 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => submit('in')}
                disabled={loading || !file}
                className="min-h-12 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Mengirim...' : 'Clock In'}
              </button>
            </div>
          )}

          {today && today.hasCheckedIn && !today.hasCheckedOut && (
            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-bg p-4 text-sm">
                <p className="font-medium text-ink">Sudah clock in pukul {formatTime(att?.checkInAt)}</p>
                <p className="mt-1 text-muted">
                  Ambil foto bukti terbaru untuk mencatat waktu pulang.
                </p>
              </div>

              <CameraCapture file={file} onChange={setFile} onError={setError} />

              <button
                type="button"
                onClick={() => submit('out')}
                disabled={loading || !file}
                className="min-h-12 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Mengirim...' : 'Clock Out'}
              </button>
            </div>
          )}

          {today && today.hasCheckedOut && att && (
            <div className="rounded-xl border border-line bg-bg p-6 text-center">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Total Jam Kerja</p>
              <p className="mt-2 font-serif text-5xl font-semibold text-ink tabular-nums">
                {formatWorkMinutes(att.workMinutes)}
              </p>
              <p className="mt-3 text-sm text-muted">
                Absensi hari ini sudah lengkap.
              </p>
            </div>
          )}
        </section>

        {/* Riwayat absensi */}
        <section id="riwayat" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Riwayat</p>
              <h2 className="mt-1 text-2xl font-semibold text-ink">Catatan Kehadiran</h2>
            </div>
            <span className="rounded-full border border-line px-3 py-1 text-xs text-muted tabular-nums">
              {history.length} data
            </span>
          </div>

          {history.length === 0 ? (
            <div className="rounded-xl border border-line bg-bg px-4 py-8 text-center text-sm text-muted">
              Belum ada riwayat absensi.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {history.map((item) => (
                <article key={item.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-serif text-base font-semibold text-ink">
                      {new Date(`${item.attendanceDate}T00:00:00`).toLocaleDateString('id-ID', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <span className="text-sm font-medium text-primary tabular-nums">
                      {formatWorkMinutes(item.workMinutes)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted tabular-nums">
                    <span>Masuk: {formatTime(item.checkInAt)}</span>
                    <span>Pulang: {formatTime(item.checkOutAt)}</span>
                  </div>

                  {item.note && <p className="text-xs text-muted">Catatan: {item.note}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  )
}
