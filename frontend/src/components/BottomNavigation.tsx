import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  House,
  ListChecks,
  Layers,
  ChartNoAxesCombined,
  Menu,
  Timer,
  Bell,
  Sparkles,
  Settings,
  X,
  ChevronRight,
} from 'lucide-react'

const navigation = [
  { name: 'Today', path: '/', icon: House },
  { name: 'My Goals', path: '/goals', icon: ListChecks },
  { name: 'Packages', path: '/packages', icon: Layers },
  { name: 'Progress', path: '/progress', icon: ChartNoAxesCombined },
]

const moreNavigation = [
  { name: 'Focus', path: '/focus', icon: Timer },
  { name: 'Reminders', path: '/reminders', icon: Bell },
  { name: 'Intelligence', path: '/intelligence', icon: Sparkles },
  { name: 'Settings', path: '/settings', icon: Settings },
]

export default function BottomNavigation() {
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()

  const moreActive = moreNavigation.some(
    item => item.path === location.pathname
  )

  useEffect(() => {
    if (!moreOpen) return

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMoreOpen(false)
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [moreOpen])

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="absolute inset-0 bg-black/60"
            onClick={() => setMoreOpen(false)}
          />

          <section
            id="mobile-more-menu"
            aria-label="More navigation options"
            className="absolute inset-x-3 bottom-24 rounded-3xl border border-white/10 bg-[#17181e] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Your workspace
                </h2>
                <p className="text-xs text-zinc-500">
                  Explore more of Sadhana
                </p>
              </div>

              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
                className="rounded-xl bg-white/5 p-2 text-zinc-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-2">
              {moreNavigation.map(({ name, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl p-4 transition-colors ${
                      isActive
                        ? 'bg-violet-500/15 text-violet-300'
                        : 'bg-white/5 text-zinc-300'
                    }`
                  }
                >
                  <Icon size={22} className="text-violet-400" />
                  <span className="flex-1 text-sm font-medium">
                    {name}
                  </span>
                  <ChevronRight size={17} />
                </NavLink>
              ))}
            </div>
          </section>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#111218]/95 backdrop-blur-xl lg:hidden"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-around px-1 py-3">
          {navigation.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                `flex min-w-12 flex-1 flex-col items-center gap-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-violet-400'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`
              }
            >
              <Icon size={22} />
              <span>{name}</span>
            </NavLink>
          ))}

          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
            onClick={() => setMoreOpen(!moreOpen)}
            className={`flex min-w-12 flex-1 flex-col items-center gap-1.5 text-[10px] font-medium ${
              moreOpen || moreActive
                ? 'text-violet-400'
                : 'text-zinc-500'
            }`}
          >
            {moreOpen ? <X size={22} /> : <Menu size={22} />}
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  )
}

