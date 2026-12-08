
import { NavLink } from 'react-router-dom'
import {
  House,
  ListTodo,
  Plus,
  ChartNoAxesCombined,
  UserRound,
} from 'lucide-react'

const navigation = [
  { name: 'Today', path: '/', icon: House },
  { name: 'Routine', path: '/routine', icon: ListTodo },
  { name: 'Add', path: '/goals/new', icon: Plus },
  { name: 'Insights', path: '/insights', icon: ChartNoAxesCombined },
  { name: 'You', path: '/settings', icon: UserRound },
]

export default function BottomNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#111218]/95 backdrop-blur-xl lg:hidden"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-3">

        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={name}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `flex min-w-14 flex-col items-center gap-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-violet-400'
                  : 'text-zinc-500 hover:text-zinc-200'
              }`
            }
          >
            {name === 'Add' ? (
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500 text-white shadow-lg shadow-violet-500/20">
                <Icon size={25} />
              </span>
            ) : (
              <span className="flex h-11 items-center justify-center">
                <Icon size={22} />
              </span>
            )}

            <span>{name}</span>
          </NavLink>
        ))}

      </div>
    </nav>
  )
}
