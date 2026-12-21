import { useCallback, useEffect, useState } from 'react'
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
    api
      .get<Paginated<Employee>>('/employees', { params: { limit: 100 } })
      .then((res) => setEmployees(res.data.data))
      .catch(() => {})
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await api.get<Paginated<Attendance>>('/attendances', {
        params: {
          date: date || undefined,
          employeeId: employeeId || undefined,
          page,
          limit: limit,
        },
      })
      setRows(res.data.data)
      setTotal(res.data.total)
      setError('')
    } catch {
      setError('Gagal memuat data absensi')
    }
  }, [date, employeeId, page])

  useEffect(() => {
    load()
  }, [load])

  const reset = () => {
    setDate('')
    setEmployeeId('')
    setPage(1)
  }

  const completed = rows.filter((r) => r.workMinutes != null)
  const sumMinutes = completed.reduce((s, r) => s + (r.workMinutes ?? 0), 0)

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

  return (
    <Layout title="Absensi WFH (HRD)">
      <h2 className="font-semibold">Monitoring Absensi</h2>

      <div className="flex flex-wrap gap-2 items-end">
        <div>
          <label className="block text-sm mb-1">Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              setPage(1)
            }}
            className="border rounded px-3 py-2 bg-white"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Karyawan</label>
          <select
            value={employeeId}
            onChange={(e) => {
              setEmployeeId(e.target.value)
              setPage(1)
            }}
            className="border rounded px-3 py-2 bg-white"
          >
            <option value="">Semua karyawan</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName} ({e.nik})
              </option>
            ))}
          </select>
        </div>
        <button onClick={reset} className="border rounded px-4 py-2 bg-white">
          Reset
        </button>

        <button
          onClick={exportCsv}
          disabled={exporting}
          className="bg-green-600 text-white rounded px-4 py-2 disabled:opacity-50"
        >
          {exporting ? 'Mengekspor...' : 'Ekspor CSV'}
        </button>

      </div>


      {error && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{error}</div>}

      <div className="text-sm text-gray-600">
        Halaman ini: {rows.length} data · {completed.length} sudah clock out · total jam kerja{' '}
        <b>{formatWorkMinutes(completed.length ? sumMinutes : 0)}</b>
      </div>

      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { header: 'Tanggal', render: (r) => r.attendanceDate },
          { header: 'NIK', render: (r) => r.nik ?? '-' },
          { header: 'Nama', render: (r) => r.fullName ?? '-' },
          { header: 'Masuk', render: (r) => formatTime(r.checkInAt) },
          { header: 'Pulang', render: (r) => formatTime(r.checkOutAt) },
          {
            header: 'Total Jam',
            render: (r) =>
              r.workMinutes == null ? (
                <span className="text-orange-600">Belum clock out</span>
              ) : (
                formatWorkMinutes(r.workMinutes)
              ),
          },
          { header: 'Catatan', render: (r) => r.note ?? '-' },
          {
            header: 'Foto',
            render: (r) => (
              <button onClick={() => setSelected(r)} className="text-blue-600">
                Lihat
              </button>
            ),
          },
        ]}
      />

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
      <Modal title="Foto Bukti" open={!!selected} onClose={() => setSelected(null)}>
        {selected && (
          <div className="space-y-4">
            <div className="text-sm text-gray-600">
              {selected.fullName} · {selected.attendanceDate}
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">
                Masuk · {formatTime(selected.checkInAt)}
              </div>
              <AuthImage photoPath={selected.photoPath} className="w-full rounded border" />
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">
                Pulang · {formatTime(selected.checkOutAt)}
              </div>
              {selected.checkOutPhotoPath ? (
                <AuthImage
                  photoPath={selected.checkOutPhotoPath}
                  className="w-full rounded border"
                />
              ) : (
                <div className="text-sm text-gray-400">Belum clock out</div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}