import ReminderSoundSettings from './ReminderSoundSettings'
import NotificationPermission from './NotificationPermission'
import { useEffect, useState } from 'react'
import { Bell, Plus, Clock, Pencil, Trash2, X, CalendarDays, Target } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { goalApi } from '../goals/goalApi'
import type { Goal } from '../goals/goalTypes'
import { reminderApi } from './reminderApi'
import { weekdays } from './reminderTypes'
import type { Reminder, ReminderInput } from './reminderTypes'

const emptyForm: ReminderInput = {
  title: '',
  message: '',
  goalId: null,
  reminderTime: '07:00',
  repeatDays: [1,2,3,4,5,6,7],
  isEnabled: true,
}

export default function RemindersPage() {
  const { token } = useAuth()
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [form, setForm] = useState<ReminderInput>(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function load() {
    if (!token) return
    setLoading(true)
    try {
      const [items, personalGoals] = await Promise.all([
        reminderApi.list(token),
        goalApi.list(token),
      ])
      setReminders(items)
      setGoals(personalGoals)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reminders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [token])

  function createNew() {
    setEditing(null)
    setForm({ ...emptyForm, repeatDays: [...emptyForm.repeatDays] })
    setError('')
    setSuccess('')
    setOpen(true)
  }

  function edit(item: Reminder) {
    setEditing(item.id)
    setForm({
      title: item.title,
      message: item.message,
      goalId: item.goalId,
      reminderTime: item.reminderTime.slice(0,5),
      repeatDays: [...item.repeatDays],
      isEnabled: item.isEnabled,
    })
    setError('')
    setOpen(true)
  }

  async function save() {
    if (!token || saving) return
    setError('')
    setSaving(true)
    try {
      if (editing) {
        await reminderApi.update(token, editing, form)
      } else {
        await reminderApi.create(token, form)
      }
      setSuccess(editing ? 'Reminder updated.' : 'Reminder created.')
      setOpen(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save reminder')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(item: Reminder) {
    if (!token || saving) return
    setSaving(true)
    setError('')
    try {
      await reminderApi.update(token, item.id, {
        isEnabled: !item.isEnabled,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update reminder')
    } finally {
      setSaving(false)
    }
  }

  async function remove(item: Reminder) {
    if (!token || saving) return
    if (!window.confirm(`Delete "${item.title}"?`)) return
    setSaving(true)
    setError('')
    try {
      await reminderApi.remove(token, item.id)
      setSuccess('Reminder deleted.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete reminder')
    } finally {
      setSaving(false)
    }
  }

  const active = reminders.filter(item => item.isEnabled)

  const fieldClass = 'w-full rounded-xl border border-white/10 bg-[#101116] px-4 py-3 text-sm text-white outline-none focus:border-violet-500'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Stay consistent
          </p>
          <h1 className="mt-2 text-3xl font-bold">Reminders</h1>
          <p className="mt-2 text-zinc-400">
            Make time for what matters most.
          </p>
        </div>
        <button onClick={createNew}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-medium hover:bg-violet-500">
          <Plus size={19} /> New reminder
        </button>
      </div>

      <section className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/50 to-[#17181e] p-7">
        <Bell className="mb-4 text-violet-400" size={32} />
        <h2 className="text-2xl font-bold">Build consistency, one reminder at a time.</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
          Create intentional routines and give your goals a dedicated place in your day.
          Your reminders can be managed offline after initial synchronisation.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total reminders', value: reminders.length, Icon: Bell },
          { label: 'Active reminders', value: active.length, Icon: Clock },
          { label: 'Goal-linked reminders', value: reminders.filter(r => r.goalId).length, Icon: Target },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-white/5 bg-[#17181e] p-5">
            <Icon size={21} className="text-violet-400" />
            <p className="mt-4 text-3xl font-bold">{value}</p>
            <p className="mt-1 text-sm text-zinc-400">{label}</p>
          </div>
        ))}
      </div>

      <NotificationPermission />
      <ReminderSoundSettings />

      {success && (
        <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {success}
        </div>
      )}

      {error && !open && (
        <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-red-400">{error}</div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your reminders</h2>
        <button onClick={() => void load()} className="text-sm text-violet-400">
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-zinc-400">Loading reminders...</p>
      ) : reminders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 bg-[#17181e] p-12 text-center">
          <Bell size={40} className="mx-auto text-violet-400" />
          <h3 className="mt-5 text-xl font-semibold">No reminders yet</h3>
          <p className="mt-2 text-zinc-400">Create your first reminder to build a consistent routine.</p>
          <button onClick={createNew} className="mt-6 rounded-xl bg-violet-600 px-5 py-3">
            Create first reminder
          </button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {reminders.map(item => (
            <article key={item.id} className="rounded-2xl border border-white/5 bg-[#17181e] p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                  <Bell size={23} />
                </div>
                <button
                  role="switch"
                  aria-checked={item.isEnabled}
                  aria-label={`Enable ${item.title}`}
                  disabled={saving}
                  onClick={() => void toggle(item)}
                  className={`relative h-7 w-12 rounded-full transition ${item.isEnabled ? 'bg-violet-600' : 'bg-zinc-700'}`}>
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${item.isEnabled ? 'left-6' : 'left-1'}`} />
                </button>
              </div>

              <p className="mt-5 text-4xl font-bold tracking-tight">
                {item.reminderTime.slice(0,5)}
              </p>
              <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{item.message || 'Personal reminder'}</p>

              {item.goalId && (
                <p className="mt-3 flex items-center gap-2 text-sm text-violet-400">
                  <Target size={15} />
                  {goals.find(goal => goal.id === item.goalId)?.title || 'Linked goal'}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                {weekdays.map(day => (
                  <span key={day.value}
                    className={`rounded-lg px-2.5 py-2 text-xs ${item.repeatDays.includes(day.value) ? 'bg-violet-500/15 text-violet-300' : 'bg-white/5 text-zinc-600'}`}>
                    {day.label}
                  </span>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4">
                <span className={`text-xs ${item.isEnabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {item.isEnabled ? 'Active' : 'Paused'}
                </span>
                <div className="flex gap-4">
                  <button disabled={saving} onClick={() => edit(item)} aria-label={`Edit ${item.title}`} className="text-zinc-400 hover:text-violet-400">
                    <Pencil size={17} />
                  </button>
                  <button disabled={saving} onClick={() => void remove(item)} aria-label={`Delete ${item.title}`} className="text-zinc-400 hover:text-red-400">
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="flex gap-3 rounded-2xl border border-white/5 bg-[#17181e] p-5 text-sm text-zinc-400">
        <CalendarDays size={22} className="shrink-0 text-violet-400" />
        <p>Reminder alerts require GoalFlow to be running. Background delivery while the application is closed is not guaranteed.</p>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit reminder' : 'Create reminder'}
            onSubmit={event => {
              event.preventDefault()
              void save()
            }}
            className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-3xl border border-white/10 bg-[#17181e] p-6 shadow-2xl">

            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">{editing ? 'Edit reminder' : 'New reminder'}</h2>
              <button type="button" disabled={saving} onClick={() => setOpen(false)} aria-label="Close">
                <X size={23} />
              </button>
            </div>

            {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}

            <label className="block space-y-2">
              <span className="text-sm text-zinc-300">Reminder title</span>
              <input required maxLength={150} className={fieldClass}
                placeholder="e.g. Morning meditation"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })} />
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-zinc-300">Message</span>
              <textarea className={fieldClass} rows={3}
                placeholder="Give yourself a little encouragement..."
                value={form.message || ''}
                onChange={e => setForm({ ...form, message: e.target.value })} />
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-zinc-300">Link to a goal (optional)</span>
              <select className={fieldClass} value={form.goalId || ''}
                onChange={e => setForm({ ...form, goalId: e.target.value || null })}>
                <option value="">Personal reminder</option>
                {goals.map(goal => (
                  <option key={goal.id} value={goal.id}>{goal.title}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-zinc-300">Reminder time</span>
              <input required type="time" className={fieldClass}
                value={form.reminderTime}
                onChange={e => setForm({ ...form, reminderTime: e.target.value })} />
            </label>

            <div>
              <p className="mb-3 text-sm text-zinc-300">Repeat on</p>
              <div className="flex flex-wrap gap-2">
                {weekdays.map(day => (
                  <button key={day.value} type="button"
                    aria-pressed={form.repeatDays.includes(day.value)}
                    onClick={() => setForm({
                      ...form,
                      repeatDays: form.repeatDays.includes(day.value)
                        ? form.repeatDays.filter(value => value !== day.value)
                        : [...form.repeatDays, day.value].sort((a,b) => a-b),
                    })}
                    className={`rounded-lg px-3 py-2 text-sm ${form.repeatDays.includes(day.value) ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-400'}`}>
                    {day.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-zinc-300">
              <input type="checkbox" checked={form.isEnabled}
                onChange={e => setForm({ ...form, isEnabled: e.target.checked })} />
              Enable reminder
            </label>

            <div className="flex gap-3 pt-2">
              <button type="button" disabled={saving} onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-white/10 py-3">
                Cancel
              </button>
              <button type="submit" disabled={saving || !form.title.trim() || !form.repeatDays.length}
                className="flex-1 rounded-xl bg-violet-600 py-3 font-medium disabled:opacity-50">
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create reminder'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}


