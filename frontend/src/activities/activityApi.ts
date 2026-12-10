import type {
  Activity,
  ActivityInput,
  DisciplineSummary,
} from './activityTypes'

import { offlineRequest as request } from '../offline/offlineRequest'

export const activityApi = {
  async list(
    token: string,
    filters: {
      goalId?: string
      from?: string
      to?: string
    } = {}
  ): Promise<Activity[]> {
    const query = new URLSearchParams()

    if (filters.goalId) query.set('goalId', filters.goalId)
    if (filters.from) query.set('from', filters.from)
    if (filters.to) query.set('to', filters.to)

    const result = await request<{
      activities: Activity[]
    }>(
      token,
      `/activities${query.size ? `?${query}` : ''}`
    )

    return result.activities
  },

  async summary(
    token: string,
    date?: string
  ): Promise<DisciplineSummary> {
    const result = await request<{
      summary: DisciplineSummary
    }>(
      token,
      `/activities/summary${date ? `?date=${date}` : ''}`
    )

    return result.summary
  },

  async create(
    token: string,
    input: ActivityInput
  ): Promise<Activity> {
    const result = await request<{
      activity: Activity
    }>(token, '/activities', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        id: input.id || crypto.randomUUID(),
      }),
    })

    return result.activity
  },

  async update(
    token: string,
    id: string,
    input: Partial<
      Pick<ActivityInput, 'value' | 'notes' | 'activityDate'>
    >
  ): Promise<Activity> {
    const result = await request<{
      activity: Activity
    }>(token, `/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })

    return result.activity
  },

  async remove(
    token: string,
    id: string
  ): Promise<void> {
    await request(
      token,
      `/activities/${id}`,
      { method: 'DELETE' }
    )
  },
}

