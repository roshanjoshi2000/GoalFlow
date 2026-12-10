import pool from '../config/database'

import type {
  GoalPackage,
  PackageDetails,
  PackageGoal,
  AdoptedPackage,
  PackageAdoptionInput,
} from '../types/package'

export class PackageError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'PackageError'
  }
}

const packageColumns = `
  p.id,
  p.name,
  p.description,
  p.category,
  p.icon,
  p.color,
  (
    SELECT COUNT(*)::int
    FROM package_template_goals ptg
    WHERE ptg.package_template_id = p.id
  ) AS "goalCount",
  EXISTS (
    SELECT 1
    FROM user_packages up
    WHERE up.template_id = p.id
      AND up.user_id = $1
      AND up.deleted_at IS NULL
  ) AS "isAdopted"
`

// Retrieve all available packages
export async function getPackages(
  userId: string
): Promise<GoalPackage[]> {
  const result = await pool.query(
    `
    SELECT ${packageColumns}
    FROM package_templates p
    WHERE p.is_active = TRUE
    ORDER BY p.name
    `,
    [userId]
  )

  return result.rows as GoalPackage[]
}

// Retrieve package details and predefined goals
export async function getPackageById(
  userId: string,
  packageId: string
): Promise<PackageDetails> {
  const packageResult = await pool.query(
    `
    SELECT ${packageColumns}
    FROM package_templates p
    WHERE p.id = $2
      AND p.is_active = TRUE
    `,
    [userId, packageId]
  )

  if (!packageResult.rows.length) {
    throw new PackageError(
      'Package not found',
      404
    )
  }

  const goalResult = await pool.query(
    `
    SELECT
      g.id,
      g.title,
      g.description,
      g.category,
      g.tracking_type AS "trackingType",
      g.target::float8 AS target,
      g.unit,
      g.frequency,
      g.weight::float8 AS weight,
      g.icon,
      ptg.display_order AS "displayOrder"
    FROM package_template_goals ptg
    JOIN goal_templates g
      ON g.id = ptg.goal_template_id
    WHERE ptg.package_template_id = $1
    ORDER BY ptg.display_order, g.title
    `,
    [packageId]
  )

  return {
    ...packageResult.rows[0],
    goals: goalResult.rows as PackageGoal[],
  }
}

// Adopt a package online or synchronise offline adoption
export async function adoptPackage(
  userId: string,
  packageId: string,
  input?: PackageAdoptionInput
): Promise<AdoptedPackage> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const userResult = await client.query(
      `
      SELECT id
      FROM users
      WHERE id = $1
        AND deleted_at IS NULL
      FOR UPDATE
      `,
      [userId]
    )

    if (!userResult.rows.length) {
      throw new PackageError('User not found', 401)
    }

    const templateResult = await client.query(
      `
      SELECT id, name, description, color
      FROM package_templates
      WHERE id = $1
        AND is_active = TRUE
      FOR SHARE
      `,
      [packageId]
    )

    if (!templateResult.rows.length) {
      throw new PackageError('Package not found', 404)
    }

    const template = templateResult.rows[0]

    const templateGoals = await client.query(
      `
      SELECT g.*
      FROM package_template_goals ptg
      JOIN goal_templates g
        ON g.id = ptg.goal_template_id
      WHERE ptg.package_template_id = $1
      ORDER BY ptg.display_order
      `,
      [packageId]
    )

    if (!templateGoals.rows.length) {
      throw new PackageError(
        'This package contains no goals',
        400
      )
    }

    if (input) {
      const suppliedTemplates = new Set(
        input.goals.map(goal => goal.templateId)
      )

      const suppliedIds = new Set(
        input.goals.map(goal => goal.id)
      )

      if (
        input.goals.length !== templateGoals.rows.length ||
        suppliedTemplates.size !== input.goals.length ||
        suppliedIds.size !== input.goals.length ||
        templateGoals.rows.some(
          goal => !suppliedTemplates.has(goal.id)
        )
      ) {
        throw new PackageError(
          'Invalid package goal mapping',
          400
        )
      }

      const dateResult = await client.query(
        'SELECT $1::date <= CURRENT_DATE AS valid',
        [input.startDate]
      )

      if (!dateResult.rows[0].valid) {
        throw new PackageError(
          'Package start date cannot be in the future',
          400
        )
      }
    }

    const existing = await client.query(
      `
      SELECT id
      FROM user_packages
      WHERE user_id = $1
        AND template_id = $2
        AND deleted_at IS NULL
      `,
      [userId, packageId]
    )

    if (existing.rows.length) {
      const existingId = existing.rows[0].id

      // Recognise a retry of the same offline operation
      if (input && existingId === input.id) {
        const savedGoals = await client.query(
          `
          SELECT id
          FROM goals
          WHERE user_id = $1
            AND package_id = $2
          `,
          [userId, existingId]
        )

        const savedIds = new Set(
          savedGoals.rows.map(goal => goal.id)
        )

        if (
          input.goals.every(
            goal => savedIds.has(goal.id)
          )
        ) {
          await client.query('COMMIT')

          return {
            id: existingId,
            templateId: packageId,
            name: template.name,
            goalsCreated: input.goals.length,
          }
        }
      }

      throw new PackageError(
        'You have already adopted this package',
        409
      )
    }

    const packageResult = await client.query(
      `
      INSERT INTO user_packages (
        id,
        user_id,
        template_id,
        name,
        description
      )
      VALUES (
        COALESCE($1::uuid, gen_random_uuid()),
        $2, $3, $4, $5
      )
      RETURNING id
      `,
      [
        input?.id ?? null,
        userId,
        packageId,
        template.name,
        template.description,
      ]
    )

    const userPackageId = packageResult.rows[0].id

    for (const goal of templateGoals.rows) {
      const localGoal = input?.goals.find(
        item => item.templateId === goal.id
      )

      await client.query(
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
          start_date
        )
        VALUES (
          COALESCE($1::uuid, gen_random_uuid()),
          $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13,
          COALESCE($14::date, CURRENT_DATE)
        )
        `,
        [
          localGoal?.id ?? null,
          userId,
          userPackageId,
          goal.title,
          goal.description,
          goal.category,
          goal.tracking_type,
          goal.target,
          goal.unit,
          goal.frequency,
          goal.weight,
          goal.icon,
          template.color,
          input?.startDate ?? null,
        ]
      )
    }

    await client.query('COMMIT')

    return {
      id: userPackageId,
      templateId: packageId,
      name: template.name,
      goalsCreated: templateGoals.rows.length,
    }

  } catch (error) {
    await client.query('ROLLBACK')

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new PackageError(
        'Package or goal ID already exists',
        409
      )
    }

    throw error

  } finally {
    client.release()
  }
}
