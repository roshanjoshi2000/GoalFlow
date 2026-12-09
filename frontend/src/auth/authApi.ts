export interface AuthUser {
  id: string
  fullName: string
  email: string
}

export interface AuthResponse {
  success: boolean
  message: string
  user: AuthUser
  token: string
}

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok || !data) {
    throw new Error(
      data?.message || 'Unable to complete request'
    )
  }

  return data as T
}

export const authApi = {
  login(email: string, password: string) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  register(
    fullName: string,
    email: string,
    password: string
  ) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName,
        email,
        password,
      }),
    })
  },

  me(token: string) {
    return request<{ success: boolean; user: AuthUser }>(
      '/auth/me',
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
  },
}
