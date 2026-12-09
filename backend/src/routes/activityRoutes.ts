import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware'

import {
  createActivityController,
  getActivitiesController,
  getActivityController,
  updateActivityController,
  deleteActivityController,
  getSummaryController,
} from '../controllers/activityController'

const router = Router()

router.use(requireAuth)

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

router.get('/summary', getSummaryController)

router.post('/', createActivityController)
router.get('/', getActivitiesController)
router.get('/:id', getActivityController)
router.patch('/:id', updateActivityController)
router.delete('/:id', deleteActivityController)

export default router
