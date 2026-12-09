import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware'

import {
  getPackagesController,
  getPackageController,
  adoptPackageController,
} from '../controllers/packageController'

const router = Router()

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

router.use(requireAuth)

router.get('/', getPackagesController)

router.get('/:id', getPackageController)

router.post('/:id/adopt', adoptPackageController)

export default router
