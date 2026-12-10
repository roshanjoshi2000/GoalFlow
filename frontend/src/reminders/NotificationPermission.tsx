import { useState } from 'react'
import { BellRing } from 'lucide-react'

export default function NotificationPermission() {
  const supported = 'Notification' in window

  const [permission, setPermission] = useState(
    supported ? Notification.permission : 'unsupported'
  )

  async function enable() {
    if (!supported) return

    try {
      const result = await Notification.requestPermission()
      setPermission(result)
    } catch (error) {
      console.warn('Notification permission failed', error)
    }
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-500/15 bg-[#17181e] p-5">
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
          <BellRing size={23} />
        </div>

        <div>
          <h3 className="font-semibold">
            Desktop notifications
          </h3>

          <p className="mt-1 text-sm text-zinc-400">
            {permission === 'granted'
              ? 'Desktop notifications are enabled.'
              : permission === 'denied'
              ? 'Notifications are blocked. Change your browser site permissions.'
              : permission === 'unsupported'
              ? 'Desktop notifications are unavailable in this browser.'
              : 'Receive additional alerts while GoalFlow is running.'}
          </p>
        </div>
      </div>

      {permission === 'default' && (
        <button
          onClick={() => void enable()}
          className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium hover:bg-violet-500"
        >
          Enable notifications
        </button>
      )}

      {permission === 'granted' && (
        <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
          Enabled
        </span>
      )}
    </section>
  )
}
