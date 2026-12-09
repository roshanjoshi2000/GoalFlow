import GoalPerformance from './GoalPerformance'
import ConsistencyHeatmap from './ConsistencyHeatmap'
import { useEffect, useState } from 'react'

import {
  Target,
  Trophy,
  Flame,
  CalendarCheck,
  Download,
  RefreshCw,
  Sparkles,
  History,
  Loader2,
} from 'lucide-react'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

import { useAuth } from '../auth/useAuth'
import { activityApi } from '../activities/activityApi'
import { goalApi } from '../goals/goalApi'
import { localDate } from '../activities/dateUtils'

import {
  analyseProgress,
  getPeriodDates,
} from './progressAnalytics'

import type { ProgressPeriod } from './progressAnalytics'
import type {
  Activity,
  DisciplineSummary,
} from '../activities/activityTypes'

import type { Goal } from '../goals/goalTypes'

export default function ProgressPage() {
  const { token } = useAuth()

  const [period, setPeriod] =
    useState<ProgressPeriod>('weekly')

  const [anchor, setAnchor] = useState(localDate)
  const [summaries, setSummaries] =
    useState<DisciplineSummary[]>([])

  const [activities, setActivities] = useState<Activity[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!token) return

    const authToken = token
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      setSummaries([])
      setActivities([])

      try {
        const dates = getPeriodDates(period, anchor)

        if (!dates.length) {
          throw new Error('Select a valid date.')
        }

        const results: DisciplineSummary[] = []

        // Limit simultaneous requests.
        for (let i = 0; i < dates.length; i += 5) {
          if (cancelled) return

          const batch = await Promise.all(
            dates.slice(i, i + 5).map(
              date => activityApi.summary(authToken, date)
            )
          )

          results.push(...batch)
        }

        if (cancelled) return

        const [logs, personalGoals] = await Promise.all([
          activityApi.list(authToken, {
            from: dates[0],
            to: dates[dates.length - 1],
          }),
          goalApi.list(authToken),
        ])

        if (!cancelled) {
          setSummaries(results)
          setActivities(logs)
          setGoals(personalGoals)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load analytics'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [token, period, anchor, refresh])

  const analytics = analyseProgress(summaries)

  const reportingDates = getPeriodDates(period, anchor)

  function formatReportingDate(date: string) {
    return new Date(`${date}T12:00:00`)
      .toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
  }

  const reportingLabel = reportingDates.length
    ? reportingDates.length === 1
      ? formatReportingDate(reportingDates[0])
      : `${formatReportingDate(reportingDates[0])} - ${
          formatReportingDate(
            reportingDates[reportingDates.length - 1]
          )
        }`
    : ''

  const chartData = summaries.map(day => ({
    date: day.date,
    label: new Date(`${day.date}T12:00:00`)
      .toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      }),
    score: day.totalGoals ? day.score : null,
  }))

  const stats = [
    {
      label: 'Average discipline',
      value: analytics.average === null
        ? '--'
        : `${analytics.average}%`,
      icon: Target,
      color: 'text-violet-400',
    },
    {
      label: 'Best discipline score',
      value: analytics.best
        ? `${analytics.best.score}%`
        : '--',
      icon: Trophy,
      color: 'text-amber-400',
    },
    {
      label: 'Days with goal progress',
      value: `${analytics.activeDays} / ${analytics.eligibleDays}`,
      icon: CalendarCheck,
      color: 'text-emerald-400',
    },
    {
      label: 'Longest daily activity streak',
      value: `${analytics.longestStreak} ${analytics.longestStreak === 1 ? "day" : "days"}`,
      icon: Flame,
      color: 'text-orange-400',
    },
  ]

  function exportCSV() {
    const rows = [
      'Date,Discipline Score,Eligible Goals,Completed Goals',
      ...summaries.map(day =>
        [
          day.date,
          day.totalGoals ? day.score : '',
          day.totalGoals,
          day.completedGoals,
        ].join(',')
      ),
    ]

    const blob = new Blob(
      [rows.join('\r\n')],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `goalflow-${period}-${anchor}.csv`
    link.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const strongest = analytics.categories[0]
  const weakest =
    analytics.categories[analytics.categories.length - 1]

  return (
    <div className="space-y-6">

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-violet-400">
            Your personal performance
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Progress, not perfection.
          </h1>

          <p className="mt-2 text-sm text-zinc-400">
            Understand your habits. Celebrate your growth.
          </p>
        </div>

        <button
          onClick={exportCSV}
          disabled={loading || !summaries.length}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-40"
        >
          <Download size={17} />
          Export CSV
        </button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/5 bg-[#17181e] p-4">
        <div className="flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map(item => (
            <button
              key={item}
              onClick={() => setPeriod(item)}
              className={`rounded-xl px-5 py-2.5 text-sm font-medium capitalize ${
                period === item
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:bg-white/5'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <input
            aria-label="Select reporting date"
            type="date"
            value={anchor}
            max={localDate()}
            onChange={event => {
              if (event.target.value) {
                setAnchor(event.target.value)
              }
            }}
            className="rounded-xl border border-white/10 bg-[#111218] px-3 py-2 text-sm text-zinc-300 [color-scheme:dark]"
          />

          <button
            aria-label="Refresh analytics"
            disabled={loading}
            onClick={() => setRefresh(value => value + 1)}
            className="rounded-xl border border-white/10 p-3 text-zinc-400 hover:bg-white/5"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl bg-[#17181e] p-12 text-zinc-400">
          <Loader2 className="animate-spin" />
          Analysing your progress...
        </div>
      ) : !error && (
        <>
          <section className="rounded-2xl border border-white/5 bg-[#17181e] p-4">
            <p className="text-xs uppercase tracking-widest text-violet-400">
              Reporting period
            </p>

            <p className="mt-2 font-semibold">
              {reportingLabel}
            </p>

            <p className="mt-1 text-sm text-zinc-400">
              {analytics.eligibleDays} eligible {analytics.eligibleDays === 1 ? 'day' : 'days'} out of
              {' '}{reportingDates.length} calendar {reportingDates.length === 1 ? 'day' : 'days'}.
            </p>

            {period !== 'daily' &&
              analytics.eligibleDays === 1 && (
                <p className="mt-3 rounded-xl bg-violet-500/10 p-3 text-sm text-violet-300">
                  You currently have one eligible tracking day
                  in this period. Your daily, weekly and monthly
                  averages may therefore be identical.
                  Continue tracking to build your history.
                </p>
              )}

            {analytics.eligibleDays === 0 && (
              <p className="mt-3 text-sm text-zinc-400">
                No eligible goals existed during this period.
              </p>
            )}
          </section>

          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {stats.map(stat => (
              <article
                key={stat.label}
                className="rounded-2xl border border-white/5 bg-[#17181e] p-5"
              >
                <stat.icon size={24} className={stat.color} />
                <h2 className="mt-4 text-2xl font-bold">
                  {stat.value}
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  {stat.label}
                </p>
              </article>
            ))}
          </section>

          <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
            <h2 className="text-xl font-semibold">
              Discipline over time
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Your weighted progress across the selected period.
            </p>

            <div className="mt-6 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#ffffff0d"
                    strokeDasharray="4 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="label"
                    stroke="#71717a"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    stroke="#71717a"
                    fontSize={11}
                    tickFormatter={value => `${value}%`}
                    tickLine={false}
                    axisLine={false}
                    width={45}
                  />

                  <Tooltip
                    contentStyle={{
                      background: '#24242e',
                      border: '1px solid #ffffff15',
                      borderRadius: '12px',
                      color: '#ffffff',
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Discipline Score"
                    stroke="#a78bfa"
                    strokeWidth={3}
                    fill="url(#progressGradient)"
                    dot={{ r: 3, fill: '#c4b5fd' }}
                    activeDot={{ r: 6 }}
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <p className="mt-3 text-xs text-zinc-500">
              Future dates and dates without eligible goals
              are excluded from the average.
            </p>
          </section>

          <ConsistencyHeatmap summaries={summaries} />

          <GoalPerformance summaries={summaries} />

          <div className="grid gap-6 lg:grid-cols-2">

            <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
              <h2 className="text-xl font-semibold">
                Performance by category
              </h2>

              <p className="mt-1 text-sm text-zinc-400">
                Discover where you are making progress.
              </p>

              <div className="mt-6 space-y-5">
                {analytics.categories.map(category => (
                  <div key={category.name}>
                    <div className="flex justify-between text-sm">
                      <span>{category.name}</span>
                      <span className="text-violet-300">
                        {category.score}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-300 transition-all"
                        style={{ width: `${category.score}%` }}
                      />
                    </div>
                  </div>
                ))}

                {!analytics.categories.length && (
                  <p className="text-sm text-zinc-500">
                    No category data for this period.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-[#29203e] to-[#17181e] p-6">
              <Sparkles className="mb-4 text-violet-400" size={28} />

              <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                Your personal review
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                {period === 'weekly'
                  ? 'Weekly Wrapped'
                  : period === 'monthly'
                    ? 'Monthly Wrapped'
                    : 'Daily Reflection'}
              </h2>

              <div className="my-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/5 p-4">
                  <p className="text-3xl font-bold">
                    {activities.length}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Achievements recorded
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 p-4">
                  <p className="text-3xl font-bold">
                    {analytics.perfectDays}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Fully completed days
                  </p>
                </div>
              </div>

              {strongest ? (
                <div className="space-y-3 text-sm leading-relaxed text-zinc-300">
                  <p>
                    Your strongest category was
                    {' '}<strong className="text-violet-300">
                      {strongest.name}
                    </strong>
                    {' '}at {strongest.score}%.
                  </p>

                  {weakest &&
                    weakest.name !== strongest.name &&
                    weakest.score < strongest.score && (
                      <p>
                        Consider giving more attention to
                        {' '}<strong>{weakest.name}</strong>
                        {' '}in your next routine.
                      </p>
                    )}

                  <p className="text-zinc-400">
                    Small, consistent improvements build
                    meaningful long-term change.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  Start recording achievements to unlock
                  your personalised review.
                </p>
              )}
            </section>
          </div>

          <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
            <div className="mb-5 flex items-center gap-3">
              <History className="text-violet-400" />
              <div>
                <h2 className="text-xl font-semibold">
                  Activity history
                </h2>
                <p className="text-sm text-zinc-400">
                  All recorded achievements in this period.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Goal</th>
                    <th className="px-3 py-3">Achievement</th>
                    <th className="px-3 py-3">Notes</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {activities.map(activity => {
                    const goal = goals.find(
                      item => item.id === activity.goalId
                    )

                    return (
                      <tr key={activity.id}>
                        <td className="whitespace-nowrap px-3 py-4 text-zinc-400">
                          {activity.activityDate}
                        </td>

                        <td className="px-3 py-4 font-medium">
                          {goal?.title || 'Previous goal'}
                        </td>

                        <td className="px-3 py-4 text-emerald-400">
                          {goal?.trackingType === 'completion'
                            ? 'Completed'
                            : `${activity.value} ${goal?.unit || ''}`}
                        </td>

                        <td className="max-w-xs break-words px-3 py-4 text-zinc-400">
                          {activity.notes || '--'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {!activities.length && (
              <p className="py-8 text-center text-sm text-zinc-500">
                No activities recorded in this period.
              </p>
            )}
          </section>
        </>
      )}

      <footer className="py-4 text-center text-xs text-zinc-500">
        Inspired by ISKCON's Sadhana Chart.
        <br />
        Discipline. Accountability. Growth.
      </footer>
    </div>
  )
}


