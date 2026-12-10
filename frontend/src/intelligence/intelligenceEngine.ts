import { calculateLocalSummary } from '../offline/offlineSummary'
import { readLocalActivities, localToday } from '../offline/offlineActivities'

function previousDate(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export async function generateIntelligence(userId: string) {
  const today = localToday()

  const [history, activities] = await Promise.all([
    Promise.all(
      Array.from({ length: 7 }, (_, index) =>
        calculateLocalSummary(userId, previousDate(6 - index))
      )
    ),
    readLocalActivities(userId),
  ])

  const current = history[6]

  const eligibleDays = history.filter(day => day.totalGoals > 0)

  const weeklyAverage = eligibleDays.length
    ? Math.round(
        eligibleDays.reduce((sum, day) => sum + day.score, 0)
        / eligibleDays.length
      )
    : 0

  const completedDays = history.slice(0, -1)

  const bestDay = completedDays
    .filter(day => day.totalGoals > 0 && day.score > 0)
    .sort((a, b) => b.score - a.score)[0] || null

  const habits = current.goals
    .filter(goal => goal.frequency === 'daily')
    .map(goal => {
      const records = completedDays.flatMap(day =>
        day.goals.filter(item => item.goalId === goal.goalId)
      )

      return {
        goalId: goal.goalId,
        title: goal.title,
        category: goal.category,
        days: records.length,
        average: records.length
          ? Math.round(
              records.reduce((sum, item) => sum + item.percentage, 0)
              / records.length
            )
          : 0,
      }
    })
    .filter(goal => goal.days >= 2)
    .sort((a, b) => b.average - a.average)

  const strongest = habits.find(goal => goal.average > 0) || null

  const weakest = [...habits]
    .reverse()
    .find(goal => goal.average < 100) || null

  const priorities = current.goals
    .filter(goal => !goal.completed)
    .map(goal => ({
      ...goal,
      remaining: Math.max(0, goal.target - goal.achieved),
      priority: goal.weight * (1 - goal.achieved / goal.target),
    }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)

  const activityDates = new Set(
    activities
      .filter(activity => !activity.deletedAt && activity.activityDate <= today)
      .map(activity => activity.activityDate)
  )

  let streak = 0
  let offset = activityDates.has(today) ? 0 : 1

  while (activityDates.has(previousDate(offset))) {
    streak++
    offset++
  }

  const lastActivity = [...activityDates].sort().reverse()[0] || null

  const comeback = lastActivity !== null &&
    lastActivity < previousDate(1)

  let headline = 'Small steps. Stronger habits.'
  let message = 'Choose one meaningful action and build momentum today.'

  if (current.totalGoals === 0) {
    headline = 'Every journey starts somewhere.'
    message = 'Create your first goal or adopt a goal package to unlock personalised insights.'
  } else if (comeback) {
    headline = 'Today is a fresh start.'
    message = 'A break does not erase your progress. Start with one manageable goal and rebuild your rhythm.'
  } else if (current.completedGoals === current.totalGoals) {
    headline = 'You showed up for yourself.'
    message = 'All your current targets are complete. Take a moment to recognise your achievement.'
  } else if (current.score >= 75) {
    headline = 'You are building real momentum.'
    message = 'Your progress is strong. Finish your remaining priorities without overwhelming yourself.'
  } else if (current.score >= 40) {
    headline = 'Keep your momentum going.'
    message = 'You have made meaningful progress. Focus on one unfinished priority next.'
  } else if (current.score > 0) {
    headline = 'Progress begins with showing up.'
    message = 'You have already started. Small, consistent actions can move you closer to your targets.'
  }

  return {
    current,
    history,
    weeklyAverage,
    bestDay,
    strongest,
    weakest,
    priorities,
    streak,
    comeback,
    headline,
    message,
    activeDays: history.filter(day => activityDates.has(day.date)).length,
  }
}

export type IntelligenceReport = Awaited<
  ReturnType<typeof generateIntelligence>
>
