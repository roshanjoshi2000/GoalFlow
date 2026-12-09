import jwt from 'jsonwebtoken'
import type { SignOptions } from 'jsonwebtoken'

export interface TokenPayload {
  userId: string
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET is missing or insecure')
  }

  return secret
}

export function generateToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: (
      process.env.JWT_EXPIRES_IN || '7d'
    ) as SignOptions['expiresIn'],
    algorithm: 'HS256',
    issuer: 'goalflow',
    audience: 'goalflow-app',
  }

  return jwt.sign(
    { userId },
    getSecret(),
    options
  )
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret(), {
    algorithms: ['HS256'],
    issuer: 'goalflow',
    audience: 'goalflow-app',
  })

  if (
    typeof decoded === 'string' ||
    typeof decoded.userId !== 'string'
  ) {
    throw new Error('Invalid authentication token')
  }

  return {
    userId: decoded.userId,
  }
}