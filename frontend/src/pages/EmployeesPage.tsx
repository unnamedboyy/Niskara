import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import DataTable from '../components/DataTable'
import EmployeeForm from '../components/EmployeeForm'
import Layout from '../components/Layout'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import type { Employee, Paginated } from '../types'

export default function EmployeesPage() {
  const [rows, setRows] = useState<Employee[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [limit, setLimit] = useState(25)
  const [status, setStatus] = useState('') 
  const [exporting, setExporting] = useState(false)


  const load = useCallback(async () => {
    try {
      const res = await api.get<Paginated<Employee>>('/employees', {
        params: { search: query || undefined, status: status || undefined, page, limit },
      })
      setRows(res.data.data)
      setTotal(res.data.total)
      setError('')
    } catch {
      setError('Gagal memuat data karyawan')
    }
  }, [query, status, page, limit])

  useEffect(() => {
    load()
  }, [load])

  const openAdd = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (e: Employee) => {
    setEditing(e)
    setModalOpen(true)
  }

  const toggleActive = async (e: Employee) => {
    const action = e.isActive ? 'menonaktifkan' : 'mengaktifkan'
    if (!window.confirm(`Yakin ingin ${action} ${e.fullName}?`)) return
    try {
      await api.patch(`/employees/${e.id}`, { isActive: !e.isActive })
      await load()
    } catch {
      setError('Gagal mengubah status karyawan')
    }
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await api.get('/employees/export', {
        params: { search: query || undefined, status: status || undefined },
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `data-karyawan-${status || 'semua'}.csv`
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Data Karyawan</h2>
        <button onClick={openAdd} className="bg-blue-600 text-white rounded px-4 py-2 text-sm">
          + Tambah Karyawan
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setQuery(search.trim())
        }}
        className="flex gap-2"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, NIK, atau email"
          className="flex-1 border rounded px-3 py-2 bg-white"
        />
        <button className="border rounded px-4 bg-white">Cari</button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">Status:</label>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="border rounded px-3 py-2 bg-white"
        >
          <option value="">Semua</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
        <button
          onClick={exportCsv}
          disabled={exporting}
          className="bg-green-600 text-white rounded px-4 py-2 disabled:opacity-50"
        >
          {exporting ? 'Mengekspor...' : 'Ekspor CSV'}
        </button>
      </div>

      {error && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{error}</div>}

      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { header: 'NIK', render: (r) => r.nik },
          { header: 'Nama', render: (r) => r.fullName },
          { header: 'Email', render: (r) => r.email },
          { header: 'Jabatan', render: (r) => r.position },
          { header: 'Departemen', render: (r) => r.department },
          {
            header: 'Status',
            render: (r) => (
              <span className={r.isActive ? 'text-green-600' : 'text-gray-400'}>
                {r.isActive ? 'Aktif' : 'Nonaktif'}
              </span>
            ),
          },
          {
            header: 'Aksi',
            render: (r) => (
              <div className="flex gap-3">
                <button onClick={() => openEdit(r)} className="text-blue-600">
                  Edit
                </button>
                <button onClick={() => toggleActive(r)} className={r.isActive ? 'text-red-600' : 'text-green-600'}>
                  {r.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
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
      <Modal
        title={editing ? 'Edit Karyawan' : 'Tambah Karyawan'}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      >
        {/* key membuat form di-reset tiap kali modal dibuka untuk data berbeda */}
        <EmployeeForm
          key={editing?.id ?? 'new'}
          employee={editing}
          onSaved={() => {
            setModalOpen(false)
            load()
          }}
        />
      </Modal>
    </Layout>
  )
}