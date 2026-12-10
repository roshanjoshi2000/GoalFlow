
import {
  Target,
  LayoutDashboard,
  ListChecks,
  Layers,
  ChartNoAxesCombined,
  Timer,
  Bell,
  Sparkles,
  Settings,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { name: 'Today', path: '/', icon: LayoutDashboard },
  { name: 'My Goals', path: '/goals', icon: ListChecks },
  { name: 'Packages', path: '/packages', icon: Layers },
  { name: 'Progress', path: '/progress', icon: ChartNoAxesCombined },
  { name: 'Focus', path: '/focus', icon: Timer },
  { name: 'Reminders', path: '/reminders', icon: Bell },
  { name: 'Intelligence', path: '/intelligence', icon: Sparkles },
  { name: 'Settings', path: '/settings', icon: Settings },
]

export default function Sidebar() {
  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-[#111218] p-5 lg:flex">

      {/* GoalFlow branding */}
      <div className="mb-12 flex items-center gap-3">
        <div className="rounded-xl bg-violet-500/15 p-3">
          <Target className="text-violet-400" size={26} />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">
            sadhana<span className="text-violet-400">.</span>
          </h1>
          <p className="text-xs text-zinc-500">
            Your personal growth space
          </p>
        </div>
      </div>

      {/* Navigation menu */}
      <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-zinc-500">
        WORKSPACE
      </p>

      <nav className="flex flex-col gap-2">
        {navigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-violet-500/15 text-violet-300'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={20} />
              {item.name}
            </NavLink>
          )
        })}
      </nav>

      {/* Application inspiration */}
      <div className="mt-auto rounded-2xl border border-violet-500/10 bg-violet-500/5 p-4">
        <p className="mb-2 text-sm font-semibold text-violet-300">
          Discipline. Accountability. Growth.
        </p>
        <p className="text-xs leading-relaxed text-zinc-500">
          Inspired by ISKCON's Sadhana Chart.
        </p>
      </div>

    </aside>
  )
}

