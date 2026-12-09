import { createContext } from 'react'
import type { AuthUser } from './authApi'

export interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  login: (
    email: string,
    password: string
  ) => Promise<void>
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<void>
  logout: () => void
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(undefined)
