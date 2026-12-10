import { offlineDb } from './offlineDb'
import { readLocalGoals } from './offlineGoals'
import type {
  Activity,
  ActivityInput,
} from '../activities/activityTypes'

export function localToday(): string {
  const date = new Date()

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function periodStart(
  date: string,
  frequency: string
): string {
  if (frequency === 'monthly') {
    return date.slice(0, 7) + '-01'
  }

  if (frequency === 'weekly') {
    const day = new Date(date + 'T00:00:00Z')

    day.setUTCDate(
      day.getUTCDate() -
      ((day.getUTCDay() + 6) % 7)
    )

    return day.toISOString().slice(0, 10)
  }

  return date
}

export async function readLocalActivities(
  userId: string
): Promise<Activity[]> {
  const cached = await offlineDb.responses.get([
    userId,
    '/activities',
  ])

  if (!cached) {
    throw new Error(
      'Load activity history online before recording offline.'
    )
  }

  const response = cached.data as {
    activities: Activity[]
  }

  return response.activities.filter(
    activity => !activity.deletedAt
  )
}

export async function mutateLocalActivity(
  userId: string,
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload?: Partial<ActivityInput>
) {
  return offlineDb.transaction(
    'rw',
    offlineDb.activities,
    offlineDb.responses,
    offlineDb.syncQueue,
    async () => {
      const activities =
        await readLocalActivities(userId)

      const goals = await readLocalGoals(userId)

      const now = new Date().toISOString()

      let activity: Activity
      let id: string

      if (method === 'POST') {
        const input = payload as ActivityInput

        id = input.id || crypto.randomUUID()

        activity = {
          id,
          userId,
          goalId: input.goalId,
          value: input.value,
          activityDate:
            input.activityDate || localToday(),
          notes: input.notes?.trim() || null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        }

        if (activities.some(item => item.id === id)) {
          throw new Error('Activity ID already exists')
        }

        payload = {
          id,
          goalId: activity.goalId,
          value: activity.value,
          activityDate: activity.activityDate,
          notes: activity.notes,
        }
      } else {
        id = path.split('/')[2]

        const existing = activities.find(
          item => item.id === id
        )

        if (!existing) {
          throw new Error(
            'Activity is not available locally'
          )
        }

        activity = {
          ...existing,
          ...(method === 'PATCH' ? payload : {}),
          id,
          userId,
          updatedAt: now,
        }

        if (method === 'DELETE') {
          activity.deletedAt = now
        }
      }

      if (method !== 'DELETE') {
        const goal = goals.find(
          item => item.id === activity.goalId
        )

        if (!goal || !goal.isActive) {
          throw new Error(
            'Goal is unavailable or inactive'
          )
        }

        if (
          !Number.isFinite(activity.value) ||
          activity.value < 0.01 ||
          activity.value > 9999999999.99 ||
          Number(activity.value.toFixed(2)) !==
            activity.value
        ) {
          throw new Error('Invalid activity value')
        }

        const parsedDate = new Date(
          activity.activityDate + 'T00:00:00Z'
        )

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(
            activity.activityDate
          ) ||
          activity.activityDate.startsWith('0000') ||
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !==
            activity.activityDate
        ) {
          throw new Error('Invalid activity date')
        }

        if (
          activity.activityDate > localToday() ||
          activity.activityDate < goal.startDate ||
          (
            goal.endDate &&
            activity.activityDate > goal.endDate
          )
        ) {
          throw new Error(
            'Activity date is outside the allowed period'
          )
        }

        if (
          activity.notes !== null &&
          (
            typeof activity.notes !== 'string' ||
            activity.notes.length > 2000
          )
        ) {
          throw new Error('Invalid activity notes')
        }

        activity.notes = activity.notes?.trim() || null

        if (goal.trackingType === 'completion') {
          if (activity.value !== 1) {
            throw new Error(
              'Completion activities require a value of 1'
            )
          }

          const start = periodStart(
            activity.activityDate,
            goal.frequency
          )

          const duplicate = activities.some(item =>
            item.id !== id &&
            item.goalId === goal.id &&
            periodStart(
              item.activityDate,
              goal.frequency
            ) === start
          )

          if (duplicate) {
            throw new Error(
              'Goal already completed for this period'
            )
          }
        }
      }

      const updatedActivities = activities.filter(
        item => item.id !== id
      )

      if (method !== 'DELETE') {
        updatedActivities.unshift(activity)
      }

      updatedActivities.sort((a, b) =>
        b.activityDate.localeCompare(a.activityDate) ||
        b.createdAt.localeCompare(a.createdAt)
      )

      await offlineDb.activities.put({
        userId,
        id,
        goalId: activity.goalId,
        activityDate: activity.activityDate,
        data: activity,
      })

      await offlineDb.responses.put({
        userId,
        key: '/activities',
        data: {
          success: true,
          count: updatedActivities.length,
          activities: updatedActivities,
        },
        updatedAt: Date.now(),
      })

      await offlineDb.syncQueue.add({
        id: crypto.randomUUID(),
        userId,
        entity: 'activity',
        entityId: id,
        method,
        path,
        payload,
        createdAt: Date.now(),
        attempts: 0,
      })

      console.info(
        'GoalFlow queued offline activity:',
        method,
        path
      )

      return {
        success: true,
        activity,
        pendingSync: true,
      }
    }
  )
}
