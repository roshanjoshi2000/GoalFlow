import pool from '../config/database'
import type { PoolClient } from 'pg'

import type {
  Goal,
  CreateGoalInput,
  UpdateGoalInput,
} from '../types/goal'

export class GoalError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'GoalError'
  }
}

const goalColumns = `
  id,
  user_id AS "userId",
  package_id AS "packageId",
  title,
  description,
  category,
  tracking_type AS "trackingType",
  target::float8 AS target,
  unit,
  frequency,
  weight::float8 AS weight,
  icon,
  color,
  start_date::text AS "startDate",
  end_date::text AS "endDate",
  is_active AS "isActive",
  created_at AS "createdAt",
  updated_at AS "updatedAt",
  deleted_at AS "deletedAt"
`

// Verify that a package belongs to the current user
async function verifyPackage(
  client: PoolClient,
  userId: string,
  packageId: string | null | undefined
): Promise<void> {
  if (!packageId) return

  const result = await client.query(
    `
    SELECT id
    FROM user_packages
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    FOR SHARE
    `,
    [packageId, userId]
  )

  if (!result.rows.length) {
    throw new GoalError('Package not found', 404)
  }
}

// Validate combined goal properties
function validateGoalState(
  trackingType: string,
  target: number,
  startDate: string,
  endDate: string | null
): void {
  if (trackingType === 'completion' && target !== 1) {
    throw new GoalError(
      'Completion goals must have a target of 1',
      400
    )
  }

  if (endDate && endDate < startDate) {
    throw new GoalError(
      'End date cannot be before start date',
      400
    )
  }
}

// CREATE
export async function createGoal(
  userId: string,
  input: CreateGoalInput
): Promise<Goal> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    await verifyPackage(
      client,
      userId,
      input.packageId
    )

    const dateResult = await client.query(
      'SELECT CURRENT_DATE::text AS today'
    )

    const startDate =
      input.startDate || dateResult.rows[0].today

    validateGoalState(
      input.trackingType,
      input.target,
      startDate,
      input.endDate ?? null
    )

    const result = await client.query(
      `
      INSERT INTO goals (
        id,
        user_id,
        package_id,
        title,
        description,
        category,
        tracking_type,
        target,
        unit,
        frequency,
        weight,
        icon,
        color,
        start_date,
        end_date,
        is_active
      )
      VALUES (
        COALESCE($1::uuid, gen_random_uuid()),
        $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13,
        $14, $15, $16
      )
      RETURNING ${goalColumns}
      `,
      [
        input.id ?? null,
        userId,
        input.packageId ?? null,
        input.title,
        input.description ?? null,
        input.category,
        input.trackingType,
        input.target,
        input.unit ?? null,
        input.frequency ?? 'daily',
        input.weight ?? 1,
        input.icon ?? null,
        input.color ?? null,
        startDate,
        input.endDate ?? null,
        input.isActive ?? true,
      ]
    )

    await client.query('COMMIT')

    return result.rows[0] as Goal

  } catch (error) {
    await client.query('ROLLBACK')

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      if (input.id) {
        const existing = await client.query(
          `
          SELECT ${goalColumns}
          FROM goals
          WHERE id = $1
            AND user_id = $2
            AND deleted_at IS NULL
          `,
          [input.id, userId]
        )

        const goal = existing.rows[0] as Goal | undefined

        if (
          goal &&
          goal.title === input.title &&
          goal.description === (input.description ?? null) &&
          goal.category === input.category &&
          goal.trackingType === input.trackingType &&
          goal.target === input.target &&
          goal.unit === (input.unit ?? null) &&
          goal.frequency === (input.frequency ?? 'daily') &&
          goal.weight === (input.weight ?? 1) &&
          goal.packageId === (input.packageId ?? null) &&
          goal.icon === (input.icon ?? null) &&
          goal.color === (input.color ?? null) &&
          (!input.startDate || goal.startDate === input.startDate) &&
          goal.endDate === (input.endDate ?? null) &&
          goal.isActive === (input.isActive ?? true)
        ) {
          return goal
        }
      }

      throw new GoalError(
        'A goal with this ID already exists',
        409
      )
    }

    throw error

  } finally {
    client.release()
  }
}

// READ ALL
export async function getGoals(
  userId: string
): Promise<Goal[]> {
  const result = await pool.query(
    `
    SELECT ${goalColumns}
    FROM goals
    WHERE user_id = $1
      AND deleted_at IS NULL
    ORDER BY created_at DESC, id
    `,
    [userId]
  )

  return result.rows as Goal[]
}

// READ ONE
export async function getGoalById(
  userId: string,
  goalId: string
): Promise<Goal> {
  const result = await pool.query(
    `
    SELECT ${goalColumns}
    FROM goals
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    `,
    [goalId, userId]
  )

  if (!result.rows.length) {
    throw new GoalError('Goal not found', 404)
  }

  return result.rows[0] as Goal
}

// UPDATE
export async function updateGoal(
  userId: string,
  goalId: string,
  input: UpdateGoalInput
): Promise<Goal> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const existing = await client.query(
      `
      SELECT ${goalColumns}
      FROM goals
      WHERE id = $1
        AND user_id = $2
        AND deleted_at IS NULL
      FOR UPDATE
      `,
      [goalId, userId]
    )

    if (!existing.rows.length) {
      throw new GoalError('Goal not found', 404)
    }

    const current = existing.rows[0] as Goal

    const merged = {
      ...current,
      ...input,
    }

    if (input.packageId !== undefined) {
      await verifyPackage(
        client,
        userId,
        input.packageId
      )
    }

    validateGoalState(
      merged.trackingType,
      merged.target,
      merged.startDate,
      merged.endDate
    )

    const result = await client.query(
      `
      UPDATE goals
      SET
        package_id = $1,
        title = $2,
        description = $3,
        category = $4,
        tracking_type = $5,
        target = $6,
        unit = $7,
        frequency = $8,
        weight = $9,
        icon = $10,
        color = $11,
        start_date = $12,
        end_date = $13,
        is_active = $14,
        updated_at = NOW()
      WHERE id = $15
        AND user_id = $16
        AND deleted_at IS NULL
      RETURNING ${goalColumns}
      `,
      [
        merged.packageId,
        merged.title,
        merged.description,
        merged.category,
        merged.trackingType,
        merged.target,
        merged.unit,
        merged.frequency,
        merged.weight,
        merged.icon,
        merged.color,
        merged.startDate,
        merged.endDate,
        merged.isActive,
        goalId,
        userId,
      ]
    )

    await client.query('COMMIT')

    return result.rows[0] as Goal

  } catch (error) {
    await client.query('ROLLBACK')
    throw error

  } finally {
    client.release()
  }
}

// DELETE - preserve historical activity records
export async function deleteGoal(
  userId: string,
  goalId: string
): Promise<void> {
  const result = await pool.query(
    `
    UPDATE goals
    SET
      deleted_at = NOW(),
      updated_at = NOW(),
      is_active = FALSE
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    RETURNING id
    `,
    [goalId, userId]
  )

  if (!result.rows.length) {
    throw new GoalError('Goal not found', 404)
  }
}

