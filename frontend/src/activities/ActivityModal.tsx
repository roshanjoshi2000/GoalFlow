import { localDate } from './dateUtils'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { X, Target, Loader2 } from 'lucide-react'

import type {
  Activity,
  GoalProgress,
} from './activityTypes'

interface Props {
  goal: GoalProgress
  activity?: Activity
  busy: boolean
  onClose: () => void
  onSave: (value: number, notes: string | null, activityDate: string) => Promise<void>
}

export default function ActivityModal({
  goal,
  activity,
  busy,
  onClose,
  onSave,
}: Props) {
  const completion = goal.trackingType === 'completion'

  const [value, setValue] = useState(
    String(activity?.value ?? (
      completion ? 1 :
      goal.trackingType === 'duration' ? 30 : 1
    ))
  )

  const [notes, setNotes] = useState(activity?.notes ?? '')
  const [activityDate, setActivityDate] = useState(
    activity?.activityDate ?? localDate()
  )

  const [error, setError] = useState('')

  const presets =
    goal.trackingType === 'duration' &&
    /^(min|mins|minute|minutes)$/i.test(goal.unit || '')
      ? [15, 30, 45, 60]
      : goal.trackingType === 'quantity'
        ? [0.25, 0.5, 1, 2]
        : [1, 2, 5, 10]

  const amount = Number(value)

  const projected = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (goal.achieved - (activity?.value ?? 0) +
          (Number.isFinite(amount) ? amount : 0)) /
        goal.target * 100
      )
    )
  )

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) onClose()
    }

    window.addEventListener('keydown', handleKey)

    return () => window.removeEventListener('keydown', handleKey)
  }, [busy, onClose])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (
      !Number.isFinite(amount) ||
      amount < 0.01 ||
      amount > 9999999999.99 ||
      Number(amount.toFixed(2)) !== amount
    ) {
      setError('Enter a positive value with up to two decimal places.')
      return
    }

    try {
      await onSave(completion ? 1 : amount, notes.trim() || null, activityDate)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save activity'
      )
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#191a22] p-6 shadow-2xl"
        onClick={event => event.stopPropagation()}
      >
        <div className="mb-6 flex items-start gap-3">
          <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
            <Target size={24} />
          </div>

          <div className="flex-1">
            <h2 id="activity-modal-title" className="text-xl font-bold">
              {activity ? 'Edit activity' : 'Log activity'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {goal.title}
            </p>
          </div>

          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-zinc-300">
            Activity date
          </span>

          <input
            type="date"
            required
            max={localDate()}
            value={activityDate}
            disabled={busy}
            onChange={event => setActivityDate(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#111218] px-4 py-3 text-sm text-white [color-scheme:dark]"
          />

          <span className="block text-xs text-zinc-500">
            Record an achievement from today or a previous date.
          </span>
        </label>

          {!completion && (
            <div>
              <label htmlFor="activity-value" className="text-sm font-medium">
                Amount {goal.unit ? `(${goal.unit})` : ''}
              </label>

              <input
                id="activity-value"
                type="number"
                min="0.01"
                max="9999999999.99"
                step="0.01"
                required
                autoFocus
                value={value}
                onChange={event => setValue(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#111218] p-4 text-xl outline-none focus:border-violet-500"
              />

              <div className="mt-3 grid grid-cols-4 gap-2">
                {presets.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setValue(String(preset))}
                    className={`rounded-lg border px-2 py-2 text-sm ${
                      Number(value) === preset
                        ? 'border-violet-500 bg-violet-500/20 text-violet-300'
                        : 'border-white/10 text-zinc-400 hover:bg-white/5'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="activity-notes" className="text-sm font-medium">
              Notes (optional)
            </label>

            <textarea
              id="activity-notes"
              value={notes}
              maxLength={2000}
              rows={3}
              onChange={event => setNotes(event.target.value)}
              placeholder="What did you accomplish?"
              className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-[#111218] p-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="rounded-xl bg-violet-500/10 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">Projected progress</span>
              <span className="font-semibold text-violet-300">
                {projected}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-violet-400 transition-all"
                style={{ width: `${projected}%` }}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {busy && <Loader2 size={18} className="animate-spin" />}
            {activity ? 'Save changes' : 'Record achievement'}
          </button>
        </form>
      </section>
    </div>
  )
}

