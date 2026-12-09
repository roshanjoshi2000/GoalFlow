import { useEffect, useState } from 'react'
import {
  Timer, Play, Pause, RotateCcw, Target,
  Coffee, Clock, CheckCircle2, History,
  Zap, Settings2, RefreshCw
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { goalApi } from '../goals/goalApi'
import { activityApi } from '../activities/activityApi'
import { localDate } from '../activities/dateUtils'
import type { Goal } from '../goals/goalTypes'

type Mode = 'focus' | 'short' | 'long'

interface Session {
  id: string
  minutes: number
  goalId: string
  goalTitle: string
  date: string
  completedAt: number
  saved: boolean
}

interface TimerState {
  mode: Mode
  remaining: number
  duration: number
  endsAt: number | null
  goalId: string
  goalTitle: string
  sessionId: string
}

const modes = [
  { id: 'focus', label: 'Focus', minutes: 25 },
  { id: 'short', label: 'Short break', minutes: 5 },
  { id: 'long', label: 'Long break', minutes: 15 },
] as const

function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function initialTimer(): TimerState {
  return {
    mode: 'focus',
    remaining: 1500,
    duration: 1500,
    endsAt: null,
    goalId: '',
    goalTitle: '',
    sessionId: crypto.randomUUID(),
  }
}

function FocusWorkspace({
  userId,
  token,
}: {
  userId: string
  token: string
}) {
  const timerKey = `goalflow-focus-timer-${userId}`
  const historyKey = `goalflow-focus-history-${userId}`

  const [timer, setTimer] = useState<TimerState>(
    () => readLocal(timerKey, initialTimer())
  )

  const [history, setHistory] = useState<Session[]>(
    () => readLocal(historyKey, [])
  )

  const [goals, setGoals] = useState<Goal[]>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [custom, setCustom] = useState('25')
  const [now, setNow] = useState(Date.now())

  const running = timer.endsAt !== null

  const remaining = running
    ? Math.max(0, Math.ceil((timer.endsAt! - now) / 1000))
    : timer.remaining

  const progress = Math.max(
    0,
    Math.min(100, remaining / timer.duration * 100)
  )

  const started = running || timer.remaining !== timer.duration

  const todaySessions = history.filter(
    session => session.date === localDate()
  )

  const todayMinutes = todaySessions.reduce(
    (total, session) => total + session.minutes, 0
  )

  useEffect(() => {
    localStorage.setItem(timerKey, JSON.stringify(timer))
  }, [timer, timerKey])

  useEffect(() => {
    localStorage.setItem(historyKey, JSON.stringify(history))
  }, [history, historyKey])

  useEffect(() => {
    let cancelled = false

    goalApi.list(token)
      .then(items => {
        if (cancelled) return

        const today = localDate()

        setGoals(items.filter(goal =>
          goal.isActive &&
          goal.trackingType === 'duration' &&
          ['minute', 'minutes', 'min', 'mins'].includes(
            (goal.unit || '').toLowerCase().trim()
          ) &&
          goal.startDate <= today &&
          (!goal.endDate || goal.endDate >= today)
        ))
      })
      .catch(() => {
        if (!cancelled) {
          setError('Goals could not be loaded. You can still use the timer.')
        }
      })

    return () => { cancelled = true }
  }, [token])

  useEffect(() => {
    if (!running) return

    const interval = window.setInterval(
      () => setNow(Date.now()), 250
    )

    return () => window.clearInterval(interval)
  }, [running])

  useEffect(() => {
    if (timer.endsAt === null || remaining > 0) return

    if (timer.mode === 'focus') {
      const session: Session = {
        id: timer.sessionId,
        minutes: timer.duration / 60,
        goalId: timer.goalId,
        goalTitle: timer.goalTitle || 'Independent focus',
        date: localDate(new Date(timer.endsAt)),
        completedAt: timer.endsAt,
        saved: !timer.goalId,
      }

      setHistory(previous => {
        if (previous.some(item => item.id === session.id)) {
          return previous
        }

        return [session, ...previous]
      })

      setNotice(
        timer.goalId
          ? 'Focus complete! Save your session to update your linked goal.'
          : 'Excellent work! Your focus session is complete.'
      )
    } else {
      setNotice('Break complete. Ready for another focus session?')
    }

    setTimer(previous => ({
      ...previous,
      endsAt: null,
      remaining: 0,
    }))
  }, [timer, remaining])

  function selectMode(mode: Mode, minutes: number) {
    if (started && remaining > 0) {
      if (!window.confirm('Discard the current timer?')) return
    }

    setTimer(previous => ({
      ...previous,
      mode,
      duration: minutes * 60,
      remaining: minutes * 60,
      endsAt: null,
      sessionId: crypto.randomUUID(),
    }))

    setNotice('')
  }

  function toggleTimer() {
    setNotice('')
    setError('')

    if (running) {
      setTimer(previous => ({
        ...previous,
        remaining: Math.max(
          0,
          Math.ceil((previous.endsAt! - Date.now()) / 1000)
        ),
        endsAt: null,
      }))
      return
    }

    const seconds = remaining || timer.duration
    const timestamp = Date.now()

    setNow(timestamp)

    setTimer(previous => ({
      ...previous,
      remaining: seconds,
      endsAt: timestamp + seconds * 1000,
      sessionId: remaining === 0
        ? crypto.randomUUID()
        : previous.sessionId,
    }))
  }

  function resetTimer() {
    if (started && remaining > 0) {
      if (!window.confirm('Reset this timer?')) return
    }

    setTimer(previous => ({
      ...previous,
      remaining: previous.duration,
      endsAt: null,
      sessionId: crypto.randomUUID(),
    }))

    setNotice('')
  }

  function applyCustom() {
    const minutes = Number(custom)

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
      setError('Enter a duration between 1 and 180 minutes.')
      return
    }

    setError('')
    selectMode(timer.mode, minutes)
  }

  async function saveSession(session: Session) {
    if (saving || session.saved || !session.goalId) return

    setSaving(true)
    setError('')

    try {
      const existing = await activityApi.list(token, {
        goalId: session.goalId,
        from: session.date,
        to: session.date,
      })

      if (!existing.some(activity => activity.id === session.id)) {
        await activityApi.create(token, {
          id: session.id,
          goalId: session.goalId,
          value: session.minutes,
          activityDate: session.date,
          notes: 'Completed Flow Focus session',
        })
      }

      setHistory(previous => previous.map(item =>
        item.id === session.id
          ? { ...item, saved: true }
          : item
      ))

      setNotice('Focus session saved to your goal successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save. Your session remains on this device.'
      )
    } finally {
      setSaving(false)
    }
  }

  const display = [
    Math.floor(remaining / 60),
    remaining % 60,
  ].map(value => String(value).padStart(2, '0')).join(':')

  const circumference = 2 * Math.PI * 110

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
          Your productivity space
        </p>

        <h1 className="mt-2 text-3xl font-bold md:text-4xl">
          Find your focus.
        </h1>

        <p className="mt-2 text-zinc-400">
          One intention. One session. Meaningful progress.
        </p>
      </header>

      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Today's focus", value: `${todayMinutes} min`, icon: Clock },
          { label: 'Completed sessions', value: todaySessions.length, icon: CheckCircle2 },
          { label: 'Total focus time', value: `${history.reduce((sum, s) => sum + s.minutes, 0)} min`, icon: Zap },
        ].map(item => (
          <div key={item.label} className="rounded-2xl border border-white/5 bg-[#17181e] p-5">
            <item.icon size={22} className="mb-4 text-violet-400" />
            <p className="text-2xl font-bold">{item.value}</p>
            <p className="mt-1 text-sm text-zinc-400">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5 md:p-8">
          <div className="flex flex-wrap justify-center gap-2">
            {modes.map(mode => (
              <button
                key={mode.id}
                onClick={() => selectMode(mode.id, mode.minutes)}
                className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
                  timer.mode === mode.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="relative mx-auto my-8 aspect-square w-full max-w-[320px]">
            <svg viewBox="0 0 260 260" className="h-full w-full">
              <circle
                cx="130" cy="130" r="110"
                fill="none"
                stroke="#30303b"
                strokeWidth="10"
              />

              <circle
                cx="130" cy="130" r="110"
                fill="none"
                stroke={timer.mode === 'focus' ? '#a78bfa' : '#34d399'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress / 100)}
                transform="rotate(-90 130 130)"
                className="transition-all duration-300"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {timer.mode === 'focus'
                ? <Timer className="mb-3 text-violet-400" />
                : <Coffee className="mb-3 text-emerald-400" />
              }

              <span className="text-5xl font-bold tabular-nums md:text-6xl">
                {display}
              </span>

              <span className="mt-3 text-xs uppercase tracking-widest text-zinc-400">
                {running
                  ? 'Stay present'
                  : remaining === 0
                    ? 'Session complete'
                    : started
                      ? 'Paused'
                      : 'Ready to begin'}
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={toggleTimer}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-8 py-4 font-semibold text-white hover:bg-violet-500"
            >
              {running ? <Pause size={20} /> : <Play size={20} />}
              {running ? 'Pause' : started && remaining > 0 ? 'Resume' : 'Start'}
            </button>

            <button
              onClick={resetTimer}
              aria-label="Reset timer"
              className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
            <div className="mb-4 flex items-center gap-3">
              <Target className="text-violet-400" />
              <h2 className="text-lg font-semibold">Linked goal</h2>
            </div>

            <p className="mb-4 text-sm text-zinc-400">
              Turn focused time into measurable goal progress.
            </p>

            <select
              value={timer.goalId}
              disabled={started && remaining > 0}
              onChange={event => {
                const goal = goals.find(item => item.id === event.target.value)

                setTimer(previous => ({
                  ...previous,
                  goalId: goal?.id || '',
                  goalTitle: goal?.title || '',
                }))
              }}
              className="w-full rounded-xl border border-white/10 bg-[#101114] p-3 text-sm text-white"
            >
              <option value="">Independent focus</option>

              {goals.map(goal => (
                <option key={goal.id} value={goal.id}>
                  {goal.title} ({goal.target} {goal.unit})
                </option>
              ))}

              {timer.goalId && !goals.some(goal => goal.id === timer.goalId) && (
                <option value={timer.goalId}>{timer.goalTitle}</option>
              )}
            </select>

            <p className="mt-3 text-xs text-zinc-500">
              Only active duration goals measured in minutes are supported.
            </p>
          </section>

          <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
            <div className="mb-4 flex items-center gap-3">
              <Settings2 className="text-violet-400" />
              <h2 className="text-lg font-semibold">Custom duration</h2>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="180"
                value={custom}
                onChange={event => setCustom(event.target.value)}
                aria-label="Custom duration in minutes"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#101114] p-3 text-white"
              />

              <button
                onClick={applyCustom}
                className="rounded-xl bg-violet-600 px-5 text-sm font-medium text-white"
              >
                Apply
              </button>
            </div>

            <p className="mt-3 text-xs text-zinc-500">
              Set a duration between 1 and 180 minutes.
            </p>
          </section>
        </div>
      </div>

      <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
        <div className="mb-5 flex items-center gap-3">
          <History className="text-violet-400" />
          <h2 className="text-xl font-semibold">Session history</h2>
        </div>

        {history.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-500">
            Your completed focus sessions will appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {history.map(session => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-500/10 p-3">
                    <Timer size={20} className="text-violet-400" />
                  </div>

                  <div>
                    <p className="font-medium">{session.goalTitle}</p>
                    <p className="text-xs text-zinc-400">
                      {session.date} · {session.minutes} minutes
                    </p>
                  </div>
                </div>

                {session.saved ? (
                  <span className="flex items-center gap-2 text-sm text-emerald-400">
                    <CheckCircle2 size={16} />
                    {session.goalId ? 'Saved to goal' : 'Completed'}
                  </span>
                ) : (
                  <button
                    disabled={saving}
                    onClick={() => void saveSession(session)}
                    className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                  >
                    <RefreshCw size={15} />
                    Save to goal
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="py-4 text-center text-xs text-zinc-500">
        Discipline. Accountability. Growth.
        <br />
        Inspired by ISKCON's Sadhana Chart.
      </footer>
    </div>
  )
}

export default function FocusPage() {
  const { user, token } = useAuth()

  if (!user || !token) return null

  return (
    <FocusWorkspace
      key={user.id}
      userId={user.id}
      token={token}
    />
  )
}
