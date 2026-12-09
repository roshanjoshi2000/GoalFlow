export type TrackingType =
  | 'completion'
  | 'counter'
  | 'duration'
  | 'quantity'

export type GoalFrequency =
  | 'daily'
  | 'weekly'
  | 'monthly'

export interface Goal {
  id: string
  userId: string
  packageId: string | null
  title: string
  description: string | null
  category: string
  trackingType: TrackingType
  target: number
  unit: string | null
  frequency: GoalFrequency
  weight: number
  icon: string | null
  color: string | null
  startDate: string
  endDate: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface CreateGoalInput {
  id?: string
  packageId?: string | null
  title: string
  description?: string | null
  category: string
  trackingType: TrackingType
  target: number
  unit?: string | null
  frequency?: GoalFrequency
  weight?: number
  icon?: string | null
  color?: string | null
  startDate?: string
  endDate?: string | null
  isActive?: boolean
}

export type UpdateGoalInput =
  Partial<Omit<CreateGoalInput, 'id'>>
