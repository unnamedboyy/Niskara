import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import type { Role } from '../types'

interface Props {
  role: Role
  children: ReactNode
}

export default function ProtectedRoute({ role, children }: Props) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" replace />

  if (user.role !== role) {
    return <Navigate to={user.role === 'HRD' ? '/hrd/employees' : '/absen'} replace />
  }

  return <>{children}</>
}