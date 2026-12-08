
import {
  Flame,
  Target,
  Clock,
  Sunrise,
  BookOpen,
  Brain,
  Heart,
  CheckCircle2,
  Circle,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react'

const stats = [
  {
    label: 'Current streak',
    value: '7 days',
    icon: Flame,
    color: 'text-orange-400',
  },
  {
    label: 'Goals completed',
    value: '4 / 6',
    icon: Target,
    color: 'text-violet-400',
  },
  {
    label: 'Focus time',
    value: '90 min',
    icon: Clock,
    color: 'text-cyan-400',
  },
]

const routines = [
  {
    title: 'Wake up early',
    detail: 'Before 6:30 AM',
    progress: 100,
    icon: Sunrise,
  },
  {
    title: 'Read something meaningful',
    detail: '15 / 20 pages',
    progress: 75,
    icon: BookOpen,
  },
  {
    title: 'Deep focus',
    detail: '90 / 120 minutes',
    progress: 75,
    icon: Brain,
  },
  {
    title: 'Daily reflection',
    detail: 'Not completed',
    progress: 0,
    icon: Heart,
  },
]

const weeklyProgress = [65, 78, 58, 91, 85, 76, 82]
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function DashboardPage() {
  return (
    <div className="space-y-6">

      {/* Welcome section */}
      <section>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-violet-400">
          Your personal growth journey
        </p>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Make today count.
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Small actions. Meaningful progress.
        </p>
      </section>

      {/* Discipline score */}
      <section className="rounded-3xl border border-violet-500/15 bg-gradient-to-br from-[#20182f] to-[#14151b] p-6">

        <div className="flex flex-col items-center gap-8 sm:flex-row">

          <div className="relative h-44 w-44 shrink-0">

            <svg viewBox="0 0 160 160" className="h-full w-full">

              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="#342b43"
                strokeWidth="10"
              />

              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="#a78bfa"
                strokeWidth="10"
                strokeDasharray="350.35 427.26"
                strokeLinecap="round"
                transform="rotate(-90 80 80)"
              />

              <circle
                cx="80"
                cy="80"
                r="51"
                fill="none"
                stroke="#243b34"
                strokeWidth="9"
              />

              <circle
                cx="80"
                cy="80"
                r="51"
                fill="none"
                stroke="#6ee7b7"
                strokeWidth="9"
                strokeDasharray="240.33 320.44"
                strokeLinecap="round"
                transform="rotate(-90 80 80)"
              />

            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">

              <span className="text-5xl font-bold">82</span>

              <span className="mt-1 text-[10px] uppercase tracking-widest text-zinc-400">
                Discipline
              </span>

            </div>
          </div>

          <div className="text-center sm:text-left">

            <p className="mb-2 text-sm font-medium text-violet-400">
              Your daily score
            </p>

            <h2 className="text-2xl font-semibold">
              You're building momentum.
            </h2>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
              Every action brings you closer to the person
              you want to become. Stay consistent and make
              progress one day at a time.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-4 py-2 text-sm text-violet-300">
              <ArrowUpRight size={16} />
              82 / 100 points
            </div>

          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-white/5 bg-[#17181e] p-5"
          >
            <stat.icon size={23} className={stat.color} />

            <h3 className="mt-4 text-2xl font-bold">
              {stat.value}
            </h3>

            <p className="mt-1 text-sm text-zinc-400">
              {stat.label}
            </p>
          </article>
        ))}

      </section>

      {/* Routine and weekly progress */}
      <div className="grid gap-6 xl:grid-cols-5">

        <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5 xl:col-span-3">

          <div className="mb-6">
            <h2 className="text-xl font-semibold">
              Today's routine
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Show up for yourself today.
            </p>
          </div>

          <div className="space-y-5">

            {routines.map((routine) => (
              <article
                key={routine.title}
                className="flex items-center gap-4"
              >

                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                  <routine.icon size={22} />
                </div>

                <div className="min-w-0 flex-1">

                  <h3 className="text-sm font-medium">
                    {routine.title}
                  </h3>

                  <p className="mt-1 text-xs text-zinc-400">
                    {routine.detail}
                  </p>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">

                    <div
                      className="h-full rounded-full bg-violet-400 transition-all duration-500"
                      style={{ width: `${routine.progress}%` }}
                    />

                  </div>

                </div>

                {routine.progress === 100 ? (
                  <CheckCircle2
                    size={23}
                    className="shrink-0 text-emerald-400"
                  />
                ) : (
                  <Circle
                    size={23}
                    className="shrink-0 text-zinc-600"
                  />
                )}

              </article>
            ))}

          </div>
        </section>

        <section className="rounded-3xl border border-white/5 bg-[#17181e] p-5 xl:col-span-2">

          <h2 className="text-xl font-semibold">
            Weekly discipline
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            Consistency over perfection.
          </p>

          <div className="mt-6 flex items-baseline gap-2">
            <span className="text-4xl font-bold">76%</span>
            <span className="text-sm text-zinc-400">
              Weekly average
            </span>
          </div>

          <div className="mt-8 flex h-40 items-end justify-between gap-2">

            {weeklyProgress.map((value, index) => (
              <div
                key={days[index]}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >

                <div className="flex min-h-0 w-full flex-1 items-end">

                  <div
                    title={`${days[index]}: ${value}%`}
                    className={`w-full rounded-t-lg ${
                      index === 6
                        ? 'bg-violet-400'
                        : 'bg-violet-500/30'
                    }`}
                    style={{ height: `${value}%` }}
                  />

                </div>

                <span className="text-[10px] text-zinc-400">
                  {days[index]}
                </span>

              </div>
            ))}

          </div>
        </section>

      </div>

      {/* Intelligence preview */}
      <section className="rounded-2xl border border-violet-500/15 bg-violet-500/5 p-5">

        <div className="flex items-start gap-4">

          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
            <Sparkles size={22} />
          </div>

          <div>
            <h2 className="font-semibold">
              Flow Intelligence
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Focus on consistency rather than perfection.
              Completing one more meaningful activity today
              can help you build a stronger routine.
            </p>

            <span className="mt-3 inline-block text-xs text-violet-400">
              Preview · Personalised insights coming soon
            </span>
          </div>

        </div>
      </section>

      <footer className="py-4 text-center text-xs text-zinc-500">
        Inspired by ISKCON's Sadhana Chart.
        <br />
        Discipline. Accountability. Growth.
      </footer>

    </div>
  )
}
