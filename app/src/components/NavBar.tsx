import { NavLink } from 'react-router-dom'
import { Home, Video, FileText, History, Settings } from 'lucide-react'

// The 5 pages of the app, in menu order.
const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Video },
  { to: '/report', label: 'Report', icon: FileText },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

// Phone: fixed bar at the bottom (easy to reach with the thumb).
// Laptop (md and wider): normal bar at the top.
function NavBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-800 bg-slate-950/95 md:static md:border-t-0 md:border-b">
      <div className="mx-auto flex max-w-6xl items-center md:gap-6 md:px-6 md:py-3">
        <span className="hidden text-lg font-bold text-emerald-400 md:mr-auto md:block">DriveSafe AI</span>

        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2 text-xs md:flex-none md:flex-row md:gap-2 md:text-sm ${
                isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default NavBar
