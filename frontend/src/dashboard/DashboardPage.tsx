import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Target,
  Clock,
  CheckCircle2,
  Circle,
  Sparkles,
  Plus,
  RefreshCw,
  Loader2,
  Pencil,
  Trash2,
  History,
  TrendingUp,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { activityApi } from '../activities/activityApi'
import ActivityModal from '../activities/ActivityModal'
import { currentWeek, localDate } from '../activities/dateUtils'

import type {
  Activity,
  DisciplineSummary,
  GoalProgress,
} from '../activities/activityTypes'

type WeekPoint = ReturnType<typeof currentWeek>[number] & {
  score: number | null
}

function Ring({
  radius,
  value,
  color,
}: {
  radius: number
  value: number
  color: string
}) {
  const length = 2 * Math.PI * radius

  return (
    <>
      <circle
        cx="80" cy="80" r={radius}
        fill="none"
        stroke="#30303d"
        strokeWidth="9"
      />
      {value > 0 && (
        <circle
          cx="80" cy="80" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${length * value / 100} ${length}`}
          transform="rotate(-90 80 80)"
          className="transition-all duration-700"
        />
      )}
    </>
  )
}

export default function DashboardPage() {
  const { token } = useAuth()

  const [summary, setSummary] =
    useState<DisciplineSummary | null>(null)

  const [activities, setActivities] = useState<Activity[]>([])
  const [week, setWeek] = useState<WeekPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('all')

  const [selected, setSelected] = useState<{
    goal: GoalProgress
    activity?: Activity
  } | null>(null)

  const load = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const today = localDate()
      const days = currentWeek()

      const [daily, logs] = await Promise.all([
        activityApi.summary(token, today),
        activityApi.list(token, {
          from: today,
          to: today,
        }),
      ])

      setSummary(daily)
      setActivities(logs)

      const points = await Promise.all(
        days.map(async day => {
          if (day.isFuture) return { ...day, score: null }

          const result = day.isToday
            ? daily
            : await activityApi.summary(token, day.date)

          return {
            ...day,
            score: result.totalGoals ? result.score : null,
          }
        })
      )

      setWeek(points)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load progress'
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  async function saveActivity(
    value: number,
    notes: string | null,
    activityDate: string
  ) {
    if (!token || !selected) return

    setBusy(true)

    try {
      if (selected.activity) {
        await activityApi.update(
          token,
          selected.activity.id,
          { value, notes, activityDate }
        )
      } else {
        await activityApi.create(token, {
          goalId: selected.goal.goalId,
          value,
          notes,
          activityDate,
        })
      }

      setSelected(null)
      setNotice('Achievement saved successfully.')
      await load()
    } finally {
      setBusy(false)
    }
  }

  async function removeActivity(activity: Activity) {
    if (!token || busy) return

    if (!window.confirm('Remove this activity from your progress?')) {
      return
    }

    setBusy(true)
    setError('')

    try {
      await activityApi.remove(token, activity.id)
      setNotice('Activity removed. Progress recalculated.')
      await load()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove activity'
      )
    } finally {
      setBusy(false)
    }
  }

  const goals = summary?.goals ?? []

  const visibleGoals = goals.filter(goal =>
    filter === 'all' || goal.frequency === filter
  )

  const completed = summary?.completedGoals ?? 0
  const total = summary?.totalGoals ?? 0
  const score = summary?.score ?? 0

  const completionRate = total
    ? Math.round(completed / total * 100)
    : 0

  const dailyGoals = goals.filter(goal => goal.frequency === 'daily')

  const dailyWeight = dailyGoals.reduce(
    (sum, goal) => sum + goal.weight, 0
  )

  const dailyProgress = dailyWeight
    ? Math.round(dailyGoals.reduce(
        (sum, goal) =>
          sum + Math.min(1, goal.achieved / goal.target) * goal.weight,
        0
      ) / dailyWeight * 100)
    : 0

  const recordedMinutes = activities.reduce((sum, activity) => {
    const goal = goals.find(item => item.goalId === activity.goalId)

    if (goal?.trackingType !== 'duration') return sum

    const unit = (goal.unit || '').toLowerCase()

    if (['minute', 'minutes', 'min', 'mins'].includes(unit)) {
      return sum + activity.value
    }

    if (['hour', 'hours', 'hr', 'hrs', 'h'].includes(unit)) {
      return sum + activity.value * 60
    }

    return sum
  }, 0)

  const availableDays = week.filter(day => day.score !== null)

  const average = availableDays.length
    ? Math.round(
        availableDays.reduce(
          (sum, day) => sum + (day.score ?? 0), 0
        ) / availableDays.length
      )
    : null

  const stats = [
    {
      label: 'Goals completed',
      value: `${completed} / ${total}`,
      icon: Target,
      color: 'text-violet-400',
    },
    {
      label: 'Tracked time today',
      value: `${Math.round(recordedMinutes)} min`,
      icon: Clock,
      color: 'text-cyan-400',
    },
    {
      label: 'Activities today',
      value: String(activities.length),
      icon: TrendingUp,
      color: 'text-emerald-400',
    },
  ]

  const nextGoal = [...goals]
    .filter(goal => !goal.completed)
    .sort((a, b) => b.weight - a.weight)[0]

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-violet-400">
            Your personal growth journey
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Make today count.
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {new Date().toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <button
          onClick={() => void load()}
          disabled={loading || busy}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
          {summary && ' Displaying last loaded data.'}
        </div>
      )}

      {notice && (
        <div role="status" className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {notice}
          <button onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}

      {loading && !summary ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl bg-[#17181e] p-12 text-zinc-400">
          <Loader2 className="animate-spin" />
          Loading your progress...
        </div>
      ) : summary ? (
        <>
          <section className="rounded-3xl border border-violet-500/15 bg-gradient-to-br from-[#20182f] to-[#14151b] p-6">
            <div className="flex flex-col items-center gap-8 sm:flex-row">
              <div className="relative h-48 w-48 shrink-0">
                <svg viewBox="0 0 160 160" className="h-full w-full">
                  <Ring radius={69} value={score} color="#a78bfa" />
                  <Ring radius={54} value={dailyProgress} color="#60a5fa" />
                  <Ring radius={39} value={completionRate} color="#34d399" />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold">
                    {total ? `${score}%` : '--'}
                  </span>
                  <span className="text-[9px] uppercase tracking-widest text-zinc-400">
                    Discipline
                  </span>
                </div>
              </div>

              <div className="flex-1">
                <p className="text-sm font-medium text-violet-400">
                  Your Discipline Score
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {total === 0
                    ? 'Your journey starts here.'
                    : score === 100
                      ? 'Every goal achieved.'
                      : score >= 70
                        ? "You're building momentum."
                        : 'Every small action matters.'}
                </h2>

                <div className="mt-5 space-y-3 text-sm">
                  {[
                    ['Overall weighted progress', score, '#a78bfa'],
                    ['Daily goal progress', dailyProgress, '#60a5fa'],
                    ['Goals completed', completionRate, '#34d399'],
                  ].map(([label, value, color]) => (
                    <div key={String(label)} className="flex items-center gap-3">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: String(color) }}
                      />
                      <span className="flex-1 text-zinc-400">{label}</span>
                      <span className="font-semibold">{value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {stats.map(stat => (
              <article key={stat.label} className="rounded-2xl border border-white/5 bg-[#17181e] p-5">
                <stat.icon size={23} className={stat.color} />
                <h3 className="mt-4 text-2xl font-bold">{stat.value}</h3>
                <p className="mt-1 text-sm text-zinc-400">{stat.label}</p>
              </article>
            ))}
          </section>

          <div className="grid gap-6 xl:grid-cols-5">
            <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5 xl:col-span-3">
              <h2 className="text-xl font-semibold">Your routine</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Record small achievements and build consistency.
              </p>

              <div className="my-5 flex flex-wrap gap-2">
                {['all', 'daily', 'weekly', 'monthly'].map(item => (
                  <button
                    key={item}
                    onClick={() => setFilter(item)}
                    className={`rounded-lg px-3 py-2 text-xs capitalize ${
                      filter === item
                        ? 'bg-violet-500/20 text-violet-300'
                        : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {visibleGoals.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
                  <Target className="mx-auto mb-3 text-violet-400" size={30} />
                  <p className="text-zinc-400">No goals in this view.</p>
                  <Link to="/goals" className="mt-3 inline-block text-sm text-violet-400">
                    Manage your goals
                  </Link>
                </div>
              )}

              <div className="space-y-4">
                {visibleGoals.map(goal => (
                  <article key={goal.goalId} className="rounded-2xl border border-white/5 bg-[#1c1d26] p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                        {goal.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium">{goal.title}</h3>
                        <p className="mt-1 text-xs capitalize text-zinc-500">
                          {goal.category} · {goal.frequency}
                        </p>
                      </div>

                      <button
                        disabled={busy || loading || (
                          goal.trackingType === 'completion' && goal.completed
                        )}
                        onClick={() => setSelected({ goal })}
                        className="flex items-center gap-1 rounded-lg bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-300 hover:bg-violet-500/25 disabled:opacity-40"
                      >
                        {goal.trackingType === 'completion' && goal.completed
                          ? <CheckCircle2 size={16} />
                          : <Plus size={16} />}
                        {goal.completed && goal.trackingType === 'completion'
                          ? 'Done'
                          : 'Log'}
                      </button>
                    </div>

                    <div className="mt-4 flex justify-between text-xs">
                      <span className="text-zinc-400">
                        {goal.trackingType === 'completion'
                          ? goal.completed ? 'Completed' : 'Not completed'
                          : `${goal.achieved} / ${goal.target} ${goal.unit || ''}`}
                      </span>
                      <span className={goal.completed ? 'text-emerald-400' : 'text-violet-300'}>
                        {goal.percentage}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          goal.completed ? 'bg-emerald-400' : 'bg-violet-400'
                        }`}
                        style={{ width: `${goal.percentage}%` }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5 xl:col-span-2">
              <h2 className="text-xl font-semibold">Weekly discipline</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Consistency over perfection.
              </p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-4xl font-bold">
                  {average === null ? '--' : `${average}%`}
                </span>
                <span className="text-sm text-zinc-400">Weekly average</span>
              </div>

              <div className="mt-8 flex h-48 items-end justify-between gap-2">
                {week.map(day => (
                  <div key={day.date} className="flex h-full flex-1 flex-col items-center gap-2">
                    <div className="flex min-h-0 w-full flex-1 items-end">
                      <div
                        title={`${day.label}: ${day.score === null ? 'No score' : `${day.score}%`}`}
                        className={`w-full rounded-t-lg ${
                          day.isToday ? 'bg-violet-400' : 'bg-violet-500/40'
                        }`}
                        style={{
                          height: day.score === null
                            ? '0%'
                            : `${Math.max(2, day.score)}%`,
                        }}
                      />
                    </div>

                    <span className="text-[10px] text-zinc-400">
                      {day.score === null ? '-' : `${day.score}%`}
                    </span>
                    <span className={`text-xs ${day.isToday ? 'text-violet-300' : 'text-zinc-500'}`}>
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                Average of available daily scores this week.
                Future dates and dates without eligible goals are excluded.
              </p>
            </section>
          </div>

          <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5">
            <div className="mb-5 flex items-center gap-3">
              <History className="text-violet-400" />
              <div>
                <h2 className="text-xl font-semibold">Today's activity history</h2>
                <p className="text-sm text-zinc-400">Review or correct your achievements.</p>
              </div>
            </div>

            {activities.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-500">
                No achievements recorded today.
              </p>
            )}

            <div className="divide-y divide-white/5">
              {activities.map(activity => {
                const goal = goals.find(
                  item => item.goalId === activity.goalId
                )

                return (
                  <article key={activity.id} className="flex flex-wrap items-center gap-3 py-4">
                    <CheckCircle2 size={20} className="text-emerald-400" />

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-medium">
                        {goal?.title || 'Previous goal'}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        {goal?.trackingType === 'completion'
                          ? 'Completed'
                          : `+${activity.value} ${goal?.unit || ''}`}
                        {' · '}
                        {new Date(activity.createdAt).toLocaleTimeString('en-GB', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>

                      {activity.notes && (
                        <p className="mt-2 break-words text-xs text-zinc-500">
                          {activity.notes}
                        </p>
                      )}
                    </div>

                    <button
                      aria-label="Edit activity"
                      disabled={!goal || busy || loading}
                      onClick={() => goal && setSelected({ goal, activity })}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 disabled:opacity-40"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      aria-label="Delete activity"
                      disabled={busy || loading}
                      onClick={() => void removeActivity(activity)}
                      className="rounded-lg p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-40"
                    >
                      <Trash2 size={17} />
                    </button>
                  </article>
                )
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-violet-500/15 bg-violet-500/5 p-5">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                <Sparkles size={22} />
              </div>
              <div>
                <h2 className="font-semibold">Flow Intelligence</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {nextGoal
                    ? `Consider focusing on ${nextGoal.title} next. It is one of your highest-priority unfinished goals.`
                    : total
                      ? 'All your current goals are complete. Take a moment to appreciate your progress.'
                      : 'Start by creating a meaningful goal or adopting a standard goal package.'}
                </p>
                <span className="mt-3 inline-block text-xs text-violet-400">
                  Personalised rule-based insight
                </span>
              </div>
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-2xl bg-[#17181e] p-8 text-center text-zinc-400">
          Progress is unavailable. Refresh to try again.
        </div>
      )}

      <footer className="py-4 text-center text-xs text-zinc-500">
        Inspired by ISKCON's Sadhana Chart.
        <br />
        Discipline. Accountability. Growth.
      </footer>

      {selected && (
        <ActivityModal
          key={selected.activity?.id || selected.goal.goalId}
          goal={selected.goal}
          activity={selected.activity}
          busy={busy}
          onClose={() => setSelected(null)}
          onSave={saveActivity}
        />
      )}
    </div>
  )
}

