import { readLocalGoals } from './offlineGoals'

import {
  readLocalActivities,
  localToday,
  periodStart,
} from './offlineActivities'

import type {
  DisciplineSummary,
  GoalProgress,
} from '../activities/activityTypes'

export async function calculateLocalSummary(
  userId: string,
  date = localToday()
): Promise<DisciplineSummary> {
  if (date > localToday()) {
    throw new Error(
      'Progress date cannot be in the future'
    )
  }

  const goals = await readLocalGoals(userId)

  const activities =
    await readLocalActivities(userId)

  const progress: GoalProgress[] = goals
    .filter(goal =>
      goal.isActive &&
      !goal.deletedAt &&
      goal.startDate <= date &&
      (!goal.endDate || goal.endDate >= date)
    )
    .map(goal => {
      const start = periodStart(
        date,
        goal.frequency
      )

      const achieved = activities
        .filter(activity =>
          activity.goalId === goal.id &&
          !activity.deletedAt &&
          activity.activityDate >= start &&
          activity.activityDate <= date &&
          activity.activityDate >= goal.startDate &&
          (
            !goal.endDate ||
            activity.activityDate <= goal.endDate
          )
        )
        .reduce(
          (sum, activity) => sum + activity.value,
          0
        )

      return {
        goalId: goal.id,
        title: goal.title,
        category: goal.category,
        trackingType: goal.trackingType,
        frequency: goal.frequency,
        target: goal.target,
        achieved,
        unit: goal.unit,
        weight: goal.weight,
        percentage: Math.round(
          Math.min(100, achieved / goal.target * 100)
        ),
        completed: achieved >= goal.target,
      }
    })

  const totalWeight = progress.reduce(
    (sum, goal) => sum + goal.weight,
    0
  )

  const weightedProgress = progress.reduce(
    (sum, goal) =>
      sum +
      Math.min(1, goal.achieved / goal.target) *
      goal.weight,
    0
  )

  const score = totalWeight > 0
    ? Math.round(
        weightedProgress / totalWeight * 100
      )
    : 0

  const completedGoals = progress.filter(
    goal => goal.completed
  ).length

  return {
    date,
    score,
    totalGoals: progress.length,
    completedGoals,
    remainingGoals:
      progress.length - completedGoals,
    goals: progress,
  }
}
