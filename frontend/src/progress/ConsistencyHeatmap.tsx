import type { DisciplineSummary } from '../activities/activityTypes'

interface Props {
  summaries: DisciplineSummary[]
}

function scoreColor(score: number | null) {
  if (score === null) return '#24242e'
  if (score === 0) return '#30303a'
  if (score < 25) return '#35254f'
  if (score < 50) return '#503480'
  if (score < 75) return '#6941b8'
  return '#8b5cf6'
}

export default function ConsistencyHeatmap({
  summaries,
}: Props) {
  const ordered = [...summaries].sort(
    (a, b) => a.date.localeCompare(b.date)
  )

  const offset = ordered.length
    ? (new Date(
        `${ordered[0].date}T12:00:00`
      ).getDay() + 6) % 7
    : 0

  return (
    <section className="rounded-3xl border border-white/5 bg-[#17181e] p-6">
      <h2 className="text-xl font-semibold">
        Consistency heatmap
      </h2>

      <p className="mt-1 text-sm text-zinc-400">
        Every day is another opportunity to grow.
      </p>

      <div className="mt-6 grid max-w-2xl grid-cols-7 gap-2">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          .map(day => (
            <div
              key={day}
              className="text-center text-xs text-zinc-500"
            >
              {day}
            </div>
          ))}

        {Array.from({ length: offset }, (_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {ordered.map(day => {
          const score = day.totalGoals ? day.score : null

          return (
            <div
              key={day.date}
              title={`${day.date}: ${
                score === null
                  ? 'No eligible goals'
                  : `${score}% discipline`
              }`}
              className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-white/5 p-2 sm:min-h-16"
              style={{ background: scoreColor(score) }}
            >
              <span className="text-xs text-zinc-300">
                {Number(day.date.slice(-2))}
              </span>

              <span className="mt-1 text-xs font-semibold">
                {score === null ? '--' : `${score}%`}
              </span>
            </div>
          )
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        Less

        {[0, 15, 35, 60, 90].map(score => (
          <span
            key={score}
            className="h-4 w-4 rounded"
            style={{ background: scoreColor(score) }}
          />
        ))}

        More

        <span className="ml-3">
          -- No eligible goals
        </span>
      </div>
    </section>
  )
}
