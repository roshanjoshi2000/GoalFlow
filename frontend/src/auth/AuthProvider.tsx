import { useState } from 'react'
import type { ReactNode } from 'react'
import { AuthContext } from './authContext'
import { authApi } from './authApi'
import type { AuthUser } from './authApi'

export default function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)

  async function login(
    email: string,
    password: string
  ) {
    const result = await authApi.login(email, password)
    setUser(result.user)
    setToken(result.token)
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

    setUser(result.user)
    setToken(result.token)
  }

  function logout() {
    setUser(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
