import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import {
  isSoundEnabled,
  setSoundEnabled,
  unlockReminderSound,
  playReminderSound,
} from './reminderSound'

export default function ReminderSoundSettings() {
  const [enabled, setEnabled] = useState(isSoundEnabled)
  const [error, setError] = useState('')

  async function toggle() {
    try {
      setError('')

      if (!enabled) {
        await unlockReminderSound()
        await playReminderSound()
      }

      setSoundEnabled(!enabled)
      setEnabled(!enabled)
    } catch {
      setError('Audio is unavailable in this browser.')
    }
  }

  async function test() {
    try {
      setError('')
      await unlockReminderSound()
      await playReminderSound()
    } catch {
      setError('Unable to play notification sound.')
    }
  }

  return (
    <section className="rounded-2xl border border-violet-500/15 bg-[#17181e] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
            {enabled ? <Volume2 size={23} /> : <VolumeX size={23} />}
          </div>

          <div>
            <h3 className="font-semibold">Reminder sounds</h3>
            <p className="mt-1 text-sm text-zinc-400">
              Play a gentle chime when a reminder becomes due.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => void test()}
            className="rounded-xl border border-violet-500/30 px-4 py-2 text-sm text-violet-400 hover:bg-violet-500/10"
          >
            Test sound
          </button>

          <button
            role="switch"
            aria-label="Reminder sounds"
            aria-checked={enabled}
            onClick={() => void toggle()}
            className={`relative h-7 w-12 rounded-full transition ${enabled ? 'bg-violet-600' : 'bg-zinc-700'}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${enabled ? 'left-6' : 'left-1'}`} />
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400">{error}</p>
      )}
    </section>
  )
}
