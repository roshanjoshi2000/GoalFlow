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

export interface GoalInput {
  startDate?: string
  id?: string
  title: string
  description: string | null
  category: string
  trackingType: TrackingType
  target: number
  unit: string | null
  frequency: GoalFrequency
  weight: number
  color: string
  isActive: boolean
}

export const goalCategories = [
  'Education',
  'Fitness',
  'Productivity',
  'Wellbeing',
  'Discipline',
  'Spirituality',
  'Lifestyle',
  'Finance',
  'Personal Development',
  'Other',
]

export const goalColors = [
  '#8B5CF6',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
  '#06B6D4',
]

