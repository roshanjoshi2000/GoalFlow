import type {
  CreateGoalInput,
  UpdateGoalInput,
} from '../types/goal'

export class GoalValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GoalValidationError'
  }
}

const trackingTypes = [
  'completion',
  'counter',
  'duration',
  'quantity',
]

const frequencies = [
  'daily',
  'weekly',
  'monthly',
]

export function isUUID(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
}

function fail(message: string): never {
  throw new GoalValidationError(message)
}

function validateText(
  value: unknown,
  field: string,
  maxLength: number,
  required = false
): string | null {
  if (value === null && !required) {
    return null
  }

  if (typeof value !== 'string') {
    fail(`${field} must be a string`)
  }

  const text = value.trim()

  if (required && !text) {
    fail(`${field} is required`)
  }

  if (text.length > maxLength) {
    fail(`${field} cannot exceed ${maxLength} characters`)
  }

  return text || null
}

function validateNumber(
  value: unknown,
  field: string,
  max: number
): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0.01 ||
    value > max ||
    Math.abs(value * 100 - Math.round(value * 100)) > 0.000001
  ) {
    fail(`${field} must be a positive number with up to two decimal places`)
  }

  return value
}

function validateDate(
  value: unknown,
  field: string
): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000')
  ) {
    fail(`${field} must use YYYY-MM-DD format`)
  }

  const date = new Date(`${value}T00:00:00Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    fail(`${field} is not a valid date`)
  }

  return value
}

function validateGoal(
  body: unknown,
  partial: boolean
): CreateGoalInput | UpdateGoalInput {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    fail('Invalid goal data')
  }

  const input = body as Record<string, unknown>
  const result: Record<string, unknown> = {}

  const has = (key: string) =>
    Object.prototype.hasOwnProperty.call(input, key)

  const allowedFields = [
    'packageId', 'title', 'description',
    'category', 'trackingType', 'target',
    'unit', 'frequency', 'weight', 'icon',
    'color', 'startDate', 'endDate', 'isActive',
    ...(!partial ? ['id'] : []),
  ]

  for (const key of Object.keys(input)) {
    if (!allowedFields.includes(key)) {
      fail(`Unsupported field: ${key}`)
    }
  }

  if (!partial && has('id')) {
    if (!isUUID(input.id)) {
      fail('Invalid goal ID')
    }
    result.id = input.id
  }

  if (has('packageId')) {
    if (
      input.packageId !== null &&
      !isUUID(input.packageId)
    ) {
      fail('Invalid package ID')
    }
    result.packageId = input.packageId
  }

  if (!partial || has('title')) {
    result.title = validateText(
      input.title, 'Title', 150, true
    )
  }

  if (!partial || has('category')) {
    result.category = validateText(
      input.category, 'Category', 50, true
    )
  }

  if (has('description')) {
    result.description = validateText(
      input.description, 'Description', 2000
    )
  }

  if (!partial || has('trackingType')) {
    if (
      typeof input.trackingType !== 'string' ||
      !trackingTypes.includes(input.trackingType)
    ) {
      fail('Invalid tracking type')
    }

    result.trackingType = input.trackingType
  }

  if (!partial || has('target')) {
    result.target = validateNumber(
      input.target, 'Target', 9999999999.99
    )
  }

  if (has('unit')) {
    result.unit = validateText(
      input.unit, 'Unit', 30
    )
  }

  if (has('frequency')) {
    if (
      typeof input.frequency !== 'string' ||
      !frequencies.includes(input.frequency)
    ) {
      fail('Invalid goal frequency')
    }

    result.frequency = input.frequency
  }

  if (has('weight')) {
    result.weight = validateNumber(
      input.weight, 'Weight', 999.99
    )
  }

  if (has('icon')) {
    result.icon = validateText(
      input.icon, 'Icon', 50
    )
  }

  if (has('color')) {
    if (
      input.color !== null &&
      (
        typeof input.color !== 'string' ||
        !/^#[0-9a-f]{6}$/i.test(input.color)
      )
    ) {
      fail('Color must be a valid hexadecimal color')
    }

    result.color = input.color
  }

  if (has('startDate')) {
    result.startDate = validateDate(
      input.startDate, 'Start date'
    )
  }

  if (has('endDate')) {
    result.endDate =
      input.endDate === null
        ? null
        : validateDate(input.endDate, 'End date')
  }

  if (
    typeof result.startDate === 'string' &&
    typeof result.endDate === 'string' &&
    result.endDate < result.startDate
  ) {
    fail('End date cannot be before start date')
  }

  if (has('isActive')) {
    if (typeof input.isActive !== 'boolean') {
      fail('isActive must be a boolean')
    }

    result.isActive = input.isActive
  }

  if (
    result.trackingType === 'completion' &&
    result.target !== undefined &&
    result.target !== 1
  ) {
    fail('Completion goals must have a target of 1')
  }

  if (partial && Object.keys(result).length === 0) {
    fail('No fields provided for update')
  }

  return result as unknown as
    CreateGoalInput | UpdateGoalInput
}

export function validateCreateGoal(
  body: unknown
): CreateGoalInput {
  return validateGoal(body, false) as CreateGoalInput
}

export function validateUpdateGoal(
  body: unknown
): UpdateGoalInput {
  return validateGoal(body, true) as UpdateGoalInput
}
