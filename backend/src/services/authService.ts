import pool from '../config/database'
import {
  hashPassword,
  comparePassword,
} from '../utils/password'
import { generateToken } from '../utils/jwt'

import type {
  RegisterInput,
  LoginInput,
  AuthUser,
  AuthResponse,
} from '../types/auth'

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

// Register a new user
export async function registerUser(
  input: RegisterInput
): Promise<AuthResponse> {
  const fullName = input.fullName.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!fullName || fullName.length > 100) {
    throw new AuthError('Invalid full name', 400)
  }

  if (
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new AuthError('Invalid email address', 400)
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new AuthError(
      'Password must contain at least 8 characters and no more than 72 bytes',
      400
    )
  }

  const passwordHash = await hashPassword(password)

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const result = await client.query(
      `
      INSERT INTO users (
        full_name,
        email,
        password_hash
      )
      VALUES ($1, $2, $3)
      RETURNING
        id,
        full_name AS "fullName",
        email
      `,
      [fullName, email, passwordHash]
    )

    const user: AuthUser = result.rows[0]
    const token = generateToken(user.id)

    await client.query('COMMIT')

    return { user, token }

  } catch (error) {
    await client.query('ROLLBACK')

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new AuthError(
        'An account with this email already exists',
        409
      )
    }

    throw error

  } finally {
    client.release()
  }
}

// Authenticate an existing user
export async function loginUser(
  input: LoginInput
): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase()

  const result = await pool.query(
    `
    SELECT
      id,
      full_name AS "fullName",
      email,
      password_hash
    FROM users
    WHERE email = $1
    `,
    [email]
  )

  const record = result.rows[0]

  if (!record) {
    throw new AuthError(
      'Invalid email or password',
      401
    )
  }

  const validPassword = await comparePassword(
    input.password,
    record.password_hash
  )

  if (!validPassword) {
    throw new AuthError(
      'Invalid email or password',
      401
    )
  }

  const user: AuthUser = {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
  }

  return {
    user,
    token: generateToken(user.id),
  }
}

// Retrieve the authenticated user's profile
export async function getUserById(
  userId: string
): Promise<AuthUser> {
  const result = await pool.query(
    `
    SELECT
      id,
      full_name AS "fullName",
      email
    FROM users
    WHERE id = $1
    `,
    [userId]
  )

  if (!result.rows[0]) {
    throw new AuthError('User not found', 404)
  }

  return result.rows[0]
}