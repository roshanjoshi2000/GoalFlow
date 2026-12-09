import type {
  TrackingType,
  GoalFrequency,
} from '../goals/goalTypes'

export interface Activity {
  id: string
  userId: string
  goalId: string
  value: number
  activityDate: string
  notes: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface ActivityInput {
  id?: string
  goalId: string
  value: number
  activityDate?: string
  notes?: string | null
}

export interface GoalProgress {
  goalId: string
  title: string
  category: string
  trackingType: TrackingType
  frequency: GoalFrequency
  target: number
  achieved: number
  unit: string | null
  weight: number
  percentage: number
  completed: boolean
}

export interface DisciplineSummary {
  date: string
  score: number
  totalGoals: number
  completedGoals: number
  remainingGoals: number
  goals: GoalProgress[]
}
