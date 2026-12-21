export type Role = 'HRD' | 'EMPLOYEE'

export interface AuthUser {
  id: number
  email: string
  role: Role
  employeeId: number | null
}

export interface Employee {
  id: number
  nik: string
  fullName: string
  email: string
  phone: string | null
  position: string
  department: string
  joinDate: string
  isActive: boolean
}

export interface Attendance {
  id: number
  employeeId: number
  attendanceDate: string
  checkInAt: string
  checkOutAt: string | null
  workMinutes: number | null
  photoPath: string
  checkOutPhotoPath?: string | null
  note: string | null
  nik?: string | null
  fullName?: string | null
}

export interface Paginated<T> {
  data: T[]
  total: number
  page: number
  limit: number
}