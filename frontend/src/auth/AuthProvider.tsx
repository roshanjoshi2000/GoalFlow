import { synchroniseOfflineData } from '../offline/offlineSync'
import { prepareOfflineData } from '../offline/offlineRequest'
import { useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { AuthContext } from './authContext'
import { authApi } from './authApi'
import type { AuthUser } from './authApi'

const SESSION_KEY = 'goalflow.session'

interface SavedSession {
  user: AuthUser
  token: string
}

function readSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)

    if (!raw) return null

    const session = JSON.parse(raw) as SavedSession

    if (!session.user?.id || !session.token) {
      return null
    }

    const payload = session.token.split('.')[1]

    const decoded = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    )

    if (
      typeof decoded.exp !== 'number' ||
      decoded.exp * 1000 <= Date.now()
    ) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }

    return session
  } catch {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
}

export default function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [session, setSession] =
    useState<SavedSession | null>(readSession)

  useEffect(() => {
    if (!session?.token) return

    const token = session.token

    let running = false
    let stopped = false

    const prepare = async () => {
      if (
        stopped ||
        running ||
        !navigator.onLine
      ) return

      running = true

      try {
        await synchroniseOfflineData(token)

        if (!stopped) {
          await prepareOfflineData(token)
        }
      } catch (error) {
        console.warn(
          'GoalFlow offline synchronisation:',
          error
        )
      } finally {
        running = false
      }
    }

    const retry = () => {
      void prepare()
    }

    retry()

    window.addEventListener('online', retry)
    window.addEventListener('focus', retry)

    const interval = window.setInterval(
      retry,
      30000
    )

    return () => {
      stopped = true
      window.clearInterval(interval)
      window.removeEventListener('online', retry)
      window.removeEventListener('focus', retry)
    }
  }, [session?.token])

  function saveSession(user: AuthUser, token: string) {
    const nextSession = { user, token }

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(nextSession)
    )

    setSession(nextSession)
  }

  async function login(
    email: string,
    password: string
  ) {
    const result = await authApi.login(email, password)
    saveSession(result.user, result.token)
  }

  async function register(
    fullName: string,
    email: string,
    password: string
  ) {
    const result = await authApi.register(
      fullName,
      email,
      password
    )

    saveSession(result.user, result.token)
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        isAuthenticated: Boolean(session),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}


