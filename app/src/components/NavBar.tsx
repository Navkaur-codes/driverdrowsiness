import { NavLink } from 'react-router-dom'
import { Home, Video, FileText, History, BarChart3, Settings } from 'lucide-react'

// The pages of the app, in menu order (Results = test results, Final plan Step 6).
const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Video },
  { to: '/report', label: 'Report', icon: FileText },
  { to: '/history', label: 'History', icon: History },
  { to: '/results', label: 'Results', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

// Phone: fixed bar at the bottom (easy to reach with the thumb).
// Laptop (md and wider): normal bar at the top.
function NavBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-paper/95 backdrop-blur md:static md:border-t-0 md:border-b print:hidden">
      <div className="mx-auto flex max-w-6xl items-center md:gap-1 md:px-6 md:py-3">
        {/* Wordmark: a small road-sign square + the name and subline */}
        <span className="hidden items-center gap-2.5 text-ink md:mr-auto md:flex">
          <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] bg-signal" />
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-bold tracking-tight">DriveSafe</span>
            <span className="text-[11px] text-muted">Driver Drowsiness Detection System 2.0</span>
          </span>
        </span>

        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2 text-xs md:flex-none md:flex-row md:gap-2 md:rounded-md md:px-3 md:py-1.5 md:text-sm ${
                isActive ? 'font-semibold text-ink md:bg-sunk' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Icon size={20} className="md:h-4 md:w-4" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default NavBar
