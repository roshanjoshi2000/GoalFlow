import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  Brain,
  TrendingUp,
  Target,
  Flame,
  CalendarDays,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  HeartPulse,
} from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import {
  generateIntelligence,
  type IntelligenceReport,
} from './intelligenceEngine'

const panel = 'rounded-3xl border border-white/5 bg-[#17181e] p-6'

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export default function IntelligencePage() {
  const { user } = useAuth()
  const [report, setReport] = useState<IntelligenceReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!user?.id) return

    let active = true

    setLoading(true)
    setError('')
    setReport(null)

    generateIntelligence(user.id)
      .then(result => {
        if (active) setReport(result)
      })
      .catch(error => {
        if (active) {
          setError(error instanceof Error
            ? error.message
            : 'Unable to generate insights.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id, revision])

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-violet-400">
            UNDERSTAND YOURSELF BETTER
          </p>
          <h1 className="text-3xl font-bold">Sadhana Intelligence</h1>
          <p className="mt-2 text-zinc-400">
            Personalised insights for meaningful growth.
          </p>
        </div>

        <button
          disabled={loading}
          onClick={() => setRevision(value => value + 1)}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          Refresh insights
        </button>
      </header>

      {loading && (
        <div className={panel}>
          <p className="animate-pulse text-violet-400">
            Analysing your personal progress...
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-red-400">
          {error}
        </div>
      )}

      {report && (
        <>
          <section className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/60 to-[#17181e] p-8">
            <div className="mb-5 flex items-center gap-3 text-violet-400">
              <Sparkles size={27} />
              <span className="text-xs font-semibold tracking-widest">
                YOUR DAILY INSIGHT
              </span>
            </div>

            <h2 className="text-3xl font-bold">{report.headline}</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-zinc-300">
              {report.message}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <span className="rounded-full bg-violet-500/15 px-4 py-2 text-sm text-violet-300">
                {report.current.score}% Discipline Score
              </span>
              <span className="rounded-full bg-white/5 px-4 py-2 text-sm text-zinc-300">
                {report.current.completedGoals} of {report.current.totalGoals} targets complete
              </span>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <section className={panel}>
              <TrendingUp className="mb-4 text-emerald-400" size={24} />
              <p className="text-sm text-zinc-400">Weekly average</p>
              <h3 className="mt-2 text-3xl font-bold">{report.weeklyAverage}%</h3>
              <p className="mt-2 text-xs text-zinc-500">Last seven calendar days</p>
            </section>

            <section className={panel}>
              <Flame className="mb-4 text-orange-400" size={24} />
              <p className="text-sm text-zinc-400">Activity streak</p>
              <h3 className="mt-2 text-3xl font-bold">{report.streak} days</h3>
              <p className="mt-2 text-xs text-zinc-500">Consecutive active days</p>
            </section>

            <section className={panel}>
              <CalendarDays className="mb-4 text-blue-400" size={24} />
              <p className="text-sm text-zinc-400">Active days</p>
              <h3 className="mt-2 text-3xl font-bold">{report.activeDays}/7</h3>
              <p className="mt-2 text-xs text-zinc-500">Days with recorded activity</p>
            </section>

            <section className={panel}>
              <Target className="mb-4 text-violet-400" size={24} />
              <p className="text-sm text-zinc-400">Best recent day</p>
              <h3 className="mt-2 text-2xl font-bold">
                {report.bestDay ? formatDate(report.bestDay.date) : 'Not enough data'}
              </h3>
              <p className="mt-2 text-xs text-zinc-500">
                {report.bestDay
                  ? `${report.bestDay.score}% Discipline Score`
                  : 'Keep recording your progress'}
              </p>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className={panel}>
              <TrendingUp className="mb-4 text-emerald-400" />
              <p className="text-sm text-zinc-400">Strongest daily habit</p>
              <h3 className="mt-2 text-xl font-bold">
                {report.strongest?.title || 'Still learning your habits'}
              </h3>
              <p className="mt-3 text-sm text-zinc-400">
                {report.strongest
                  ? `${report.strongest.average}% average target progress across ${report.strongest.days} eligible past days.`
                  : 'Record more daily activities to discover your strongest habits.'}
              </p>
            </section>

            <section className={panel}>
              <Target className="mb-4 text-amber-400" />
              <p className="text-sm text-zinc-400">Improvement opportunity</p>
              <h3 className="mt-2 text-xl font-bold">
                {report.weakest?.title || 'No clear opportunity yet'}
              </h3>
              <p className="mt-3 text-sm text-zinc-400">
                {report.weakest
                  ? `${report.weakest.average}% average progress. Try giving this habit a dedicated time in your day.`
                  : 'Continue tracking your goals to identify useful improvements.'}
              </p>
            </section>
          </div>

          <section className={panel}>
            <div className="mb-6 flex items-center gap-3">
              <Brain className="text-violet-400" />
              <h2 className="text-xl font-bold">Recommended priorities</h2>
            </div>

            {report.priorities.length === 0 && (
              <p className="text-zinc-400">
                No unfinished priorities to recommend right now.
              </p>
            )}

            <div className="space-y-4">
              {report.priorities.map((goal, index) => (
                <div key={goal.goalId} className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 font-bold text-violet-400">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{goal.title}</h3>
                      <p className="mt-1 text-sm text-zinc-400">
                        {goal.trackingType === 'completion'
                          ? 'Complete this goal'
                          : `${Number(goal.remaining.toFixed(2))} ${goal.unit || 'units'} remaining`}
                        {' - '}{goal.frequency} target
                      </p>
                    </div>

                    <span className="text-sm font-semibold text-violet-400">
                      {goal.percentage}%
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-violet-500"
                      style={{ width: `${goal.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <Link to="/goals" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-violet-400">
              View my goals <ArrowRight size={16} />
            </Link>
          </section>

          <section className={panel}>
            <h2 className="text-xl font-bold">Your seven-day rhythm</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Daily Discipline Scores, including today.
            </p>

            <div className="mt-8 grid grid-cols-7 gap-3">
              {report.history.map((day, index) => (
                <div key={day.date} className="flex flex-col items-center gap-3">
                  <span className="text-xs text-zinc-400">
                    {day.totalGoals ? `${day.score}%` : 'N/A'}
                  </span>

                  <div className="flex h-36 w-full items-end overflow-hidden rounded-xl bg-white/5">
                    <div
                      className={`w-full rounded-xl ${index === 6 ? 'bg-violet-500' : 'bg-violet-500/40'}`}
                      style={{ height: `${day.score}%` }}
                    />
                  </div>

                  <span className="text-xs text-zinc-400">
                    {new Date(`${day.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className={panel}>
            <div className="flex items-start gap-4">
              <HeartPulse className="shrink-0 text-pink-400" size={28} />
              <div>
                <h2 className="text-xl font-bold">Comeback Engine</h2>
                <p className="mt-3 leading-relaxed text-zinc-400">
                  {report.comeback
                    ? 'You have had a break from recording activities. Begin again with one achievable action. Consistency matters more than perfection.'
                    : 'Protect your momentum by keeping your routine manageable. If you miss a day, return without guilt and start again.'}
                </p>
                <Link to="/focus" className="mt-4 inline-flex items-center gap-2 text-sm text-violet-400">
                  Start a focus session <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </section>

          <footer className="flex items-start gap-3 rounded-2xl border border-emerald-500/10 bg-emerald-500/5 p-5">
            <ShieldCheck className="shrink-0 text-emerald-400" size={22} />
            <div>
              <p className="text-sm font-medium text-emerald-400">
                Private, offline intelligence
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Insights are calculated on your device using explainable rules and locally stored activity data. No external AI service is required.
              </p>
            </div>
          </footer>
        </>
      )}
    </div>
  )
}

