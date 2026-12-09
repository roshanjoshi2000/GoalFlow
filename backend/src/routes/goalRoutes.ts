import { Router } from 'express'

import { requireAuth } from '../middleware/authMiddleware'

import {
  createGoalController,
  getGoalsController,
  getGoalController,
  updateGoalController,
  deleteGoalController,
} from '../controllers/goalController'

const router = Router()

// Protect all goal management endpoints
router.use(requireAuth)

// Create a personalised goal
router.post('/', createGoalController)

// Retrieve all personal goals
router.get('/', getGoalsController)

// Retrieve an individual goal
router.get('/:id', getGoalController)

// Update an existing goal
router.patch('/:id', updateGoalController)

// Soft-delete a goal
router.delete('/:id', deleteGoalController)

export default router
