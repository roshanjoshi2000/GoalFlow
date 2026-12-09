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

export interface CreateActivityInput {
  id?: string
  goalId: string
  value: number
  activityDate?: string
  notes?: string | null
}

export interface UpdateActivityInput {
  value?: number
  activityDate?: string
  notes?: string | null
}

export interface ActivityFilters {
  goalId?: string
  from?: string
  to?: string
}

export interface GoalProgress {
  goalId: string
  title: string
  category: string
  trackingType: string
  frequency: string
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
