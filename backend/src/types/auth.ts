import type { Request } from 'express'

export interface RegisterInput {
  fullName: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  fullName: string
  email: string
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string
  }
}