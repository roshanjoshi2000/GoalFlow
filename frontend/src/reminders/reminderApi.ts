import { offlineRequest } from '../offline/offlineRequest'
import type { Reminder, ReminderInput } from './reminderTypes'

export const reminderApi = {
  async list(token: string) {
    const data = await offlineRequest<{
      success: boolean
      reminders: Reminder[]
    }>(token, '/reminders')

    return data.reminders
  },

  async create(token: string, input: ReminderInput) {
    const data = await offlineRequest<{
      success: boolean
      reminder: Reminder
    }>(token, '/reminders', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        id: input.id || crypto.randomUUID(),
      }),
    })

    return data.reminder
  },

  async update(
    token: string,
    id: string,
    input: Partial<Omit<ReminderInput, 'id'>>
  ) {
    const data = await offlineRequest<{
      success: boolean
      reminder: Reminder
    }>(token, `/reminders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })

    return data.reminder
  },

  async remove(token: string, id: string) {
    await offlineRequest(token, `/reminders/${id}`, {
      method: 'DELETE',
    })
  },
}
