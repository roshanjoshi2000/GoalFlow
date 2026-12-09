import { localDate } from '../activities/dateUtils'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import {
  X,
  CheckCircle2,
  Hash,
  Clock,
  BarChart3,
  Check,
  Loader2,
} from 'lucide-react'

import {
  goalCategories,
  goalColors,
} from './goalTypes'

import type {
  Goal,
  GoalInput,
  TrackingType,
  GoalFrequency,
} from './goalTypes'

interface Props {
  goal?: Goal | null
  onClose: () => void
  onSave: (input: GoalInput) => Promise<void>
}

const trackingOptions = [
  {
    value: 'completion',
    label: 'Completion',
    icon: CheckCircle2,
  },
  {
    value: 'counter',
    label: 'Counter',
    icon: Hash,
  },
  {
    value: 'duration',
    label: 'Duration',
    icon: Clock,
  },
  {
    value: 'quantity',
    label: 'Quantity',
    icon: BarChart3,
  },
] as const

export default function GoalForm({
  goal,
  onClose,
  onSave,
}: Props) {
  const [title, setTitle] = useState(goal?.title || '')
  const [description, setDescription] = useState(
    goal?.description || ''
  )
  const [category, setCategory] = useState(
    goal?.category || 'Productivity'
  )
  const [trackingType, setTrackingType] =
    useState<TrackingType>(
      goal?.trackingType || 'completion'
    )
  const [frequency, setFrequency] =
    useState<GoalFrequency>(
      goal?.frequency || 'daily'
    )
  const [target, setTarget] = useState(
    String(goal?.target || 1)
  )
  const [unit, setUnit] = useState(goal?.unit || '')
  const [weight, setWeight] = useState(
    String(goal?.weight || 1)
  )
  const [color, setColor] = useState(
    goal?.color || '#8B5CF6'
  )
  const [isActive, setIsActive] = useState(
    goal?.isActive ?? true
  )
  const [startDate, setStartDate] = useState(
    goal?.startDate || localDate()
  )

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose, saving])

  function changeTracking(type: TrackingType) {
    setTrackingType(type)

    if (type === 'completion') {
      setTarget('1')
      setUnit('')
    } else if (type === 'duration') {
      setTarget('30')
      setUnit('minutes')
    } else if (type === 'counter') {
      setTarget('1')
      setUnit('times')
    } else {
      setTarget('1')
      setUnit('')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')

    const numericTarget =
      trackingType === 'completion' ? 1 : Number(target)

    if (!title.trim()) {
      setError('Please enter a goal name.')
      return
    }

    if (
      !Number.isFinite(numericTarget) ||
      numericTarget <= 0
    ) {
      setError('Target must be greater than zero.')
      return
    }

    if (
      !Number.isFinite(Number(weight)) ||
      Number(weight) <= 0
    ) {
      setError('Weight must be greater than zero.')
      return
    }

    setSaving(true)

    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || null,
        category,
        trackingType,
        target: numericTarget,
        unit:
          trackingType === 'completion'
            ? null
            : unit.trim() || null,
        frequency,
        startDate,
        weight: Number(weight),
        color,
        isActive,
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save goal.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="gf-modal-backdrop"
      onClick={() => !saving && onClose()}
    >
      <section
        className="gf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-form-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="gf-modal-header">
          <div>
            <span className="gf-eyebrow">
              PERSONAL GROWTH
            </span>
            <h2 id="goal-form-title">
              {goal ? 'Edit your goal' : 'Create a new goal'}
            </h2>
            <p>Small actions. Meaningful progress.</p>
          </div>

          <button
            type="button"
            className="gf-icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit}>
          <fieldset disabled={saving}>
            <label className="gf-field">
              Goal name
              <input
                autoFocus
                required
                maxLength={150}
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Study for two hours"
              />
            </label>

            <label className="gf-field">
              Description (optional)
              <textarea
                rows={2}
                maxLength={2000}
                value={description}
                onChange={e =>
                  setDescription(e.target.value)
                }
                placeholder="Why is this goal important?"
              />
            </label>

            <div className="gf-form-grid">
              <label className="gf-field">
                Category
                <select
                  value={category}
                  onChange={e =>
                    setCategory(e.target.value)
                  }
                >
                  {Array.from(
                    new Set([...goalCategories, category])
                  ).map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="gf-field">
                Frequency
                <select
                  value={frequency}
                  onChange={e =>
                    setFrequency(
                      e.target.value as GoalFrequency
                    )
                  }
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
            </div>

            <label className="gf-field">
              Goal start date
              <input
                type="date"
                required
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
              <small style={{ color: '#a1a1aa' }}>
                Choose an earlier date to record historical
                achievements, or a future date to plan ahead.
              </small>
            </label>

            <div className="gf-field">
              How will you track this goal?

              <div className="gf-tracking-grid">
                {trackingOptions.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={
                      trackingType === option.value
                    }
                    className={
                      'gf-tracking-option ' +
                      (trackingType === option.value
                        ? 'selected'
                        : '')
                    }
                    onClick={() =>
                      changeTracking(option.value)
                    }
                  >
                    <option.icon size={18} />
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {trackingType !== 'completion' && (
              <div className="gf-form-grid">
                <label className="gf-field">
                  Target
                  <input
                    type="number"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    value={target}
                    onChange={e =>
                      setTarget(e.target.value)
                    }
                  />
                </label>

                <label className="gf-field">
                  Unit
                  <input
                    value={unit}
                    maxLength={30}
                    onChange={e =>
                      setUnit(e.target.value)
                    }
                    placeholder="minutes, litres, pages..."
                  />
                </label>
              </div>
            )}

            <label className="gf-field">
              Importance weight
              <select
                value={weight}
                onChange={e =>
                  setWeight(e.target.value)
                }
              >
                {Array.from(
                  new Set(['1', '2', '3', weight])
                ).map(value => (
                  <option key={value} value={value}>
                    {value === '1'
                      ? 'Normal'
                      : value === '2'
                        ? 'Important'
                        : value === '3'
                          ? 'High priority'
                          : value}
                  </option>
                ))}
              </select>
            </label>

            <div className="gf-field">
              Goal colour

              <div className="gf-color-list">
                {goalColors.map(item => (
                  <button
                    key={item}
                    type="button"
                    aria-label={`Select colour ${item}`}
                    aria-pressed={color === item}
                    className="gf-color-button"
                    style={{ background: item }}
                    onClick={() => setColor(item)}
                  >
                    {color === item && <Check size={17} />}
                  </button>
                ))}
              </div>
            </div>

            <label className="gf-checkbox">
              <input
                type="checkbox"
                checked={isActive}
                onChange={e =>
                  setIsActive(e.target.checked)
                }
              />
              Goal is active
            </label>
          </fieldset>

          {error && (
            <div className="gf-error" role="alert">
              {error}
            </div>
          )}

          <div className="gf-modal-actions">
            <button
              type="button"
              className="gf-secondary-button"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="gf-primary-button"
              disabled={saving}
            >
              {saving && (
                <Loader2
                  size={18}
                  className="gf-spin"
                />
              )}
              {saving
                ? 'Saving...'
                : goal
                  ? 'Save changes'
                  : 'Create goal'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

