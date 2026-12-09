import pool from '../config/database'

import type {
  GoalPackage,
  PackageDetails,
  PackageGoal,
  AdoptedPackage,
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

// Adopt a package and create personalised goals
export async function adoptPackage(
  userId: string,
  packageId: string
): Promise<AdoptedPackage> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // Serialise package adoption for this user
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
      throw new PackageError(
        'User not found',
        401
      )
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
      throw new PackageError(
        'Package not found',
        404
      )
    }

    const template = templateResult.rows[0]

    // Prevent duplicate adoption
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
      throw new PackageError(
        'You have already adopted this package',
        409
      )
    }

    // Create the user's personal package
    const packageResult = await client.query(
      `
      INSERT INTO user_packages (
        user_id,
        template_id,
        name,
        description
      )
      VALUES ($1, $2, $3, $4)
      RETURNING id
      `,
      [
        userId,
        packageId,
        template.name,
        template.description,
      ]
    )

    const userPackageId =
      packageResult.rows[0].id

    // Copy template goals into personalised goals
    const goalsResult = await client.query(
      `
      INSERT INTO goals (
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
        color
      )
      SELECT
        $1,
        $2,
        g.title,
        g.description,
        g.category,
        g.tracking_type,
        g.target,
        g.unit,
        g.frequency,
        g.weight,
        g.icon,
        $3
      FROM package_template_goals ptg
      JOIN goal_templates g
        ON g.id = ptg.goal_template_id
      WHERE ptg.package_template_id = $4
      ORDER BY ptg.display_order
      RETURNING id
      `,
      [
        userId,
        userPackageId,
        template.color,
        packageId,
      ]
    )

    if (!goalsResult.rows.length) {
      throw new PackageError(
        'This package contains no goals',
        400
      )
    }

    await client.query('COMMIT')

    return {
      id: userPackageId,
      templateId: packageId,
      name: template.name,
      goalsCreated: goalsResult.rows.length,
    }

  } catch (error) {
    await client.query('ROLLBACK')
    throw error

  } finally {
    client.release()
  }
}
