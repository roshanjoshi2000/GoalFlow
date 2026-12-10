import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware'

import {
  getReminders,
  getReminder,
  createReminder,
  updateReminder,
  deleteReminder
} from '../controllers/reminderController'

const router = Router()

router.use(requireAuth)

router.get('/', getReminders)
router.get('/:id', getReminder)
router.post('/', createReminder)
router.patch('/:id', updateReminder)
router.delete('/:id', deleteReminder)

export default router
