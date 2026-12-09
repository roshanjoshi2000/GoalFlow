import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { useLocation, useNavigate } from 'react-router-dom'

import {
  Plus,
  Target,
  Search,
  Pencil,
  Trash2,
  BookOpen,
  Dumbbell,
  Droplets,
  Zap,
  Heart,
  Sunrise,
  Wallet,
  Layers,
  CheckCircle2,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { goalApi } from './goalApi'
import GoalForm from './GoalForm'

import type { Goal, GoalInput } from './goalTypes'

import './goals.css'

const filters = [
  'all',
  'daily',
  'weekly',
  'monthly',
] as const

function categoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case 'education': return BookOpen
    case 'fitness': return Dumbbell
    case 'wellbeing': return Heart
    case 'productivity': return Zap
    case 'discipline': return Sunrise
    case 'spirituality': return Sunrise
    case 'finance': return Wallet
    case 'lifestyle': return Droplets
    default: return Target
  }
}

export default function GoalsPage() {
  const { token } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [filter, setFilter] =
    useState<(typeof filters)[number]>('all')

  const [showForm, setShowForm] = useState(
    location.pathname === '/goals/new'
  )

  const [editing, setEditing] =
    useState<Goal | null>(null)

  const [deleting, setDeleting] =
    useState<Goal | null>(null)

  const [busy, setBusy] = useState(false)

  const loadGoals = useCallback(async () => {
    if (!token) {
      setGoals([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      setGoals(await goalApi.list(token))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load goals.'
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadGoals()
  }, [loadGoals])

  useEffect(() => {
    if (location.pathname === '/goals/new') {
      setEditing(null)
      setShowForm(true)
    }
  }, [location.pathname])

  useEffect(() => {
    if (!notice) return

    const timeout = window.setTimeout(
      () => setNotice(''),
      3500
    )

    return () => window.clearTimeout(timeout)
  }, [notice])

  const categories = useMemo(
    () => [...new Set(goals.map(goal => goal.category))],
    [goals]
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return goals.filter(goal => {
      const matchesSearch =
        `${goal.title} ${goal.category} ${goal.description || ''}`
          .toLowerCase()
          .includes(query)

      return (
        matchesSearch &&
        (filter === 'all' || goal.frequency === filter) &&
        (category === 'all' || goal.category === category)
      )
    })
  }, [goals, search, filter, category])

  function closeForm() {
    setShowForm(false)
    setEditing(null)

    if (location.pathname === '/goals/new') {
      navigate('/goals', { replace: true })
    }
  }

  function openCreate() {
    setEditing(null)
    setShowForm(true)
  }

  async function saveGoal(input: GoalInput) {
    if (!token) throw new Error('Please sign in again.')

    if (editing) {
      const updated = await goalApi.update(
        token,
        editing.id,
        input
      )

      setGoals(current =>
        current.map(goal =>
          goal.id === updated.id ? updated : goal
        )
      )

      setNotice('Goal updated successfully.')
    } else {
      const created = await goalApi.create(token, input)

      setGoals(current => [created, ...current])
      setNotice('Your new goal is ready.')
    }

    closeForm()
  }

  async function confirmDelete() {
    if (!token || !deleting) return

    setBusy(true)
    setError('')

    try {
      await goalApi.remove(token, deleting.id)

      setGoals(current =>
        current.filter(goal => goal.id !== deleting.id)
      )

      setDeleting(null)
      setNotice('Goal deleted successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete goal.'
      )
      setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="gf-goals-page">
      <header className="gf-page-header">
        <div>
          <span className="gf-eyebrow">
            YOUR PERSONAL JOURNEY
          </span>

          <h1>My Goals<span>.</span></h1>

          <p>Build discipline. One goal at a time.</p>
        </div>

        <button
          className="gf-primary-button"
          onClick={openCreate}
        >
          <Plus size={20} />
          New goal
        </button>
      </header>

      <div className="gf-stats-grid">
        <article className="gf-stat-card">
          <div className="gf-stat-icon purple">
            <Target size={21} />
          </div>
          <div>
            <span>Total goals</span>
            <strong>{loading ? '-' : goals.length}</strong>
          </div>
        </article>

        <article className="gf-stat-card">
          <div className="gf-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Active goals</span>
            <strong>
              {loading
                ? '-'
                : goals.filter(goal => goal.isActive).length}
            </strong>
          </div>
        </article>

        <article className="gf-stat-card">
          <div className="gf-stat-icon blue">
            <Layers size={21} />
          </div>
          <div>
            <span>Categories</span>
            <strong>
              {loading ? '-' : categories.length}
            </strong>
          </div>
        </article>
      </div>

      <div className="gf-toolbar">
        <div className="gf-search">
          <Search size={19} />
          <input
            aria-label="Search goals"
            placeholder="Search your goals..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          className="gf-category-select"
          aria-label="Filter by category"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>

          {categories.map(item => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <button
          className="gf-icon-button"
          aria-label="Refresh goals"
          disabled={loading}
          onClick={() => void loadGoals()}
        >
          <RefreshCw
            size={19}
            className={loading ? 'gf-spin' : ''}
          />
        </button>
      </div>

      <div className="gf-filters">
        {filters.map(item => (
          <button
            key={item}
            aria-pressed={filter === item}
            className={
              'gf-filter ' +
              (filter === item ? 'selected' : '')
            }
            onClick={() => setFilter(item)}
          >
            {item === 'all' ? 'All goals' : item}
          </button>
        ))}
      </div>

      {error && (
        <div className="gf-error" role="alert">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="gf-empty">
          <Loader2 size={32} className="gf-spin" />
          <p>Loading your goals...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="gf-empty">
          <div className="gf-empty-icon">
            <Target size={36} />
          </div>

          <h2>
            {goals.length
              ? 'No matching goals'
              : 'Your journey starts here'}
          </h2>

          <p>
            {goals.length
              ? 'Try a different search or filter.'
              : 'Create your first goal and start building better habits.'}
          </p>

          {!goals.length && !error && (
            <button
              className="gf-primary-button"
              onClick={openCreate}
            >
              <Plus size={18} />
              Create your first goal
            </button>
          )}
        </div>
      ) : (
        <div className="gf-goal-grid">
          {filtered.map(goal => {
            const Icon = categoryIcon(goal.category)
            const color = goal.color || '#8B5CF6'

            return (
              <article
                key={goal.id}
                className="gf-goal-card"
              >
                <div className="gf-goal-top">
                  <div
                    className="gf-goal-icon"
                    style={{
                      color,
                      background: `${color}20`,
                    }}
                  >
                    <Icon size={24} />
                  </div>

                  <span
                    className={
                      'gf-status ' +
                      (goal.isActive ? 'active' : '')
                    }
                  >
                    {goal.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>

                <span className="gf-goal-category">
                  {goal.category}
                </span>

                <h2>{goal.title}</h2>

                <p className="gf-goal-description">
                  {goal.description ||
                    'Every small step counts.'}
                </p>

                <div className="gf-target-box">
                  <span>Target</span>

                  <strong>
                    {goal.trackingType === 'completion'
                      ? 'Complete once'
                      : `${goal.target} ${goal.unit || ''}`}
                  </strong>

                  <small>{goal.frequency}</small>
                </div>

                <div className="gf-card-footer">
                  <span className="gf-tracking-label">
                    {goal.trackingType}
                  </span>

                  <div className="gf-card-actions">
                    <button
                      className="gf-icon-button"
                      aria-label={`Edit ${goal.title}`}
                      title="Edit goal"
                      onClick={() => {
                        setEditing(goal)
                        setShowForm(true)
                      }}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      className="gf-icon-button danger"
                      aria-label={`Delete ${goal.title}`}
                      title="Delete goal"
                      onClick={() => setDeleting(goal)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {showForm && (
        <GoalForm
          goal={editing}
          onClose={closeForm}
          onSave={saveGoal}
        />
      )}

      {deleting && (
        <div className="gf-modal-backdrop">
          <section
            className="gf-modal gf-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-goal-title"
          >
            <div className="gf-delete-icon">
              <Trash2 size={26} />
            </div>

            <h2 id="delete-goal-title">Delete this goal?</h2>

            <p>
              "{deleting.title}" will be removed from
              your active goal list. Existing activity
              records will be preserved.
            </p>

            <div className="gf-modal-actions">
              <button
                className="gf-secondary-button"
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>

              <button
                className="gf-danger-button"
                disabled={busy}
                onClick={() => void confirmDelete()}
              >
                {busy ? 'Deleting...' : 'Delete goal'}
              </button>
            </div>
          </section>
        </div>
      )}

      {notice && (
        <div className="gf-toast" role="status">
          <CheckCircle2 size={20} />
          {notice}
        </div>
      )}
    </section>
  )
}
