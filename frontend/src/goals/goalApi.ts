import type { Goal, GoalInput } from './goalTypes'

import { offlineRequest as request } from '../offline/offlineRequest'

export const goalApi = {
  async list(token: string): Promise<Goal[]> {
    const result = await request<{
      success: boolean
      goals: Goal[]
    }>(token, '/goals')

    return result.goals
  },

  async get(token: string, id: string): Promise<Goal> {
    const result = await request<{
      success: boolean
      goal: Goal
    }>(token, `/goals/${id}`)

    return result.goal
  },

  async create(
    token: string,
    input: GoalInput
  ): Promise<Goal> {
    const result = await request<{
      success: boolean
      goal: Goal
    }>(token, '/goals', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        id: input.id || crypto.randomUUID(),
      }),
    })

    return result.goal
  },

  async update(
    token: string,
    id: string,
    input: Partial<Omit<GoalInput, 'id'>>
  ): Promise<Goal> {
    const result = await request<{
      success: boolean
      goal: Goal
    }>(token, `/goals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })

    return result.goal
  },

  async remove(
    token: string,
    id: string
  ): Promise<void> {
    await request(
      token,
      `/goals/${id}`,
      { method: 'DELETE' }
    )
  },
}

