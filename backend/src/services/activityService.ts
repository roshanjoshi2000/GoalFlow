import pool from '../config/database'
import type { PoolClient } from 'pg'

import type {
  Activity,
  CreateActivityInput,
  UpdateActivityInput,
  ActivityFilters,
  GoalProgress,
  DisciplineSummary,
} from '../types/activity'

import { ActivityError } from '../utils/activityValidation'

const activityColumns = `
  id,
  user_id AS "userId",
  goal_id AS "goalId",
  value::float8 AS value,
  activity_date::text AS "activityDate",
  notes,
  created_at AS "createdAt",
  updated_at AS "updatedAt",
  deleted_at AS "deletedAt"
`

async function verifyActivity(
  client: PoolClient,
  userId: string,
  goalId: string,
  value: number,
  date: string,
  excludeId: string | null = null
): Promise<void> {
  const result = await client.query(
    `
    SELECT
      tracking_type AS "trackingType",
      start_date::text AS "startDate",
      end_date::text AS "endDate",
      is_active AS "isActive",
      frequency
    FROM goals
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    FOR UPDATE
    `,
    [goalId, userId]
  )

  if (!result.rows.length) {
    throw new ActivityError('Goal not found', 404)
  }

  const goal = result.rows[0]

  if (!goal.isActive) {
    throw new ActivityError('This goal is inactive')
  }

  if (
    date < goal.startDate ||
    (goal.endDate && date > goal.endDate)
  ) {
    throw new ActivityError(
      'Activity date is outside the goal period'
    )
  }

  const today = await client.query(
    'SELECT CURRENT_DATE::text AS today'
  )

  if (date > today.rows[0].today) {
    throw new ActivityError(
      'Activity cannot be recorded in the future'
    )
  }

  if (goal.trackingType === 'completion') {
    if (value !== 1) {
      throw new ActivityError(
        'Completion activities must have a value of 1'
      )
    }

    const duplicate = await client.query(
      `
      SELECT id
      FROM activity_logs
      WHERE user_id = $1
        AND goal_id = $2
        AND deleted_at IS NULL
        AND ($5::uuid IS NULL OR id <> $5::uuid)
        AND CASE
          WHEN $4 = 'weekly' THEN
            date_trunc('week', activity_date::timestamp) =
            date_trunc('week', $3::date::timestamp)
          WHEN $4 = 'monthly' THEN
            date_trunc('month', activity_date::timestamp) =
            date_trunc('month', $3::date::timestamp)
          ELSE activity_date = $3::date
        END
      `,
      [userId, goalId, date, goal.frequency, excludeId]
    )

    if (duplicate.rows.length) {
      throw new ActivityError(
        'Goal already completed for this period',
        409
      )
    }
  }
}

// CREATE ACTIVITY
export async function createActivity(
  userId: string,
  input: CreateActivityInput
): Promise<Activity> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const today = await client.query(
      'SELECT CURRENT_DATE::text AS today'
    )

    const date =
      input.activityDate ?? today.rows[0].today

    if (input.id) {
      await client.query(
        'SELECT pg_advisory_xact_lock(hashtext($1))',
        [input.id]
      )

      const existing = await client.query(
        `
        SELECT ${activityColumns}
        FROM activity_logs
        WHERE id = $1
          AND user_id = $2
          AND deleted_at IS NULL
        `,
        [input.id, userId]
      )

      const activity = existing.rows[0] as Activity | undefined

      if (activity) {
        if (
          activity.goalId === input.goalId &&
          activity.value === input.value &&
          (!input.activityDate ||
            activity.activityDate === input.activityDate) &&
          activity.notes === (input.notes ?? null)
        ) {
          await client.query('COMMIT')
          return activity
        }

        throw new ActivityError(
          'Activity ID already exists with different data',
          409
        )
      }
    }

    await verifyActivity(
      client,
      userId,
      input.goalId,
      input.value,
      date
    )

    const result = await client.query(
      `
      INSERT INTO activity_logs (
        id,
        user_id,
        goal_id,
        value,
        activity_date,
        notes
      )
      VALUES (
        COALESCE($1::uuid, gen_random_uuid()),
        $2, $3, $4, $5, $6
      )
      RETURNING ${activityColumns}
      `,
      [
        input.id ?? null,
        userId,
        input.goalId,
        input.value,
        date,
        input.notes ?? null,
      ]
    )

    await client.query('COMMIT')

    return result.rows[0] as Activity

  } catch (error) {
    await client.query('ROLLBACK')

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new ActivityError(
        'Activity ID already exists',
        409
      )
    }

    throw error
  } finally {
    client.release()
  }
}

