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

  const activeCount = rows.filter((r) => r.isActive).length
  const inactiveCount = rows.length - activeCount

  const filterLabel =
    status === 'active' ? 'Aktif' : status === 'inactive' ? 'Nonaktif' : 'Semua status'

  const fieldClass =
    'min-h-11 rounded-xl border border-line bg-bg px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none'

  return (
    <Layout title="Data Karyawan" subtitle="Kelola akun, status aktif, dan ekspor daftar karyawan.">
      <div className="space-y-6">
        {/* Kartu header & ringkasan ala AttendancePage */}
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                Direktori HRD
              </span>
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">
                {filterLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90"
            >
              + Tambah Karyawan
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Total Terdaftar</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-ink tabular-nums">
                {total}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Aktif (Halaman)</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-success tabular-nums">
                {activeCount}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Nonaktif (Halaman)</p>
              <p className="mt-1.5 font-serif text-3xl font-semibold text-ink tabular-nums">
                {inactiveCount}
              </p>
            </div>
          </div>
        </section>

        {/* Filter & pencarian */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-3">
            <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
              Pencarian & Filter
            </span>
            {query && (
              <span className="rounded-full border border-primary/50 px-3 py-0.5 text-xs text-primary">
                &ldquo;{query}&rdquo;
              </span>
            )}
          </div>

          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setPage(1)
                setQuery(search.trim())
              }}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIK, atau email"
                className={`${fieldClass} flex-1`}
              />
              <button
                type="submit"
                className="min-h-11 rounded-xl border border-line bg-bg px-5 text-sm font-medium text-ink transition-colors hover:border-primary"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <label className="flex items-center gap-2 text-sm text-muted">
                <span>Status:</span>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value)
                    setPage(1)
                  }}
                  className={fieldClass}
                >
                  <option value="">Semua</option>
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </label>

              <button
                type="button"
                onClick={exportCsv}
                disabled={exporting}
                className="min-h-11 rounded-xl border border-line bg-bg px-4 text-sm font-medium text-ink transition-colors hover:border-primary disabled:opacity-50"
              >
                {exporting ? 'Mengekspor...' : 'Ekspor CSV'}
              </button>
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
              Daftar Karyawan
            </span>
            <span className="rounded-full border border-line px-3 py-1 text-xs text-muted tabular-nums">
              {rows.length} data
            </span>
          </div>

          <DataTable
            rows={rows}
            rowKey={(r) => r.id}
            primaryHeader="Nama"
            columns={[
              { header: 'NIK', render: (r) => r.nik, tabular: true },
              { header: 'Nama', render: (r) => r.fullName },
              { header: 'Email', render: (r) => r.email },
              { header: 'Jabatan', render: (r) => r.position },
              { header: 'Departemen', render: (r) => r.department },
              {
                header: 'Status',
                render: (r) => (
                  <span
                    className={[
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                      r.isActive ? 'border-success text-success' : 'border-line text-muted',
                    ].join(' ')}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${r.isActive ? 'bg-success' : 'bg-muted'}`}
                      aria-hidden="true"
                    />
                    {r.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                ),
              },
              {
                header: 'Aksi',
                render: (r) => (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="min-h-11 rounded-lg border border-line bg-bg px-3 text-xs font-medium text-ink transition-colors hover:border-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(r)}
                      className={[
                        'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors hover:bg-bg',
                        r.isActive ? 'border-danger text-danger' : 'border-success text-success',
                      ].join(' ')}
                    >
                      {r.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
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

        <Modal
          title={editing ? 'Edit Karyawan' : 'Tambah Karyawan'}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
        >
          <EmployeeForm
            key={editing?.id ?? 'new'}
            employee={editing}
            onSaved={() => {
              setModalOpen(false)
              load()
            }}
          />
        </Modal>
      </div>
    </Layout>
  )
}