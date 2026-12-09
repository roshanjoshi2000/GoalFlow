import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  Target,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from './useAuth'
import './auth.css'

export default function AuthPage({
  mode,
}: {
  mode: 'login' | 'register'
}) {
  const isRegister = mode === 'register'
  const { login, register, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (isRegister && password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      if (isRegister) {
        await register(fullName, email, password)
      } else {
        await login(email, password)
      }

      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="gf-auth">
      <section className="gf-auth-brand">
        <div className="gf-brand-logo">
          <span className="gf-logo-icon">
            <Target size={28} />
          </span>
          <span>goalflow<span className="gf-accent">.</span></span>
        </div>

        <div className="gf-brand-content">
          <span className="gf-eyebrow">
            BUILD YOUR BETTER SELF
          </span>

          <h1>
            Small actions.
            <br />
            <span>Meaningful progress.</span>
          </h1>

          <p>
            Build better habits, stay accountable and
            become the person you aspire to be.
          </p>

          <div className="gf-ring-visual">
            <svg viewBox="0 0 240 240" aria-hidden="true">
              {[
                { r: 100, color: '#8b5cf6', progress: 0.85 },
                { r: 78, color: '#34d399', progress: 0.72 },
                { r: 56, color: '#60a5fa', progress: 0.92 },
              ].map((ring) => (
                <g key={ring.r}>
                  <circle
                    cx="120"
                    cy="120"
                    r={ring.r}
                    fill="none"
                    stroke={ring.color}
                    strokeOpacity="0.12"
                    strokeWidth="14"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r={ring.r}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * ring.r * ring.progress} ${2 * Math.PI * ring.r}`}
                    transform="rotate(-90 120 120)"
                  />
                </g>
              ))}
              <text
                x="120"
                y="119"
                textAnchor="middle"
                fill="white"
                fontSize="30"
                fontWeight="700"
              >
                83%
              </text>
              <text
                x="120"
                y="139"
                textAnchor="middle"
                fill="#a1a1aa"
                fontSize="9"
              >
                DAILY FLOW
              </text>
            </svg>
          </div>

          <div className="gf-ring-caption">
            Discipline. Accountability. Growth.
          </div>

          <small className="gf-demo-label">
            Illustrative progress preview
          </small>
        </div>

        <footer className="gf-brand-footer">
          <p>Inspired by ISKCON's Sadhana Chart</p>
          <small>
            Rooted in timeless principles.
            Powered by modern technology.
          </small>
        </footer>
      </section>

      <section className="gf-auth-panel">
        <div className="gf-auth-card">
          <span className="gf-eyebrow">
            YOUR JOURNEY STARTS HERE
          </span>

          <h2>
            {isRegister ? 'Create your account.' : 'Welcome back.'}
          </h2>

          <p className="gf-auth-subtitle">
            {isRegister
              ? 'Start building a more intentional life.'
              : 'Ready to make today count?'}
          </p>

          {error && (
            <div className="gf-auth-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <label>
                Full name
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                  maxLength={100}
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={255}
                required
              />
            </label>

            <label>
              Password
              <div className="gf-password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </label>

            {isRegister && (
              <label>
                Confirm password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                />
              </label>
            )}

            <button
              className="gf-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <LoaderCircle className="gf-spinner" size={20} />
              ) : (
                <>
                  {isRegister ? 'Create account' : 'Sign in'}
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          <p className="gf-switch">
            {isRegister
              ? 'Already have an account?'
              : 'New to GoalFlow?'}
            {' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </p>

          <div className="gf-security-note">
            <ShieldCheck size={16} />
            Passwords protected with bcrypt
          </div>
        </div>
      </section>
    </main>
  )
}
