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

export async function adoptPackageController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const adopted = await adoptPackage(
      getUserId(req),
      getPackageId(req)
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
