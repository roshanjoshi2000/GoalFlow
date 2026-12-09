import type { Request, Response } from 'express'

import {
  registerUser,
  loginUser,
  getUserById,
  AuthError,
} from '../services/authService'

import type {
  AuthenticatedRequest,
} from '../types/auth'

// Central authentication error handler
function handleAuthError(
  error: unknown,
  res: Response
): void {
  if (error instanceof AuthError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
    return
  }

  console.error('Unexpected authentication error')

  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred',
  })
}

// Register controller
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { fullName, email, password } = req.body ?? {}

    if (
      typeof fullName !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      res.status(400).json({
        success: false,
        message: 'Full name, email and password are required',
      })
      return
    }

    const result = await registerUser({
      fullName,
      email,
      password,
    })

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      ...result,
    })

  } catch (error) {
    handleAuthError(error, res)
  }
}

// Login controller
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { email, password } = req.body ?? {}

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password ||
      email.length > 255 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      res.status(400).json({
        success: false,
        message: 'Valid email and password are required',
      })
      return
    }

    const result = await loginUser({
      email,
      password,
    })

    res.status(200).json({
      success: true,
      message: 'Login successful',
      ...result,
    })

  } catch (error) {
    handleAuthError(error, res)
  }
}

// Current user profile controller
export async function getMe(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user?.userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
      return
    }

    const user = await getUserById(
      req.user.userId
    )

    res.status(200).json({
      success: true,
      user,
    })

  } catch (error) {
    handleAuthError(error, res)
  }
}