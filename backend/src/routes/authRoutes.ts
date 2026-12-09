import { Router } from 'express'

import {
  register,
  login,
  getMe,
} from '../controllers/authController'

import {
  requireAuth,
} from '../middleware/authMiddleware'

import {
  loginRateLimiter,
  registerRateLimiter,
} from '../middleware/authRateLimiter'

const router = Router()

// Public registration endpoint
router.post(
  '/register',
  registerRateLimiter,
  register
)

// Public login endpoint
router.post(
  '/login',
  loginRateLimiter,
  login
)

// Protected user profile endpoint
router.get(
  '/me',
  requireAuth,
  getMe
)

export default router