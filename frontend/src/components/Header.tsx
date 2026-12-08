
import { useEffect, useState } from 'react'
import { Bell, Wifi, WifiOff, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Header() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  // Monitor network connection changes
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

  // Format the current date
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <header className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-5 md:px-8">

      {/* Current date */}
      <div>
        <p className="text-xs font-semibold tracking-widest text-violet-400">
          YOUR WORKSPACE
        </p>
        <p className="mt-1 text-sm text-zinc-400">
          {today}
        </p>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-3">

        {/* Network status */}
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

        {/* Notifications shortcut */}
        <Link
          to="/reminders"
          aria-label="Reminders"
          className="rounded-xl border border-white/5 bg-white/5 p-3 text-zinc-400 transition hover:text-white"
        >
          <Bell size={20} />
        </Link>

        {/* Profile shortcut */}
        <Link
          to="/settings"
          aria-label="Profile settings"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-500/15 text-violet-300 transition hover:bg-violet-500/25"
        >
          <UserRound size={20} />
        </Link>

      </div>
    </header>
  )
}
