import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/auth'

import {
  createActivity,
  getActivities,
  getActivityById,
  updateActivity,
  deleteActivity,
  getDisciplineSummary,
} from '../services/activityService'

import {
  ActivityError,
  isUUID,
  validateDate,
  validateCreateActivity,
  validateUpdateActivity,
  validateActivityFilters,
} from '../utils/activityValidation'

function getUserId(req: AuthenticatedRequest): string {
  if (!req.user?.userId) {
    throw new ActivityError(
      'Authentication required',
      401
    )
  }

  return req.user.userId
}

function getId(req: AuthenticatedRequest): string {
  const id = req.params.id

  if (!isUUID(id)) {
    throw new ActivityError('Invalid activity ID')
  }

  return id
}

function handleError(
  error: unknown,
  res: Response
): void {
  if (error instanceof ActivityError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
    return
  }

  console.error(
    'Activity operation failed:',
    error instanceof Error
      ? error.name
      : 'Unknown error'
  )

  res.status(500).json({
    success: false,
    message: 'Unable to complete activity operation',
  })
}

export async function createActivityController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const activity = await createActivity(
      getUserId(req),
      validateCreateActivity(req.body)
    )

    res.status(201).json({
      success: true,
      message: 'Activity recorded successfully',
      activity,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getActivitiesController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const activities = await getActivities(
      getUserId(req),
      validateActivityFilters(req.query)
    )

    res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getActivityController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const activity = await getActivityById(
      getUserId(req),
      getId(req)
    )

    res.status(200).json({
      success: true,
      activity,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function updateActivityController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const activity = await updateActivity(
      getUserId(req),
      getId(req),
      validateUpdateActivity(req.body)
    )

    res.status(200).json({
      success: true,
      message: 'Activity updated successfully',
      activity,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function deleteActivityController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    await deleteActivity(
      getUserId(req),
      getId(req)
    )

    res.status(200).json({
      success: true,
      message: 'Activity deleted successfully',
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getSummaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const date = req.query.date === undefined
      ? undefined
      : validateDate(req.query.date)

    const summary = await getDisciplineSummary(
      getUserId(req),
      date
    )

    res.status(200).json({
      success: true,
      summary,
    })
  } catch (error) {
    handleError(error, res)
  }
}
