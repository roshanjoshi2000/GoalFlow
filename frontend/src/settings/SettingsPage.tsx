import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  UserRound,
  Bell,
  Database,
  Wifi,
  WifiOff,
  RefreshCw,
  Download,
  ShieldCheck,
  Palette,
  Target,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import NotificationPermission from '../reminders/NotificationPermission'
import ReminderSoundSettings from '../reminders/ReminderSoundSettings'
import { offlineDb } from '../offline/offlineDb'
import type { SyncOperation } from '../offline/offlineDb'
import { synchroniseOfflineData } from '../offline/offlineSync'
import { prepareOfflineData } from '../offline/offlineRequest'

const panel = 'rounded-3xl border border-white/5 bg-[#17181e] p-6'

export default function SettingsPage() {
  const { user, token, logout } = useAuth()

  const [online, setOnline] = useState(navigator.onLine)
  const [syncing, setSyncing] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const pending = useLiveQuery<SyncOperation[]>(
    () => user
      ? offlineDb.syncQueue.where('userId').equals(user.id).toArray()
      : Promise.resolve([]),
    [user?.id]
  )

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)

    window.addEventListener('online', update)
    window.addEventListener('offline', update)

    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  async function syncNow() {
    if (!token || !online || !user) return

    setSyncing(true)
    setMessage('')
    setError('')

    try {
      await synchroniseOfflineData(token)
      await prepareOfflineData(token)

      const remaining = await offlineDb.syncQueue
        .where('userId')
        .equals(user.id)
        .count()

      setMessage(
        remaining === 0
          ? 'Your data is synchronised successfully.'
          : `${remaining} changes are still awaiting synchronisation.`
      )
    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : 'Synchronisation failed. Your local changes are preserved.')
    } finally {
      setSyncing(false)
    }
  }

  async function exportData() {
    if (!user) return

    setExporting(true)
    setMessage('')
    setError('')

    try {
      const snapshot = await offlineDb.transaction(
        'r',
        offlineDb.responses,
        offlineDb.syncQueue,
        async () => {
          const [goals, activities, reminders, packages, operations] =
            await Promise.all([
              offlineDb.responses.get([user.id, '/goals']),
              offlineDb.responses.get([user.id, '/activities']),
              offlineDb.responses.get([user.id, '/reminders']),
              offlineDb.responses.get([user.id, '/packages']),
              offlineDb.syncQueue.where('userId').equals(user.id).toArray(),
            ])

          return {
            goals: goals?.data ?? null,
            activities: activities?.data ?? null,
            reminders: reminders?.data ?? null,
            packages: packages?.data ?? null,
            pendingChanges: operations,
          }
        }
      )

      const data = {
        application: 'GoalFlow',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        account: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
        },
        ...snapshot,
      }

      const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: 'application/json' }
      )

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `goalflow-backup-${new Date().toISOString().slice(0, 10)}.json`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(url), 1000)

      setMessage('Your locally available data has been exported.')
    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : 'Unable to export your data.')
    } finally {
      setExporting(false)
    }
  }

  function signOut() {
    if (pending === undefined) {
      setError('Checking local changes. Please try again.')
      return
    }

    if (pending.length > 0) {
      setError('You have unsynchronised changes. Synchronise them before signing out.')
      return
    }

    logout()
  }

  return (
    <div className="space-y-6">

      <header>
        <p className="mb-2 text-xs font-semibold tracking-widest text-violet-400">
          PERSONALISE YOUR EXPERIENCE
        </p>

        <h1 className="text-3xl font-bold">Settings</h1>

        <p className="mt-2 text-zinc-400">
          Make GoalFlow work your way.
        </p>
      </header>

      {message && (
        <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <section className={panel}>
        <div className="mb-6 flex items-center gap-3">
          <UserRound className="text-violet-400" />
          <h2 className="text-xl font-bold">Your account</h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-2xl font-bold text-violet-400">
            {user?.fullName.charAt(0).toUpperCase() || 'G'}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold">{user?.fullName}</h3>
            <p className="mt-1 break-all text-sm text-zinc-400">
              {user?.email}
            </p>
          </div>

          <span className="rounded-full bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-400">
            Signed in
          </span>
        </div>
      </section>

      <section className={panel}>
        <div className="mb-5 flex items-center gap-3">
          <Palette className="text-violet-400" />
          <h2 className="text-xl font-bold">Appearance</h2>
        </div>

        <div className="max-w-xs rounded-2xl border border-violet-500/40 bg-[#0d0e12] p-4">
          <div className="flex h-24 gap-2 rounded-xl bg-[#111218] p-3">
            <div className="w-1/4 rounded-lg bg-[#242035]" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-3 rounded bg-violet-600/70" />
              <div className="flex-1 rounded-lg bg-[#22232b]" />
              <div className="h-3 rounded bg-[#292a32]" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="font-medium">Signature dark</span>
            <span className="text-xs text-violet-400">Active</span>
          </div>
        </div>

        <p className="mt-4 text-sm text-zinc-500">
          A focused, distraction-free workspace.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-3 px-1">
          <Bell className="text-violet-400" />
          <h2 className="text-xl font-bold">Notifications and sound</h2>
        </div>

        <NotificationPermission />
        <ReminderSoundSettings />

        <p className="px-1 text-xs leading-relaxed text-zinc-500">
          Scheduled reminders require GoalFlow to remain running.
          Browser permissions and background restrictions may affect delivery.
        </p>
      </section>

      <section className={panel}>
        <div className="mb-6 flex items-center gap-3">
          <Database className="text-violet-400" />
          <h2 className="text-xl font-bold">Offline storage and sync</h2>
        </div>

        <div className="divide-y divide-white/5">

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">Connection status</p>
              <p className="mt-1 text-xs text-zinc-500">Browser network status</p>
            </div>

            <span className={`flex items-center gap-2 text-sm ${online ? 'text-emerald-400' : 'text-amber-400'}`}>
              {online ? <Wifi size={18} /> : <WifiOff size={18} />}
              {online ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">Pending changes</p>
              <p className="mt-1 text-xs text-zinc-500">
                Local operations awaiting server synchronisation
              </p>
            </div>

            <span className="text-xl font-bold text-violet-400">
              {pending?.length ?? '...'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">Local storage</p>
              <p className="mt-1 text-xs text-zinc-500">IndexedDB offline database</p>
            </div>

            <span className="text-sm text-zinc-400">IndexedDB</span>
          </div>

        </div>

        {pending?.some(operation => operation.lastError) && (
          <div className="mb-4 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-400">
            Some changes could not be synchronised.
            {pending.find(operation => operation.lastError)?.lastError}
          </div>
        )}

        <button
          disabled={!online || syncing}
          onClick={() => void syncNow()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-medium hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Synchronising...' : 'Synchronise now'}
        </button>

        <p className="mt-3 text-xs text-zinc-500">
          Offline changes are preserved locally until they can be sent to the server.
        </p>
      </section>

      <section className={panel}>
        <div className="mb-5 flex items-center gap-3">
          <ShieldCheck className="text-violet-400" />
          <h2 className="text-xl font-bold">Data and privacy</h2>
        </div>

        <p className="leading-relaxed text-zinc-400">
          Export a copy of your locally available goals, activities,
          reminders and pending changes. Your authentication token
          and password are not included.
        </p>

        <button
          disabled={exporting}
          onClick={() => void exportData()}
          className="mt-5 flex items-center gap-2 rounded-xl border border-violet-500/30 px-5 py-3 text-sm font-medium text-violet-400 hover:bg-violet-500/10 disabled:opacity-50"
        >
          <Download size={18} />
          {exporting ? 'Exporting...' : 'Export my data'}
        </button>

        <p className="mt-3 text-xs text-zinc-500">
          JSON format. Keep exported personal data somewhere secure.
        </p>
      </section>

      <section className={panel}>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-violet-500/15 p-4 text-violet-400">
            <Target size={30} />
          </div>

          <div>
            <h2 className="text-2xl font-bold">
              goalflow<span className="text-violet-400">.</span>
            </h2>
            <p className="text-xs text-zinc-500">Version 1.0.0</p>
          </div>
        </div>

        <p className="mt-6 font-medium text-violet-300">
          Rooted in timeless principles. Powered by modern technology.
        </p>

        <p className="mt-3 leading-relaxed text-zinc-400">
          GoalFlow is a personalised, offline-first progressive web
          application designed to support discipline, accountability
          and meaningful personal growth.
        </p>

        <div className="mt-6 border-t border-white/5 pt-5">
          <p className="text-sm font-semibold text-violet-300">
            Our inspiration
          </p>

          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Inspired by ISKCON's Sadhana Chart and its principles
            of consistent practice, self-reflection and accountability.
            GoalFlow is an independent application and is not officially
            affiliated with or endorsed by ISKCON.
          </p>
        </div>
      </section>

      <button
        onClick={signOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/20 bg-red-500/5 px-5 py-4 font-medium text-red-400 hover:bg-red-500/10"
      >
        <LogOut size={19} />
        Sign out
      </button>

      <p className="pb-4 text-center text-xs text-zinc-600">
        Discipline. Accountability. Growth.
      </p>

    </div>
  )
}

