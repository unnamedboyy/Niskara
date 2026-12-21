import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import AttendancePage from './pages/AttendancePage'
import EmployeesPage from './pages/EmployeesPage'
import AttendanceMonitoringPage from './pages/AttendanceMonitoringPage'
import IdleLogout from './components/IdleLogout'
import { useTimeTheme } from './hooks/useTimeTheme'
import ThemePreview from './pages/ThemePreview'

export default function App() {
  useTimeTheme()
  return (
    <BrowserRouter>
      <AuthProvider>
        <IdleLogout />
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/absen"
            element={
              <ProtectedRoute role="EMPLOYEE">
                <AttendancePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hrd/employees"
            element={
              <ProtectedRoute role="HRD">
                <EmployeesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hrd/attendances"
            element={
              <ProtectedRoute role="HRD">
                <AttendanceMonitoringPage />
              </ProtectedRoute>
            }
          />

          {import.meta.env.DEV && <Route path="/tema" element={<ThemePreview />} />}

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}