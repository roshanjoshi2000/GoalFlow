import { useEffect, useState, useRef } from 'react'
import {
  Bell,
  Wifi,
  WifiOff,
  UserRound,
  Settings,
  LogOut,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export default function Header() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [menuOpen, setMenuOpen] = useState(false)

  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  function handleLogout() {
    setMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <header className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-5 md:px-8">

      <div>
        <p className="text-xs font-semibold tracking-widest text-violet-400">
          YOUR WORKSPACE
        </p>

        <p className="mt-1 text-sm text-zinc-400">
          {today}
        </p>
      </div>

      <div className="flex items-center gap-3">

        <div
          role="status"
          className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium ${
            isOnline
              ? 'bg-emerald-500/10 text-emerald-400'
              : 'bg-amber-500/10 text-amber-400'
          }`}
        >
          {isOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
          {isOnline ? 'Online' : 'Offline'}
        </div>

        <Link
          to="/reminders"
          aria-label="Reminders"
          className="rounded-xl border border-white/5 bg-white/5 p-3 text-zinc-400 transition hover:text-white"
        >
          <Bell size={20} />
        </Link>

        <div className="relative" ref={menuRef}>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Open account menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-violet-500/15 font-semibold text-violet-300 transition hover:bg-violet-500/25"
          >
            {user?.fullName
              ? user.fullName.charAt(0).toUpperCase()
              : <UserRound size={20} />}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-2xl border border-white/10 bg-[#1b1c24] shadow-2xl">

              <div className="border-b border-white/5 p-4">

                <p className="text-xs font-medium text-violet-400">
                  YOUR ACCOUNT
                </p>

                <p className="mt-2 truncate font-semibold text-white">
                  {user?.fullName || 'Sadhana User'}
                </p>

                <p className="mt-1 truncate text-xs text-zinc-400">
                  {user?.email}
                </p>

              </div>

              <div className="space-y-1 p-2">

                <Link
                  to="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                >
                  <Settings size={18} />
                  Account settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-red-400 transition hover:bg-red-500/10"
                >
                  <LogOut size={18} />
                  Sign out
                </button>

              </div>

            </div>
          )}

        </div>

      </div>

    </header>
  )
}

