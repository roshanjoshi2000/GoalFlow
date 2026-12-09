import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Layers,
  GraduationCap,
  Dumbbell,
  Heart,
  Zap,
  Sunrise,
  Scale,
  ArrowRight,
  CheckCircle2,
  X,
  RefreshCw,
  Sparkles,
  Target,
  Loader2,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { packageApi } from './packageApi'

import type {
  GoalPackage,
  PackageDetails,
} from './packageTypes'

const appearances = {
  'Balanced Life': {
    icon: Scale,
    color: '#a78bfa',
  },
  'Student Success': {
    icon: GraduationCap,
    color: '#60a5fa',
  },
  'Fitness Journey': {
    icon: Dumbbell,
    color: '#fb923c',
  },
  'Productivity': {
    icon: Zap,
    color: '#facc15',
  },
  'Mental Wellbeing': {
    icon: Heart,
    color: '#34d399',
  },
  'Sadhana & Discipline': {
    icon: Sunrise,
    color: '#f9a8d4',
  },
}

function appearance(name: string) {
  return appearances[name as keyof typeof appearances] || {
    icon: Layers,
    color: '#a78bfa',
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong'
}

export default function PackagesPage() {
  const { token } = useAuth()

  const [packages, setPackages] = useState<GoalPackage[]>([])
  const [selected, setSelected] =
    useState<PackageDetails | null>(null)

  const [loading, setLoading] = useState(true)
  const [opening, setOpening] = useState<string | null>(null)
  const [adopting, setAdopting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filter, setFilter] = useState('All packages')

  async function loadPackages() {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      setPackages(await packageApi.getAll(token))
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    if (!token) return

    packageApi.getAll(token)
      .then(data => {
        if (!cancelled) setPackages(data)
      })
      .catch(error => {
        if (!cancelled) setError(errorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (!selected) return

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !adopting) {
        setSelected(null)
      }
    }

    window.addEventListener('keydown', handleKey)

    return () =>
      window.removeEventListener('keydown', handleKey)
  }, [selected, adopting])

  async function openPackage(id: string) {
    if (!token) return

    setOpening(id)
    setError('')
    setSuccess('')

    try {
      setSelected(await packageApi.getById(token, id))
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOpening(null)
    }
  }

  async function adoptPackage() {
    if (!token || !selected || adopting) return

    setAdopting(true)
    setError('')

    try {
      const result = await packageApi.adopt(
        token,
        selected.id
      )

      setPackages(current =>
        current.map(item =>
          item.id === selected.id
            ? { ...item, isAdopted: true }
            : item
        )
      )

      setSuccess(
        `${result.name} added successfully! ` +
        `${result.goalsCreated} new goals are ready.`
      )

      setSelected(null)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setAdopting(false)
    }
  }

  const adoptedCount = packages.filter(
    item => item.isAdopted
  ).length

  const categories = [
    'All packages',
    'My packages',
    ...new Set(packages.map(item => item.category)),
  ]

  const visiblePackages = packages.filter(item => {
    if (filter === 'All packages') return true
    if (filter === 'My packages') return item.isAdopted
    return item.category === filter
  })

  return (
    <div className="space-y-8 pb-12">

      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">
          Curated for your growth
        </p>

        <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
          Find your flow<span className="text-violet-500">.</span>
        </h1>

        <p className="mt-3 text-zinc-400">
          Meaningful routines. Thoughtfully designed.
          Personalised for your journey.
        </p>
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/60 to-[#17181e] p-7 md:p-10">

        <div className="relative z-10 max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-300">
            <Sparkles size={15} />
            Your journey, your rules
          </div>

          <h2 className="text-2xl font-bold md:text-3xl">
            Great habits start with a simple routine.
          </h2>

          <p className="mt-4 leading-relaxed text-zinc-400">
            Choose a curated package and instantly add
            its goals to your personal workspace.
            Customise every target to suit your lifestyle.
          </p>
        </div>

        <Target
          size={240}
          strokeWidth={0.7}
          className="absolute -bottom-16 -right-12 text-violet-500/15"
        />

      </section>

      <div className="grid grid-cols-2 gap-4">

        <div className="rounded-2xl border border-white/5 bg-[#17181e] p-5">
          <Layers className="mb-3 text-violet-400" />
          <p className="text-sm text-zinc-400">
            Available packages
          </p>
          <p className="mt-1 text-3xl font-bold">
            {packages.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#17181e] p-5">
          <CheckCircle2 className="mb-3 text-emerald-400" />
          <p className="text-sm text-zinc-400">
            My packages
          </p>
          <p className="mt-1 text-3xl font-bold">
            {adoptedCount}
          </p>
        </div>

      </div>

      {success && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-300">
          <span>{success}</span>
          <Link
            to="/goals"
            className="flex items-center gap-2 font-semibold"
          >
            View my goals <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {error && !selected && (
        <div role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex flex-wrap gap-2">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                filter === category
                  ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                  : 'border-white/5 bg-[#17181e] text-zinc-400 hover:text-white'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <button
          onClick={loadPackages}
          disabled={loading}
          aria-label="Refresh packages"
          className="rounded-xl border border-white/5 bg-[#17181e] p-3 text-zinc-400"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
        </button>

      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-violet-400" />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {visiblePackages.map(item => {
            const design = appearance(item.name)
            const Icon = design.icon

            return (
              <article
                key={item.id}
                className="group flex flex-col rounded-3xl border border-white/5 bg-[#17181e] p-6 transition hover:border-violet-500/30"
              >

                <div className="flex items-start justify-between">

                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-2xl"
                    style={{
                      color: design.color,
                      backgroundColor: `${design.color}18`,
                    }}
                  >
                    <Icon size={27} />
                  </div>

                  {item.isAdopted && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                      <CheckCircle2 size={13} />
                      Adopted
                    </span>
                  )}

                </div>

                <p className="mt-6 text-xs uppercase tracking-wider text-zinc-500">
                  {item.category}
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  {item.name}
                </h2>

                <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">
                  {item.description ||
                    'Build a consistent and meaningful routine.'}
                </p>

                <div className="mt-6 flex items-center gap-2 border-t border-white/5 pt-4 text-sm text-zinc-400">
                  <Layers size={16} />
                  {item.goalCount} curated goals
                </div>

                <button
                  onClick={() => openPackage(item.id)}
                  disabled={opening !== null}
                  className="mt-5 flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition hover:brightness-125 disabled:opacity-60"
                  style={{
                    backgroundColor: `${design.color}15`,
                    color: design.color,
                  }}
                >
                  {opening === item.id
                    ? 'Loading...'
                    : 'Explore package'}

                  <ArrowRight size={17} />
                </button>

              </article>
            )
          })}

        </div>
      )}

      {!loading && visiblePackages.length === 0 && (
        <div className="rounded-3xl border border-white/5 bg-[#17181e] p-12 text-center">
          <Layers className="mx-auto mb-4 text-violet-400" size={36} />
          <h3 className="text-lg font-semibold">
            No packages to display
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            Try exploring another category.
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-violet-500/10 bg-violet-500/5 p-5">
        <p className="font-semibold text-violet-300">
          Rooted in timeless principles.
          Powered by modern technology.
        </p>
        <p className="mt-2 text-sm text-zinc-400">
          GoalFlow is independently developed and inspired
          by ISKCON's Sadhana Chart.
        </p>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!adopting) setSelected(null)
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="package-title"
            onClick={event => event.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#17181e] p-6 md:p-8"
          >

            <div className="flex items-start justify-between gap-4">

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-violet-400">
                  Your new routine
                </p>

                <h2 id="package-title" className="mt-3 text-3xl font-bold">
                  {selected.name}
                </h2>
              </div>

              <button
                onClick={() => setSelected(null)}
                disabled={adopting}
                aria-label="Close package preview"
                className="rounded-xl bg-white/5 p-2 text-zinc-400"
              >
                <X size={22} />
              </button>

            </div>

            <p className="mt-4 leading-relaxed text-zinc-400">
              {selected.description}
            </p>

            <h3 className="mb-4 mt-8 font-semibold">
              What's included
            </h3>

            <div className="space-y-3">

              {selected.goals.map(goal => (
                <div
                  key={goal.id}
                  className="flex items-center gap-4 rounded-2xl border border-white/5 bg-[#101116] p-4"
                >

                  <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                    <Target size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {goal.title}
                    </p>

                    <p className="mt-1 text-sm capitalize text-zinc-500">
                      {goal.category} · {goal.frequency}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-violet-300">
                      {goal.trackingType === 'completion'
                        ? 'Complete once'
                        : `${goal.target} ${goal.unit || ''}`}
                    </p>
                    <p className="text-xs capitalize text-zinc-500">
                      {goal.trackingType}
                    </p>
                  </div>

                </div>
              ))}

            </div>

            <p className="mt-5 text-sm text-zinc-400">
              All goals can be edited after adding this
              package to your workspace.
            </p>

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </p>
            )}

            {selected.isAdopted ? (
              <Link
                to="/goals"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/15 py-4 font-semibold text-emerald-300"
              >
                <CheckCircle2 size={20} />
                Already adopted - View my goals
              </Link>
            ) : (
              <button
                onClick={adoptPackage}
                disabled={adopting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-4 font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
              >
                {adopting ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Sparkles size={20} />
                )}

                {adopting
                  ? 'Adding your goals...'
                  : 'Adopt this package'}
              </button>
            )}

          </section>

        </div>
      )}

    </div>
  )
}
