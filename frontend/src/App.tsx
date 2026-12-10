import { lazy, Suspense } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import AuthProvider from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import AppLayout from './layouts/AppLayout'

const LoginPage = lazy(() => import('./auth/LoginPage'))
const RegisterPage = lazy(() => import('./auth/RegisterPage'))
const DashboardPage = lazy(() => import('./dashboard/DashboardPage'))
const GoalsPage = lazy(() => import('./goals/GoalsPage'))
const PackagesPage = lazy(() => import('./packages/PackagesPage'))
const ProgressPage = lazy(() => import('./progress/ProgressPage'))
const FocusPage = lazy(() => import('./sessions/FocusPage'))
const RemindersPage = lazy(() => import('./reminders/RemindersPage'))
const IntelligencePage = lazy(() => import('./intelligence/IntelligencePage'))
const SettingsPage = lazy(() => import('./settings/SettingsPage'))

function LoadingPage() {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />

      <p className="text-sm text-zinc-400">
        Loading your workspace...
      </p>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingPage />}>
          <Routes>

            <Route path="/login" element={<LoginPage />} />

            <Route path="/register" element={<RegisterPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >

              <Route index element={<DashboardPage />} />

              <Route path="goals" element={<GoalsPage />} />

              <Route path="goals/new" element={<GoalsPage />} />

              <Route path="packages" element={<PackagesPage />} />

              <Route path="progress" element={<ProgressPage />} />

              <Route path="focus" element={<FocusPage />} />

              <Route path="reminders" element={<RemindersPage />} />

              <Route
                path="intelligence"
                element={<IntelligencePage />}
              />

              <Route path="settings" element={<SettingsPage />} />

              <Route
                path="routine"
                element={<Navigate to="/goals" replace />}
              />

              <Route
                path="insights"
                element={<Navigate to="/intelligence" replace />}
              />

              <Route
                path="*"
                element={<Navigate to="/" replace />}
              />

            </Route>

          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
