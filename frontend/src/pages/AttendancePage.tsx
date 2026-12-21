import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import CameraCapture from '../components/CameraCapture'
import ClockDisplay from '../components/ClockDisplay'
import DataTable from '../components/DataTable'
import Layout from '../components/Layout'
import type { Attendance, Paginated } from '../types'
import { formatTime, formatWorkMinutes } from '../utils/format'

interface TodayStatus {
  hasCheckedIn: boolean
  hasCheckedOut: boolean
  attendance: Attendance | null
}

export default function AttendancePage() {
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
    load().catch(() => setError('Gagal memuat data'))
  }, [load])

  const submit = async (kind: 'in' | 'out') => {
    if (!file) {
      setError('Ambil foto terlebih dahulu')
      return
    }
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const form = new FormData()
      form.append('photo', file)
      if (kind === 'in' && note.trim()) form.append('note', note.trim())
      await api.post(kind === 'in' ? '/attendances' : '/attendances/check-out', form)
      setSuccess(kind === 'in' ? 'Clock in berhasil dicatat' : 'Clock out berhasil dicatat')
      setFile(null)
      setNote('')
      await load()
    } catch (err) {
      if (isAxiosError(err) && err.response) {
        const msg = err.response.data?.message
        setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Gagal menyimpan')
      } else {
        setError('Tidak dapat terhubung ke server')
      }
    } finally {
      setLoading(false)
    }
  }

  const att = today?.attendance

  return (
    <Layout title="Absensi WFH">
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <ClockDisplay />

        {error && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{error}</div>}
        {success && <div className="bg-green-50 text-green-700 text-sm rounded p-2">{success}</div>}

        {!today && <p className="text-center text-gray-400">Memuat...</p>}

        {today && !today.hasCheckedIn && (
          <>
            <CameraCapture file={file} onChange={setFile} onError={setError} />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan (opsional)"
              maxLength={255}
              className="w-full border rounded px-3 py-2"
            />
            <button
              onClick={() => submit('in')}
              disabled={loading || !file}
              className="w-full bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-50"
            >
              {loading ? 'Mengirim...' : 'Clock In'}
            </button>
          </>
        )}

        {today && today.hasCheckedIn && !today.hasCheckedOut && att && (
          <>
            <div className="bg-blue-50 text-blue-800 rounded p-3 text-center">
              Clock in pukul <b>{formatTime(att.checkInAt)}</b>. Jangan lupa clock out saat selesai bekerja.
            </div>
            <CameraCapture file={file} onChange={setFile} onError={setError} />
            <button
              onClick={() => submit('out')}
              disabled={loading || !file}
              className="w-full bg-orange-600 text-white rounded py-2 font-medium disabled:opacity-50"
            >
              {loading ? 'Mengirim...' : 'Clock Out'}
            </button>
          </>
        )}

        {today && today.hasCheckedOut && att && (
          <div className="bg-green-50 text-green-800 rounded p-4 text-center space-y-1">
            <div>Masuk: <b>{formatTime(att.checkInAt)}</b> · Pulang: <b>{formatTime(att.checkOutAt)}</b></div>
            <div className="text-lg">Total jam kerja: <b>{formatWorkMinutes(att.workMinutes)}</b></div>
          </div>
        )}
      </div>

      <h2 className="font-semibold">Riwayat Absen</h2>
      <DataTable
        rows={history}
        rowKey={(r) => r.id}
        columns={[
          { header: 'Tanggal', render: (r) => r.attendanceDate },
          { header: 'Masuk', render: (r) => formatTime(r.checkInAt) },
          { header: 'Pulang', render: (r) => formatTime(r.checkOutAt) },
          { header: 'Total Jam', render: (r) => formatWorkMinutes(r.workMinutes) },
          { header: 'Catatan', render: (r) => r.note ?? '-' },
        ]}
      />
    </Layout>
  )
}