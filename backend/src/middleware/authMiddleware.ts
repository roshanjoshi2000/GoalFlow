import type {
  Response,
  NextFunction,
} from 'express'

import type {
  AuthenticatedRequest,
} from '../types/auth'

import { verifyToken } from '../utils/jwt'

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
    })
    return
  }

  const token = authHeader.slice(7).trim()

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Authentication token is required',
    })
    return
  }

  try {
    const decoded = verifyToken(token)

    req.user = {
      userId: decoded.userId,
    }
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    })
    return
  }

  next()
}