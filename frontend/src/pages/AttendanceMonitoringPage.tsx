import { useEffect, useState } from 'react'
import api from '../api/client'
import AuthImage from '../components/AuthImage'
import DataTable from '../components/DataTable'
import Layout from '../components/Layout'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import type { Attendance, Employee, Paginated } from '../types'
import { formatTime, formatWorkMinutes } from '../utils/format'

export default function AttendanceMonitoringPage() {
  const [rows, setRows] = useState<Attendance[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [date, setDate] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [employees, setEmployees] = useState<Employee[]>([])
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Attendance | null>(null)
  const [limit, setLimit] = useState(25)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get<Paginated<Employee>>('/employees', { params: { limit: 100 } })
      .then((res) => {
        if (active) setEmployees(res.data.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    api
      .get<Paginated<Attendance>>('/attendances', {
        params: {
          date: date || undefined,
          employeeId: employeeId || undefined,
          page,
          limit,
        },
      })
      .then((res) => {
        if (!active) return
        setRows(res.data.data)
        setTotal(res.data.total)
        setError('')
      })
      .catch(() => {
        if (active) setError('Gagal memuat data absensi')
      })
    return () => {
      active = false
    }
  }, [date, employeeId, page, limit])

  const reset = () => {
    setDate('')
    setEmployeeId('')
    setPage(1)
  }

  const completed = rows.filter((r) => r.workMinutes != null)
  const sumMinutes = completed.reduce((s, r) => s + (r.workMinutes ?? 0), 0)
  const activeFilterCount = (date ? 1 : 0) + (employeeId ? 1 : 0)

  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await api.get('/attendances/export', {
        params: { date: date || undefined, employeeId: employeeId || undefined },
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `rekap-absensi-${date || 'semua'}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Gagal mengekspor CSV')
    } finally {
      setExporting(false)
    }
  }

  const fieldClass =
    'min-h-11 rounded-xl border border-line bg-bg px-3.5 text-sm text-ink focus:border-primary focus:outline-none'

  return (
    <Layout
      title="Monitoring Absensi"
      subtitle="Pantau jam masuk, pulang, durasi kerja, dan foto bukti karyawan."
    >
      <div className="space-y-6">
        {/* Kartu utama filter & ringkasan ala AttendancePage */}
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
              Rekap Kehadiran
            </span>
            <span
              className={[
                'rounded-full border px-3 py-1 text-xs font-medium',
                activeFilterCount > 0 ? 'border-primary text-primary' : 'border-line text-muted',
              ].join(' ')}
            >
              {activeFilterCount > 0 ? `${activeFilterCount} filter aktif` : 'Semua data'}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label htmlFor="filter-date" className="block text-sm font-medium text-ink">
                Tanggal
              </label>
              <input
                id="filter-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setPage(1)
                }}
                className={`${fieldClass} tabular-nums`}
              />
            </div>

            <div className="min-w-52 flex-1 space-y-1.5">
              <label htmlFor="filter-employee" className="block text-sm font-medium text-ink">
                Karyawan
              </label>
              <select
                id="filter-employee"
                value={employeeId}
                onChange={(e) => {
                  setEmployeeId(e.target.value)
                  setPage(1)
                }}
                className={`${fieldClass} w-full`}
              >
                <option value="">Semua karyawan</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName} ({e.nik})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={reset}
              className="min-h-11 rounded-xl border border-line bg-bg px-4 text-sm font-medium text-ink transition-colors hover:border-primary"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={exportCsv}
              disabled={exporting}
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {exporting ? 'Mengekspor...' : 'Ekspor CSV'}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-5 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Data Halaman</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-ink tabular-nums">
                {rows.length}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Sudah Clock Out</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-ink tabular-nums">
                {completed.length}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Total Jam Kerja</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-ink tabular-nums">
                {formatWorkMinutes(completed.length ? sumMinutes : 0)}
              </p>
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/40 bg-surface px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
              Log Kehadiran
            </span>
            <span className="rounded-full border border-line px-3 py-1 text-xs text-muted tabular-nums">
              {total} data
            </span>
          </div>

          <DataTable
            rows={rows}
            rowKey={(r) => r.id}
            primaryHeader="Nama"
            columns={[
              { header: 'Tanggal', render: (r) => r.attendanceDate, tabular: true },
              { header: 'NIK', render: (r) => r.nik ?? '-', tabular: true },
              { header: 'Nama', render: (r) => r.fullName ?? '-' },
              { header: 'Masuk', render: (r) => formatTime(r.checkInAt), tabular: true },
              { header: 'Pulang', render: (r) => formatTime(r.checkOutAt), tabular: true },
              {
                header: 'Total Jam',
                tabular: true,
                render: (r) =>
                  r.workMinutes == null ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-warn px-2.5 py-0.5 text-xs font-medium text-warn">
                      <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />
                      Belum clock out
                    </span>
                  ) : (
                    formatWorkMinutes(r.workMinutes)
                  ),
              },
              { header: 'Catatan', render: (r) => r.note ?? '-' },
              {
                header: 'Foto',
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => setSelected(r)}
                    className="min-h-11 rounded-lg border border-line bg-bg px-3 text-xs font-medium text-primary transition-colors hover:border-primary"
                  >
                    Lihat
                  </button>
                ),
              },
            ]}
          />
        </section>

        <div className="rounded-2xl border border-line bg-surface px-4 py-3">
          <Pagination
            page={page}
            limit={limit}
            total={total}
            onChange={setPage}
            onLimitChange={(l) => {
              setLimit(l)
              setPage(1)
            }}
          />
        </div>

        <Modal title="Foto Bukti" open={!!selected} onClose={() => setSelected(null)}>
          {selected && (
            <div className="space-y-4">
              <div className="border-b border-line pb-2 text-sm text-muted tabular-nums">
                <span className="font-medium text-ink">{selected.fullName}</span> ·{' '}
                {selected.attendanceDate}
              </div>

              <div className="space-y-1.5">
                <div className="text-sm font-medium text-ink tabular-nums">
                  Masuk · {formatTime(selected.checkInAt)}
                </div>
                <AuthImage
                  photoPath={selected.photoPath}
                  className="w-full rounded-lg border border-line"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-sm font-medium text-ink tabular-nums">
                  Pulang · {formatTime(selected.checkOutAt)}
                </div>
                {selected.checkOutPhotoPath ? (
                  <AuthImage
                    photoPath={selected.checkOutPhotoPath}
                    className="w-full rounded-lg border border-line"
                  />
                ) : (
                  <div className="rounded-lg border border-line bg-bg px-3.5 py-2.5 text-sm text-muted">
                    Belum clock out
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      </div>
    </Layout>
  )
}