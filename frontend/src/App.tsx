import SettingsPage from './settings/SettingsPage'
import IntelligencePage from './intelligence/IntelligencePage'
import RemindersPage from './reminders/RemindersPage'
import FocusPage from './sessions/FocusPage'
import ProgressPage from './progress/ProgressPage'
import PackagesPage from './packages/PackagesPage'
import AuthProvider from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import LoginPage from './auth/LoginPage'
import RegisterPage from './auth/RegisterPage'


import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import AppLayout from './layouts/AppLayout'
import DashboardPage from './dashboard/DashboardPage'
import GoalsPage from './goals/GoalsPage'

function ComingSoon({ title }: { title: string }) {
  return (
    <section className="rounded-3xl border border-white/5 bg-[#17181e] p-8">

      <h1 className="text-3xl font-bold">
        {title}
      </h1>

      <p className="mt-3 text-zinc-400">
        This feature is currently under development.
      </p>

    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter>
<AuthProvider>

      <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>

          <Route index element={<DashboardPage />} />

          <Route
            path="goals"
            element={<GoalsPage />}
          />

          <Route
            path="goals/new"
            element={<GoalsPage />}
          />

          <Route
            path="routine"
            element={<ComingSoon title="My Routine" />}
          />

          <Route
            path="packages"
            element={<PackagesPage />}
          />

          <Route
            path="progress"
            element={<ProgressPage />}
          />

          <Route
            path="insights"
            element={<ComingSoon title="Personal Insights" />}
          />

          <Route
            path="focus"
            element={<FocusPage />}
          />

          <Route
            path="reminders"
            element={<RemindersPage />}
          />

          <Route
            path="intelligence"
            element={<IntelligencePage />}
          />

          <Route
            path="settings"
            element={<SettingsPage />}
          />

          <Route
            path="*"
            element={<ComingSoon title="Page Not Found" />}
          />

        </Route>

      </Routes>

    </AuthProvider>
</BrowserRouter>
  )
}








