import { useState } from 'react'
import type { FormEvent } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import type { Employee } from '../types'

interface Props {
  employee: Employee | null
  onSaved: () => void
}

export default function EmployeeForm({ employee, onSaved }: Props) {
  const isEdit = !!employee
  const [form, setForm] = useState({
    nik: employee?.nik ?? '',
    fullName: employee?.fullName ?? '',
    email: employee?.email ?? '',
    phone: employee?.phone ?? '',
    position: employee?.position ?? '',
    department: employee?.department ?? '',
    joinDate: employee?.joinDate?.slice(0, 10) ?? '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isEdit) {
        await api.patch(`/employees/${employee!.id}`, {
          nik: form.nik,
          fullName: form.fullName,
          email: form.email,
          phone: form.phone || undefined,
          position: form.position,
          department: form.department,
          joinDate: form.joinDate,
        })
      } else {
        await api.post('/employees', {
          ...form,
          phone: form.phone || undefined,
        })
      }
      onSaved()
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

  const input =
    'min-h-11 w-full rounded-lg border border-line bg-bg px-3.5 text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none'

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/40 bg-bg px-3.5 py-2.5 text-sm text-danger sm:col-span-2"
        >
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink">NIK</label>
        <input
          required
          maxLength={20}
          className={`${input} tabular-nums`}
          value={form.nik}
          onChange={(e) => set('nik', e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink">No. Telepon</label>
        <input
          maxLength={20}
          className={`${input} tabular-nums`}
          value={form.phone}
          onChange={(e) => set('phone', e.target.value)}
        />
      </div>

      <div className="space-y-1.5 sm:col-span-2">
        <label className="block text-sm font-medium text-ink">Nama Lengkap</label>
        <input
          required
          maxLength={100}
          className={input}
          value={form.fullName}
          onChange={(e) => set('fullName', e.target.value)}
        />
      </div>

      <div className={`space-y-1.5 ${isEdit ? 'sm:col-span-2' : ''}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label className="block text-sm font-medium text-ink">Email</label>
          {isEdit && (
            <span className="text-xs text-muted">Mengubah email juga mengubah email login</span>
          )}
        </div>
        <input
          required
          type="email"
          className={input}
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
        />
      </div>

      {!isEdit && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label className="block text-sm font-medium text-ink">Password Awal</label>
            <span className="text-xs text-muted">Minimal 6 karakter</span>
          </div>
          <input
            required
            type="password"
            minLength={6}
            className={input}
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink">Jabatan</label>
        <input
          required
          maxLength={100}
          className={input}
          value={form.position}
          onChange={(e) => set('position', e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink">Departemen</label>
        <input
          required
          maxLength={100}
          className={input}
          value={form.department}
          onChange={(e) => set('department', e.target.value)}
        />
      </div>

      <div className={`space-y-1.5 ${isEdit ? 'sm:col-span-2' : ''}`}>
        <label className="block text-sm font-medium text-ink">Tanggal Bergabung</label>
        <input
          required
          type="date"
          className={`${input} tabular-nums`}
          value={form.joinDate}
          onChange={(e) => set('joinDate', e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="min-h-11 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
      >
        {loading ? 'Menyimpan...' : 'Simpan'}
      </button>
    </form>
  )
}