// READ ACTIVITIES
export async function getActivities(
  userId: string,
  filters: ActivityFilters
): Promise<Activity[]> {
  const result = await pool.query(
    `
    SELECT ${activityColumns}
    FROM activity_logs
    WHERE user_id = $1
      AND deleted_at IS NULL
      AND ($2::uuid IS NULL OR goal_id = $2::uuid)
      AND ($3::date IS NULL OR activity_date >= $3::date)
      AND ($4::date IS NULL OR activity_date <= $4::date)
    ORDER BY activity_date DESC, created_at DESC
    `,
    [
      userId,
      filters.goalId ?? null,
      filters.from ?? null,
      filters.to ?? null,
    ]
  )

  return result.rows as Activity[]
}

// READ SINGLE ACTIVITY
export async function getActivityById(
  userId: string,
  id: string
): Promise<Activity> {
  const result = await pool.query(
    `
    SELECT ${activityColumns}
    FROM activity_logs
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    `,
    [id, userId]
  )

  if (!result.rows.length) {
    throw new ActivityError('Activity not found', 404)
  }

  return result.rows[0] as Activity
}

// UPDATE ACTIVITY
export async function updateActivity(
  userId: string,
  id: string,
  input: UpdateActivityInput
): Promise<Activity> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const existing = await client.query(
      `
      SELECT ${activityColumns}
      FROM activity_logs
      WHERE id = $1
        AND user_id = $2
        AND deleted_at IS NULL
      FOR UPDATE
      `,
      [id, userId]
    )

    if (!existing.rows.length) {
      throw new ActivityError('Activity not found', 404)
    }

    const current = existing.rows[0] as Activity
    const merged = { ...current, ...input }

    await verifyActivity(
      client,
      userId,
      merged.goalId,
      merged.value,
      merged.activityDate,
      id
    )

    const result = await client.query(
      `
      UPDATE activity_logs
      SET
        value = $1,
        activity_date = $2,
        notes = $3,
        updated_at = NOW()
      WHERE id = $4
        AND user_id = $5
        AND deleted_at IS NULL
      RETURNING ${activityColumns}
      `,
      [
        merged.value,
        merged.activityDate,
        merged.notes,
        id,
        userId,
      ]
    )

    await client.query('COMMIT')

    return result.rows[0] as Activity

  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

// SOFT DELETE ACTIVITY
export async function deleteActivity(
  userId: string,
  id: string
): Promise<void> {
  const result = await pool.query(
    `
    UPDATE activity_logs
    SET
      deleted_at = NOW(),
      updated_at = NOW()
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NULL
    RETURNING id
    `,
    [id, userId]
  )

  if (!result.rows.length) {
    throw new ActivityError('Activity not found', 404)
  }
}

// DISCIPLINE SCORE AND GOAL PROGRESS
export async function getDisciplineSummary(
  userId: string,
  requestedDate?: string
): Promise<DisciplineSummary> {
  const today = await pool.query(
    'SELECT CURRENT_DATE::text AS today'
  )

  const date = requestedDate ?? today.rows[0].today

  if (date > today.rows[0].today) {
    throw new ActivityError(
      'Progress date cannot be in the future'
    )
  }

  const result = await pool.query(
    `
    SELECT
      g.id AS "goalId",
      g.title,
      g.category,
      g.tracking_type AS "trackingType",
      g.frequency,
      g.target::float8 AS target,
      g.unit,
      g.weight::float8 AS weight,
      COALESCE(SUM(a.value), 0)::float8 AS achieved
    FROM goals g
    LEFT JOIN activity_logs a
      ON a.goal_id = g.id
      AND a.user_id = g.user_id
      AND a.deleted_at IS NULL
      AND a.activity_date <= $2::date
      AND a.activity_date >= g.start_date
      AND (
        g.end_date IS NULL
        OR a.activity_date <= g.end_date
      )
      AND a.activity_date >= CASE
        WHEN g.frequency = 'weekly' THEN
          date_trunc('week', $2::date::timestamp)::date
        WHEN g.frequency = 'monthly' THEN
          date_trunc('month', $2::date::timestamp)::date
        ELSE $2::date
      END
    WHERE g.user_id = $1
      AND g.deleted_at IS NULL
      AND g.is_active = TRUE
      AND g.start_date <= $2::date
      AND (
        g.end_date IS NULL
        OR g.end_date >= $2::date
      )
    GROUP BY g.id
    ORDER BY g.created_at, g.id
    `,
    [userId, date]
  )

  const goals: GoalProgress[] = result.rows.map(row => ({
    ...row,
    percentage: Math.round(
      Math.min(100, (row.achieved / row.target) * 100)
    ),
    completed: row.achieved >= row.target,
  }))

  const totalWeight = goals.reduce(
    (sum, goal) => sum + goal.weight,
    0
  )

  const weightedProgress = goals.reduce(
    (sum, goal) =>
      sum +
      Math.min(1, goal.achieved / goal.target) *
      goal.weight,
    0
  )

  const score = totalWeight > 0
    ? Math.round((weightedProgress / totalWeight) * 100)
    : 0

  const completedGoals = goals.filter(
    goal => goal.completed
  ).length

  return {
    date,
    score,
    totalGoals: goals.length,
    completedGoals,
    remainingGoals: goals.length - completedGoals,
    goals,
  }
}

