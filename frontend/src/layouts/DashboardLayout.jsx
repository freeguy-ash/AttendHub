import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, ClipboardList, PlusSquare, LogOut, GraduationCap } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

// One layout for all roles. Only the menu items change.
const NAV = {
  student: [
    { to: '/student', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/student/tests', label: 'Tests', icon: ClipboardList },
  ],
  cr: [
    { to: '/cr', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/cr/tests', label: 'Tests', icon: ClipboardList },
    { to: '/cr/tests/new', label: 'New test', icon: PlusSquare },
  ],
  admin: [
    { to: '/admin', label: 'Reports', icon: LayoutDashboard, end: true },
    { to: '/admin/tests', label: 'Tests', icon: ClipboardList },
    { to: '/admin/tests/new', label: 'New test', icon: PlusSquare },
  ],
};

export default function DashboardLayout({ group }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[group];

  const link = ({ isActive }) =>
    `flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
      isActive ? 'bg-white text-brand-700 shadow-sm' : 'text-black/60 hover:text-ink'
    }`;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <GraduationCap size={19} />
            </span>
            <span>AttendHub</span>
          </div>

          <nav className="hidden items-center gap-1 rounded-full bg-black/[0.04] p-1 md:flex">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={link}>
                <Icon size={15} /> {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-black/[0.08] bg-paper px-3 py-1.5 text-xs sm:flex">
              <span className="h-2 w-2 rounded-full bg-brand-600" />
              <span className="font-semibold text-ink">{user.full_name}</span>
              {user.roll_number ? (
                <span className="font-mono font-semibold text-black/50 tabular-nums">{user.roll_number}</span>
              ) : null}
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                {user.role}
              </span>
            </div>
            <button onClick={handleLogout} className="btn-ghost !rounded-full !px-3 !py-2" aria-label="Log out" title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-black/[0.06] bg-white/95 p-2 backdrop-blur md:hidden">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-4 py-1.5 text-[11px] font-semibold transition ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-black/50'
              }`
            }
          >
            <Icon size={19} /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
