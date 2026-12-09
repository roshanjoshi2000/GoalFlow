import type {
  CreateActivityInput,
  UpdateActivityInput,
  ActivityFilters,
} from '../types/activity'

export class ActivityError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = 'ActivityError'
  }
}

export function isUUID(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

function validateObject(
  input: unknown,
  allowed: string[]
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input)
  ) {
    throw new ActivityError('Invalid request body')
  }

  const data = input as Record<string, unknown>

  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) {
      throw new ActivityError(`Unknown field: ${key}`)
    }
  }

  return data
}

function validateValue(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0.01 ||
    value > 9999999999.99 ||
    Number(value.toFixed(2)) !== value
  ) {
    throw new ActivityError(
      'Activity value must be a positive number with up to two decimal places'
    )
  }

  return value
}

export function validateDate(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000')
  ) {
    throw new ActivityError('Date must use YYYY-MM-DD format')
  }

  const date = new Date(`${value}T00:00:00Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ActivityError('Invalid activity date')
  }

  return value
}

function validateNotes(value: unknown): string | null {
  if (value === null) return null

  if (
    typeof value !== 'string' ||
    value.length > 2000
  ) {
    throw new ActivityError(
      'Notes must contain no more than 2000 characters'
    )
  }

  return value.trim() || null
}

export function validateCreateActivity(
  input: unknown
): CreateActivityInput {
  const data = validateObject(input, [
    'id',
    'goalId',
    'value',
    'activityDate',
    'notes',
  ])

  if (!isUUID(data.goalId)) {
    throw new ActivityError('Invalid goal ID')
  }

  const result: CreateActivityInput = {
    goalId: data.goalId,
    value: validateValue(data.value),
  }

  if (data.id !== undefined) {
    if (!isUUID(data.id)) {
      throw new ActivityError('Invalid activity ID')
    }

    result.id = data.id
  }

  if (data.activityDate !== undefined) {
    result.activityDate = validateDate(data.activityDate)
  }

  if (data.notes !== undefined) {
    result.notes = validateNotes(data.notes)
  }

  return result
}

export function validateUpdateActivity(
  input: unknown
): UpdateActivityInput {
  const data = validateObject(input, [
    'value',
    'activityDate',
    'notes',
  ])

  const result: UpdateActivityInput = {}

  if (data.value !== undefined) {
    result.value = validateValue(data.value)
  }

  if (data.activityDate !== undefined) {
    result.activityDate = validateDate(data.activityDate)
  }

  if (data.notes !== undefined) {
    result.notes = validateNotes(data.notes)
  }

  if (!Object.keys(result).length) {
    throw new ActivityError('No changes provided')
  }

  return result
}

export function validateActivityFilters(
  input: unknown
): ActivityFilters {
  const data = validateObject(input, [
    'goalId',
    'from',
    'to',
  ])

  const result: ActivityFilters = {}

  if (data.goalId !== undefined) {
    if (!isUUID(data.goalId)) {
      throw new ActivityError('Invalid goal ID')
    }

    result.goalId = data.goalId
  }

  if (data.from !== undefined) {
    result.from = validateDate(data.from)
  }

  if (data.to !== undefined) {
    result.to = validateDate(data.to)
  }

  if (
    result.from &&
    result.to &&
    result.from > result.to
  ) {
    throw new ActivityError('Invalid date range')
  }

  return result
}
