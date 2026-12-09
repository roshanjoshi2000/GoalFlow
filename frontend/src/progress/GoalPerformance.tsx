import { Target, Trophy } from 'lucide-react'
import type {
  DisciplineSummary,
  GoalProgress,
} from '../activities/activityTypes'

interface Props {
  summaries: DisciplineSummary[]
}

interface Performance {
  goal: GoalProgress
  total: number
  samples: number
}

export default function GoalPerformance({ summaries }: Props) {
  const grouped = new Map<string, Performance>()

  for (const day of summaries) {
    for (const goal of day.goals) {
      const existing = grouped.get(goal.goalId)

      const percentage = Math.max(
        0,
        Math.min(100, goal.percentage)
      )

      if (existing) {
        existing.total += percentage
        existing.samples += 1
        existing.goal = goal
      } else {
        grouped.set(goal.goalId, {
          goal,
          total: percentage,
          samples: 1,
        })
      }
    }
  }

  const performance = Array.from(grouped.values())
    .map(item => ({
      ...item,
      score: Math.round(item.total / item.samples),
    }))
    .sort((a, b) => b.score - a.score)

  const completed = performance.filter(
    item => item.score === 100
  ).length

  const strongest = performance[0]

  return (
    <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Target className="text-violet-400" size={24} />
            <h2 className="text-xl font-semibold">
              Individual goal performance
            </h2>
          </div>

          <p className="mt-2 text-sm text-zinc-400">
            Average goal progress across the selected reporting period.
          </p>
        </div>

        <div className="rounded-xl bg-violet-500/10 px-4 py-2 text-sm text-violet-300">
          {performance.length} goals evaluated
        </div>
      </div>

      {performance.length > 0 ? (
        <>
          <div className="my-6 grid gap-3 sm:grid-cols-3">

            <div className="rounded-2xl bg-white/5 p-4">
              <p className="text-xs text-zinc-400">
                Fully achieved average
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-400">
                {completed}
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 p-4">
              <p className="text-xs text-zinc-400">
                Below full achievement
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-400">
                {performance.length - completed}
              </p>
            </div>

            <div className="rounded-2xl bg-violet-500/10 p-4">
              <div className="flex items-center gap-2 text-xs text-violet-300">
                <Trophy size={15} />
                Strongest goal
              </div>
              <p className="mt-2 truncate font-semibold">
                {strongest.goal.title}
              </p>
              <p className="mt-1 text-sm text-violet-300">
                {strongest.score}%
              </p>
            </div>

          </div>

          <div className="space-y-6">
            {performance.map(({ goal, score, samples }) => {

              const color =
                score === 100
                  ? '#34d399'
                  : score >= 50
                    ? '#a78bfa'
                    : '#f59e0b'

              return (
                <div key={goal.goalId}>

                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">
                        {goal.title}
                      </p>

                      <p className="mt-1 text-xs capitalize text-zinc-500">
                        {goal.category} · {goal.frequency}
                      </p>
                    </div>

                    <span
                      className="text-lg font-semibold"
                      style={{ color }}
                    >
                      {score}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={goal.title}
                    aria-valuenow={score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 overflow-hidden rounded-full bg-white/10"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${score}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
                    <span>
                      Target: {goal.target} {goal.unit || ''}
                    </span>

                    <span>
                      {samples} eligible {samples === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                </div>
              )
            })}
          </div>

          <p className="mt-6 text-xs leading-relaxed text-zinc-500">
            Each score represents the average of eligible daily
            progress snapshots. Weekly and monthly goals retain
            their original target frequency.
          </p>
        </>
      ) : (
        <div className="py-10 text-center text-sm text-zinc-500">
          No eligible goals for this reporting period.
        </div>
      )}

    </section>
  )
}
