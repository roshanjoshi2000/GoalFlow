import Dexie from 'dexie'
import type { Table } from 'dexie'
import type { Goal } from '../goals/goalTypes'
import type { Activity } from '../activities/activityTypes'

export interface CachedGoal {
  userId: string
  id: string
  data: Goal
}

export interface CachedActivity {
  userId: string
  id: string
  goalId: string
  activityDate: string
  data: Activity
}

export interface SyncOperation {
  id: string
  userId: string
  entity: 'goal' | 'activity' | 'package' | 'reminder'
  entityId: string
  method: 'POST' | 'PATCH' | 'DELETE'
  path: string
  payload?: unknown
  createdAt: number
  attempts: number
  lastError?: string
}

export interface CachedResponse {
  userId: string
  key: string
  data: unknown
  updatedAt: number
}

class GoalFlowDatabase extends Dexie {
  goals!: Table<CachedGoal>
  activities!: Table<CachedActivity>
  syncQueue!: Table<SyncOperation, string>
  responses!: Table<CachedResponse>

  constructor() {
    super('GoalFlowDB')

    this.version(1).stores({
      goals: '[userId+id], userId, id',
      activities: '[userId+id], userId, goalId, activityDate',
      syncQueue: 'id, userId, entityId, createdAt',
      responses: '[userId+key], userId, updatedAt',
    })
  }
}

export const offlineDb = new GoalFlowDatabase()


