import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/auth'
import pool from '../config/database'
import { isUUID } from '../utils/goalValidation'

const columns = `
  id,
  user_id AS "userId",
  goal_id AS "goalId",
  title,
  message,
  reminder_time::text AS "reminderTime",
  repeat_days AS "repeatDays",
  is_enabled AS "isEnabled",
  created_at AS "createdAt",
  updated_at AS "updatedAt",
  deleted_at AS "deletedAt"
`

class ReminderError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

function handleError(error: unknown, res: Response) {
  if (error instanceof ReminderError) {
    res.status(error.status).json({
      success: false,
      message: error.message
    })
    return
  }

  console.error('Reminder operation failed')

  res.status(500).json({
    success: false,
    message: 'Unable to complete reminder operation'
  })
}

function userId(req: AuthenticatedRequest) {
  if (!req.user?.userId) {
    throw new ReminderError('Authentication required', 401)
  }

  return req.user.userId
}

function reminderId(req: AuthenticatedRequest) {
  const id = req.params.id

  if (!isUUID(id)) {
    throw new ReminderError('Invalid reminder ID')
  }

  return id
}

function validate(body: any) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ReminderError('Invalid reminder data')
  }

  const title = typeof body.title === 'string'
    ? body.title.trim()
    : ''

  if (!title || title.length > 150) {
    throw new ReminderError('Title must contain 1 to 150 characters')
  }

  if (
    typeof body.reminderTime !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(body.reminderTime)
  ) {
    throw new ReminderError('Invalid reminder time')
  }

  const days = body.repeatDays ?? [1,2,3,4,5,6,7]

  if (
    !Array.isArray(days) ||
    days.length === 0 ||
    days.length > 7 ||
    days.some(day => !Number.isInteger(day) || day < 1 || day > 7)
  ) {
    throw new ReminderError('Select valid recurring weekdays')
  }

  const goalId = body.goalId ?? null

  if (goalId !== null && !isUUID(goalId)) {
    throw new ReminderError('Invalid linked goal')
  }

  if (
    body.message != null &&
    (typeof body.message !== 'string' || body.message.length > 1000)
  ) {
    throw new ReminderError('Message must not exceed 1000 characters')
  }

  if (
    body.isEnabled !== undefined &&
    typeof body.isEnabled !== 'boolean'
  ) {
    throw new ReminderError('Invalid reminder status')
  }

  return {
    title,
    message: body.message?.trim() || null,
    goalId,
    reminderTime: body.reminderTime.slice(0, 5) + ':00',
    repeatDays: [...new Set(days)].sort((a, b) => a - b),
    isEnabled: body.isEnabled ?? true
  }
}

async function verifyGoal(uid: string, goalId: string | null) {
  if (!goalId) return

  const result = await pool.query(
    `SELECT id FROM goals
     WHERE id = $1 AND user_id = $2
     AND deleted_at IS NULL`,
    [goalId, uid]
  )

  if (!result.rowCount) {
    throw new ReminderError('Linked goal not found', 404)
  }
}

export async function getReminders(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const result = await pool.query(
      `SELECT ${columns} FROM reminders
       WHERE user_id = $1 AND deleted_at IS NULL
       ORDER BY reminder_time, created_at`,
      [userId(req)]
    )

    res.json({
      success: true,
      reminders: result.rows
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getReminder(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const result = await pool.query(
      `SELECT ${columns} FROM reminders
       WHERE id = $1 AND user_id = $2
       AND deleted_at IS NULL`,
      [reminderId(req), userId(req)]
    )

    if (!result.rowCount) {
      throw new ReminderError('Reminder not found', 404)
    }

    res.json({
      success: true,
      reminder: result.rows[0]
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function createReminder(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const uid = userId(req)
    const input = validate(req.body)
    const id = req.body.id ?? null

    if (id !== null && !isUUID(id)) {
      throw new ReminderError('Invalid reminder ID')
    }

    await verifyGoal(uid, input.goalId)

    const result = await pool.query(
      `INSERT INTO reminders (
        id, user_id, goal_id, title, message,
        reminder_time, repeat_days, is_enabled
       )
       VALUES (
        COALESCE($1::uuid, gen_random_uuid()),
        $2,$3,$4,$5,$6,$7,$8
       )
       ON CONFLICT (id) DO NOTHING
       RETURNING ${columns}`,
      [
        id, uid, input.goalId, input.title,
        input.message, input.reminderTime,
        input.repeatDays, input.isEnabled
      ]
    )

    if (!result.rowCount) {
      const existing = await pool.query(
        `SELECT ${columns} FROM reminders
         WHERE id = $1 AND user_id = $2
         AND deleted_at IS NULL
         AND goal_id IS NOT DISTINCT FROM $3::uuid
         AND title = $4
         AND message IS NOT DISTINCT FROM $5::text
         AND reminder_time = $6::time
         AND repeat_days = $7::integer[]
         AND is_enabled = $8`,
        [
          id, uid, input.goalId, input.title,
          input.message, input.reminderTime,
          input.repeatDays, input.isEnabled
        ]
      )

      if (!existing.rowCount) {
        throw new ReminderError('Reminder ID conflict', 409)
      }

      res.json({
        success: true,
        reminder: existing.rows[0]
      })
      return
    }

    res.status(201).json({
      success: true,
      reminder: result.rows[0]
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function updateReminder(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const uid = userId(req)
    const id = reminderId(req)

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body)
    ) {
      throw new ReminderError('Invalid reminder data')
    }

    const existing = await pool.query(
      `SELECT ${columns} FROM reminders
       WHERE id = $1 AND user_id = $2
       AND deleted_at IS NULL`,
      [id, uid]
    )

    if (!existing.rowCount) {
      throw new ReminderError('Reminder not found', 404)
    }

    const input = validate({
      ...existing.rows[0],
      ...req.body
    })

    await verifyGoal(uid, input.goalId)

    const result = await pool.query(
      `UPDATE reminders SET
        goal_id = $3,
        title = $4,
        message = $5,
        reminder_time = $6,
        repeat_days = $7,
        is_enabled = $8,
        updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       AND deleted_at IS NULL
       RETURNING ${columns}`,
      [
        id, uid, input.goalId, input.title,
        input.message, input.reminderTime,
        input.repeatDays, input.isEnabled
      ]
    )

    if (!result.rowCount) {
      throw new ReminderError('Reminder not found', 404)
    }

    res.json({
      success: true,
      reminder: result.rows[0]
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function deleteReminder(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const result = await pool.query(
      `UPDATE reminders SET
        deleted_at = COALESCE(deleted_at, NOW()),
        is_enabled = FALSE,
        updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [reminderId(req), userId(req)]
    )

    if (!result.rowCount) {
      throw new ReminderError('Reminder not found', 404)
    }

    res.json({
      success: true,
      message: 'Reminder deleted successfully'
    })
  } catch (error) {
    handleError(error, res)
  }
}
