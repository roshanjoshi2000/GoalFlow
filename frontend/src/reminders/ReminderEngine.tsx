import { playScheduledReminderSound, unlockReminderSound, isSoundEnabled } from './reminderSound'
import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { Bell, X, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { offlineDb } from '../offline/offlineDb'
import type { Reminder } from './reminderTypes'

export default function ReminderEngine() {
  const { user } = useAuth()
  const userId = user?.id
  const [alerts, setAlerts] = useState<Reminder[]>([])

  useEffect(() => {
    setAlerts([])

    if (!userId) return

    let reminders: Reminder[] = []
    let disposed = false
    let checking = false

    async function checkReminders() {
      if (disposed || checking) return

      checking = true

      try {
        const now = new Date()

        const day = now.getDay() || 7

        const time =
          String(now.getHours()).padStart(2, '0') +
          ':' +
          String(now.getMinutes()).padStart(2, '0')

        const date =
          now.getFullYear() + '-' +
          String(now.getMonth() + 1).padStart(2, '0') + '-' +
          String(now.getDate()).padStart(2, '0')

        for (const reminder of reminders) {
          if (
            !reminder.isEnabled ||
            reminder.deletedAt ||
            !reminder.repeatDays.includes(day) ||
            reminder.reminderTime.slice(0, 5) !== time
          ) continue

          const key = `reminder-fired:${reminder.id}:${date}:${time}`

          const claimed = await offlineDb.transaction(
            'rw',
            offlineDb.responses,
            async () => {
              const existing = await offlineDb.responses.get([
                userId,
                key,
              ])

              if (existing) return false

              await offlineDb.responses.put({
                userId: userId!,
                key,
                data: true,
                updatedAt: Date.now(),
              })

              return true
            }
          )

          if (!claimed || disposed) continue

          setAlerts(previous => [...previous, reminder])
          void playScheduledReminderSound().catch(console.warn)

          console.info(
            'GoalFlow reminder triggered:',
            reminder.title
          )

          if (
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              const options = {
                body: reminder.message || 'Time to work towards your goals.',
                icon: '/icon-192.png',
                tag: reminder.id,
              }

              const registration =
                await navigator.serviceWorker?.getRegistration()

              if (registration) {
                await registration.showNotification(
                  reminder.title,
                  options
                )
              } else {
                new Notification(reminder.title, options)
              }
            } catch (error) {
              console.warn('Desktop notification failed', error)
            }
          }
        }
      } catch (error) {
        console.warn('Reminder engine check failed', error)
      } finally {
        checking = false
      }
    }

    const subscription = liveQuery(() =>
      offlineDb.responses.get([userId, '/reminders'])
    ).subscribe({
      next: cached => {
        const data = cached?.data as {
          reminders?: Reminder[]
        } | undefined

        reminders = data?.reminders || []

        void checkReminders()
      },
      error: error => {
        console.warn('Reminder cache unavailable', error)
      },
    })

        const unlockAudio = () => {
      if (isSoundEnabled()) {
        void unlockReminderSound().catch(console.warn)
      }
    }

    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)

    const interval = window.setInterval(
      () => void checkReminders(),
      10000
    )

    const onFocus = () => void checkReminders()

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)

    return () => {
      disposed = true
      subscription.unsubscribe()
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [userId])

  function dismiss(id: string) {
    setAlerts(previous =>
      previous.filter(item => item.id !== id)
    )
  }

  if (!alerts.length) return null

  return (
    <div
      aria-live="polite"
      className="fixed right-4 top-24 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3"
    >
      {alerts.map(reminder => (
        <div
          key={reminder.id}
          className="rounded-2xl border border-violet-500/40 bg-[#1b1728] p-5 text-white shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-violet-500/20 p-3 text-violet-400">
              <Bell size={24} />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                GoalFlow reminder
              </p>

              <h3 className="mt-2 text-lg font-bold">
                {reminder.title}
              </h3>

              <p className="mt-2 text-sm text-zinc-300">
                {reminder.message || 'Time to work towards your goals.'}
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                Scheduled for {reminder.reminderTime.slice(0, 5)}
              </p>
            </div>

            <button
              aria-label="Dismiss reminder"
              onClick={() => dismiss(reminder.id)}
              className="text-zinc-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <Link
            to="/"
            onClick={() => dismiss(reminder.id)}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium hover:bg-violet-500"
          >
            <Target size={17} />
            View my goals
          </Link>
        </div>
      ))}
    </div>
  )
}

