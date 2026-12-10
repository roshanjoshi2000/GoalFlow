export interface Reminder {
  id: string
  userId: string
  goalId: string | null
  title: string
  message: string | null
  reminderTime: string
  repeatDays: number[]
  isEnabled: boolean
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface ReminderInput {
  id?: string
  goalId: string | null
  title: string
  message: string | null
  reminderTime: string
  repeatDays: number[]
  isEnabled: boolean
}

export const weekdays = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
]
