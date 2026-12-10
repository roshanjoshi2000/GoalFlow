import ReminderEngine from '../reminders/ReminderEngine'

import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import BottomNavigation from '../components/BottomNavigation'

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-[#0d0e12] text-zinc-100">

      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        <Sidebar />
      </div>

      <div className="min-h-screen lg:ml-64">

        <Header />

        <main className="mx-auto w-full max-w-[1600px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-8">

          <Outlet />

        </main>

      </div>

      <ReminderEngine />
      <BottomNavigation />

    </div>
  )
}

