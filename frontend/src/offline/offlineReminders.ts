import { offlineDb } from './offlineDb'
import { readLocalGoals } from './offlineGoals'
import type {
  Reminder,
  ReminderInput,
} from '../reminders/reminderTypes'

export async function readLocalReminders(userId: string) {
  const cached = await offlineDb.responses.get([
    userId,
    '/reminders',
  ])

  if (!cached) {
    throw new Error('Reminder data is not available offline yet.')
  }

  const data = cached.data as {
    reminders: Reminder[]
  }

  return data.reminders.filter(item => !item.deletedAt)
}

export async function mutateLocalReminder(
  userId: string,
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload?: Partial<ReminderInput>
) {
  return offlineDb.transaction(
    'rw',
    offlineDb.responses,
    offlineDb.syncQueue,
    async () => {
      const reminders = await readLocalReminders(userId)
      const now = new Date().toISOString()

      const id = method === 'POST'
        ? payload?.id || crypto.randomUUID()
        : path.split('/')[2]

      const existing = reminders.find(item => item.id === id)

      if (method !== 'POST' && !existing) {
        throw new Error('Reminder not found.')
      }

      if (method === 'POST' && existing) {
        throw new Error('Reminder already exists.')
      }

      let reminder: Reminder

      if (method === 'DELETE') {
        reminder = {
          ...existing!,
          deletedAt: now,
          updatedAt: now,
          isEnabled: false,
        }
      } else {
        const input = {
          ...existing,
          ...payload,
        }

        const title = input.title?.trim() || ''
        const message = input.message?.trim() || null
        const time = input.reminderTime?.slice(0, 5) || ''
        const days = input.repeatDays || []

        if (!title || title.length > 150) {
          throw new Error('Enter a valid reminder title.')
        }

        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
          throw new Error('Enter a valid reminder time.')
        }

        if (
          !days.length ||
          days.some(day =>
            !Number.isInteger(day) || day < 1 || day > 7
          )
        ) {
          throw new Error('Select at least one weekday.')
        }

        if (input.goalId) {
          const goals = await readLocalGoals(userId)

          if (!goals.some(goal => goal.id === input.goalId)) {
            throw new Error('Linked goal not found.')
          }
        }

        reminder = {
          id,
          userId,
          goalId: input.goalId || null,
          title,
          message,
          reminderTime: `${time}:00`,
          repeatDays: [...new Set(days)].sort((a, b) => a - b),
          isEnabled: input.isEnabled ?? true,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
          deletedAt: null,
        }
      }

      const updated = reminders.filter(item => item.id !== id)

      if (method !== 'DELETE') {
        updated.push(reminder)
      }

      updated.sort((a, b) =>
        a.reminderTime.localeCompare(b.reminderTime)
      )

      await offlineDb.responses.put({
        userId,
        key: '/reminders',
        data: {
          success: true,
          reminders: updated,
        },
        updatedAt: Date.now(),
      })

      if (method === 'DELETE') {
        await offlineDb.responses.delete([
          userId,
          `/reminders/${id}`,
        ])
      } else {
        await offlineDb.responses.put({
          userId,
          key: `/reminders/${id}`,
          data: {
            success: true,
            reminder,
          },
          updatedAt: Date.now(),
        })
      }

      const pending = await offlineDb.syncQueue
        .where('userId')
        .equals(userId)
        .toArray()

      const createdAt = Math.max(
        Date.now(),
        ...pending.map(item => item.createdAt + 1)
      )

      const body = method === 'DELETE'
        ? undefined
        : {
            ...(method === 'POST' ? { id } : {}),
            goalId: reminder.goalId,
            title: reminder.title,
            message: reminder.message,
            reminderTime: reminder.reminderTime.slice(0, 5),
            repeatDays: reminder.repeatDays,
            isEnabled: reminder.isEnabled,
          }

      await offlineDb.syncQueue.add({
        id: crypto.randomUUID(),
        userId,
        entity: 'reminder',
        entityId: id,
        method,
        path,
        payload: body,
        createdAt,
        attempts: 0,
      })

      console.info(
        'GoalFlow queued offline reminder:',
        method,
        reminder.title
      )

      return {
        success: true,
        pendingSync: true,
        reminder,
      }
    }
  )
}
