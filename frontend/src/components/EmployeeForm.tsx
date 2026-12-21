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

  const input = 'w-full border rounded px-3 py-2'

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{error}</div>}

      <div>
        <label className="block text-sm mb-1">NIK</label>
        <input required maxLength={20} className={input} value={form.nik} onChange={(e) => set('nik', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Nama Lengkap</label>
        <input required maxLength={100} className={input} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Email</label>
        <input
          required
          type="email"
          className={input}
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
        />
        {isEdit && (
          <p className="text-xs text-gray-400 mt-1">
            Mengubah email juga mengubah email untuk login
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm mb-1">No. Telepon</label>
        <input maxLength={20} className={input} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Jabatan</label>
        <input required maxLength={100} className={input} value={form.position} onChange={(e) => set('position', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Departemen</label>
        <input required maxLength={100} className={input} value={form.department} onChange={(e) => set('department', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Tanggal Bergabung</label>
        <input required type="date" className={input} value={form.joinDate} onChange={(e) => set('joinDate', e.target.value)} />
      </div>

      {!isEdit && (
        <div>
          <label className="block text-sm mb-1">Password Awal</label>
          <input
            required
            type="password"
            minLength={6}
            className={input}
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">Minimal 6 karakter, dipakai karyawan untuk login</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-60"
      >
        {loading ? 'Menyimpan...' : 'Simpan'}
      </button>
    </form>
  )
}