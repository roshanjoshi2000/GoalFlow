import { offlineDb } from './offlineDb'
import type { Goal, GoalInput } from '../goals/goalTypes'

function today(): string {
  const date = new Date()

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export async function readLocalGoals(
  userId: string
): Promise<Goal[]> {
  const cached = await offlineDb.responses.get([
    userId,
    '/goals',
  ])

  if (!cached) {
    throw new Error(
      'Open My Goals online before managing goals offline.'
    )
  }

  const response = cached.data as { goals: Goal[] }

  return response.goals.filter(goal => !goal.deletedAt)
}

export async function mutateLocalGoal(
  userId: string,
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload?: Partial<GoalInput>
) {
  return offlineDb.transaction(
    'rw',
    offlineDb.goals,
    offlineDb.responses,
    offlineDb.syncQueue,
    async () => {
      const goals = await readLocalGoals(userId)
      const now = new Date().toISOString()

      let goal: Goal
      let id: string

      if (method === 'POST') {
        const input = payload as GoalInput

        id = input.id || crypto.randomUUID()

        goal = {
          id,
          userId,
          packageId: null,
          title: input.title,
          description: input.description ?? null,
          category: input.category,
          trackingType: input.trackingType,
          target: input.target,
          unit: input.unit ?? null,
          frequency: input.frequency,
          weight: input.weight,
          icon: null,
          color: input.color,
          startDate: input.startDate || today(),
          endDate: null,
          isActive: input.isActive,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        }

        payload = {
          ...input,
          id,
          startDate: goal.startDate,
        }
      } else {
        id = path.split('/')[2]

        const existing = goals.find(
          item => item.id === id
        )

        if (!existing) {
          throw new Error('Goal is not available locally')
        }

        goal = {
          ...existing,
          ...(method === 'PATCH' ? payload : {}),
          id,
          userId,
          updatedAt: now,
        }

        if (method === 'DELETE') {
          goal.deletedAt = now
          goal.isActive = false
        }
      }

      if (method !== 'DELETE') {
        if (!goal.title?.trim()) {
          throw new Error('Goal title is required')
        }

        if (
          !Number.isFinite(goal.target) ||
          goal.target <= 0 ||
          !Number.isFinite(goal.weight) ||
          goal.weight <= 0
        ) {
          throw new Error('Invalid target or weight')
        }

        if (
          goal.trackingType === 'completion' &&
          goal.target !== 1
        ) {
          throw new Error(
            'Completion goals must have a target of 1'
          )
        }
      }

      const updatedGoals = goals.filter(
        item => item.id !== id
      )

      if (method !== 'DELETE') {
        updatedGoals.unshift(goal)
      }

      await offlineDb.goals.put({
        userId,
        id,
        data: goal,
      })

      await offlineDb.responses.put({
        userId,
        key: '/goals',
        data: {
          success: true,
          goals: updatedGoals,
        },
        updatedAt: Date.now(),
      })

      if (method === 'DELETE') {
        await offlineDb.responses.delete([
          userId,
          `/goals/${id}`,
        ])
      } else {
        await offlineDb.responses.put({
          userId,
          key: `/goals/${id}`,
          data: {
            success: true,
            goal,
          },
          updatedAt: Date.now(),
        })
      }

      await offlineDb.syncQueue.add({
        id: crypto.randomUUID(),
        userId,
        entity: 'goal',
        entityId: id,
        method,
        path,
        payload,
        createdAt: Date.now(),
        attempts: 0,
      })

      console.info(
        'GoalFlow queued offline operation:',
        method,
        path
      )

      return {
        success: true,
        goal,
        pendingSync: true,
      }
    }
  )
}
