import { localDate } from '../activities/dateUtils'
import type { DisciplineSummary } from '../activities/activityTypes'

export type ProgressPeriod = 'daily' | 'weekly' | 'monthly'

export function getPeriodDates(
  period: ProgressPeriod,
  anchor: string
): string[] {
  const selected = new Date(`${anchor}T12:00:00`)
  const start = new Date(selected)
  const end = new Date(selected)

  if (period === 'weekly') {
    start.setDate(
      selected.getDate() - ((selected.getDay() + 6) % 7)
    )
    end.setTime(start.getTime())
    end.setDate(start.getDate() + 6)
  }

  if (period === 'monthly') {
    start.setDate(1)
    end.setMonth(end.getMonth() + 1, 0)
  }

  const dates: string[] = []
  const today = localDate()

  for (
    const date = new Date(start);
    date <= end;
    date.setDate(date.getDate() + 1)
  ) {
    const value = localDate(date)
    if (value <= today) dates.push(value)
  }

  return dates
}

export function analyseProgress(
  summaries: DisciplineSummary[]
) {
  const eligible = summaries.filter(
    day => day.totalGoals > 0
  )

  const average = eligible.length
    ? Math.round(
        eligible.reduce(
          (sum, day) => sum + day.score, 0
        ) / eligible.length
      )
    : null

  const best = eligible.reduce<DisciplineSummary | null>(
    (current, day) =>
      !current || day.score > current.score
        ? day
        : current,
    null
  )

  const perfectDays = eligible.filter(
    day => day.completedGoals === day.totalGoals
  ).length

  const activeDays = eligible.filter(
    day => day.goals.some(goal => goal.achieved > 0)
  ).length

  let longestStreak = 0
  let streak = 0

  const categories = new Map<
    string,
    { progress: number; weight: number }
  >()

  for (const day of summaries) {
    const dailyGoals = day.goals.filter(
      goal => goal.frequency === 'daily'
    )

    if (dailyGoals.some(goal => goal.achieved > 0)) {
      streak++
      longestStreak = Math.max(longestStreak, streak)
    } else {
      streak = 0
    }

    for (const goal of day.goals) {
      const category = categories.get(goal.category) ?? {
        progress: 0,
        weight: 0,
      }

      category.progress +=
        Math.min(1, goal.achieved / goal.target) * goal.weight

      category.weight += goal.weight

      categories.set(goal.category, category)
    }
  }

  return {
    average,
    best,
    perfectDays,
    activeDays,
    eligibleDays: eligible.length,
    longestStreak,
    categories: Array.from(categories.entries())
      .map(([name, value]) => ({
        name,
        score: Math.round(
          value.progress / value.weight * 100
        ),
      }))
      .sort((a, b) => b.score - a.score),
  }
}
