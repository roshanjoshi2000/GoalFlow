import type {
  Activity,
  ActivityInput,
  DisciplineSummary,
} from './activityTypes'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

async function request<T>(
  token: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(
    `${API_URL}${path}`,
    {
      ...options,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    }
  )

  const data = await response.json().catch(() => null)

  if (!response.ok || !data || data.success === false) {
    throw new Error(
      data?.message || 'Unable to complete activity operation'
    )
  }

  return data as T
}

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
