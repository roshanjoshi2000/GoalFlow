import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/auth'

import {
  createGoal,
  getGoals,
  getGoalById,
  updateGoal,
  deleteGoal,
  GoalError,
} from '../services/goalService'

import {
  validateCreateGoal,
  validateUpdateGoal,
  GoalValidationError,
  isUUID,
} from '../utils/goalValidation'

function getUserId(req: AuthenticatedRequest): string {
  if (!req.user?.userId) {
    throw new GoalError('Authentication required', 401)
  }

  return req.user.userId
}

function getGoalId(req: AuthenticatedRequest): string {
  const id = req.params.id

  if (!isUUID(id)) {
    throw new GoalError('Invalid goal ID', 400)
  }

  return id
}

function handleError(error: unknown, res: Response): void {
  if (error instanceof GoalValidationError) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
    return
  }

  if (error instanceof GoalError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
    return
  }

  console.error(
    'Goal operation failed:',
    error instanceof Error ? error.name : 'Unknown error'
  )

  res.status(500).json({
    success: false,
    message: 'Unable to complete goal operation',
  })
}

export async function createGoalController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const userId = getUserId(req)
    const input = validateCreateGoal(req.body)
    const goal = await createGoal(userId, input)

    res.status(201).json({
      success: true,
      message: 'Goal created successfully',
      goal,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getGoalsController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const goals = await getGoals(getUserId(req))

    res.status(200).json({
      success: true,
      count: goals.length,
      goals,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function getGoalController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const goal = await getGoalById(
      getUserId(req),
      getGoalId(req)
    )

    res.status(200).json({
      success: true,
      goal,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function updateGoalController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const userId = getUserId(req)
    const goalId = getGoalId(req)
    const input = validateUpdateGoal(req.body)

    const goal = await updateGoal(
      userId,
      goalId,
      input
    )

    res.status(200).json({
      success: true,
      message: 'Goal updated successfully',
      goal,
    })
  } catch (error) {
    handleError(error, res)
  }
}

export async function deleteGoalController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    await deleteGoal(
      getUserId(req),
      getGoalId(req)
    )

    res.status(200).json({
      success: true,
      message: 'Goal deleted successfully',
    })
  } catch (error) {
    handleError(error, res)
  }
}
