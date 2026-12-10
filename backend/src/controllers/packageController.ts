import type { PackageAdoptionInput } from '../types/package'
import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/auth'

import {
  getPackages,
  getPackageById,
  adoptPackage,
  PackageError,
} from '../services/packageService'

import { isUUID } from '../utils/goalValidation'

function getUserId(req: AuthenticatedRequest): string {
  if (!req.user?.userId) {
    throw new PackageError('Authentication required', 401)
  }

  return req.user.userId
}

function getPackageId(req: AuthenticatedRequest): string {
  const id = req.params.id

  if (!isUUID(id)) {
    throw new PackageError('Invalid package ID', 400)
  }

  return id
}

function handleError(error: unknown, res: Response): void {
  if (error instanceof PackageError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
    return
  }

  console.error(
    'Package operation failed:',
    error instanceof Error ? error.name : 'Unknown error'
  )

  res.status(500).json({
    success: false,
    message: 'Unable to complete package operation',
  })
}

export async function getPackagesController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const packages = await getPackages(getUserId(req))

    res.status(200).json({
      success: true,
      count: packages.length,
      packages,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getPackageController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const details = await getPackageById(
      getUserId(req),
      getPackageId(req)
    )

    res.status(200).json({
      success: true,
      package: details,
    })
  } catch (error) {
    handleError(error, res)
  }
}

function validateAdoptionInput(
  body: unknown
): PackageAdoptionInput | undefined {
  if (body === undefined) {
    return undefined
  }

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    throw new PackageError(
      'Invalid adoption request',
      400
    )
  }

  const data = body as Record<string, unknown>

  if (Object.keys(data).length === 0) {
    return undefined
  }

  if (
    !isUUID(data.id) ||
    typeof data.startDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.startDate) ||
    data.startDate.startsWith('0000-') ||
    !Array.isArray(data.goals) ||
    data.goals.length === 0 ||
    data.goals.length > 100
  ) {
    throw new PackageError(
      'Invalid offline adoption data',
      400
    )
  }

  const date = new Date(
    `${data.startDate}T00:00:00Z`
  )

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== data.startDate
  ) {
    throw new PackageError(
      'Invalid package start date',
      400
    )
  }

  for (const goal of data.goals) {
    if (
      !goal ||
      typeof goal !== 'object' ||
      !isUUID(goal.id) ||
      !isUUID(goal.templateId)
    ) {
      throw new PackageError(
        'Invalid package goal ID',
        400
      )
    }
  }

  return {
    id: data.id,
    startDate: data.startDate,
    goals: data.goals.map(goal => ({
      id: goal.id,
      templateId: goal.templateId,
    })),
  }
}

export async function adoptPackageController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const adopted = await adoptPackage(
      getUserId(req),
      getPackageId(req),
      validateAdoptionInput(req.body)
    )

    res.status(201).json({
      success: true,
      message: 'Package adopted successfully',
      package: adopted,
    })
  } catch (error) {
    handleError(error, res)
  }
}
