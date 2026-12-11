import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ClipboardList,
  Clock,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { Avatar, Badge } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cn } from '../lib/utils.js';

/** Sidebar items per role. Unapproved doctors only see their application pages. */
function navFor(user) {
  if (user.role === 'patient') {
    return [
      { to: '/patient', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/patient/appointments', label: 'My appointments', icon: CalendarDays },
      { to: '/patient/profile', label: 'Health profile', icon: HeartPulse },
      { to: '/doctors', label: 'Find doctors', icon: Search },
    ];
  }
  if (user.role === 'doctor') {
    if (user.doctorStatus !== 'approved') {
      return [
        { to: '/doctor', label: 'Application', icon: ClipboardList, end: true },
        { to: '/doctor/profile', label: 'Profile & documents', icon: FileText },
      ];
    }
    return [
      { to: '/doctor', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/doctor/appointments', label: 'Appointments', icon: CalendarDays },
      { to: '/doctor/availability', label: 'Availability', icon: Clock },
      { to: '/doctor/profile', label: 'Profile & documents', icon: FileText },
    ];
  }
  return [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/doctors', label: 'Doctor applications', icon: ShieldCheck },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
  ];
}

function Sidebar({ user, onLogout }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navFor(user).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">{user.role === 'doctor' ? `Dr. ${user.name}` : user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button onClick={onLogout} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Log out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the mobile drawer whenever the route changes
  useEffect(() => setDrawerOpen(false), [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleTone = { admin: 'violet', doctor: 'blue', patient: 'teal' }[user.role];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <Sidebar user={user} onLogout={onLogout} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-white shadow-xl">
            <button className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            <Sidebar user={user} onLogout={onLogout} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Logo />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone={roleTone} className="capitalize">{user.role}</Badge>
            <span className="hidden text-sm text-slate-500 sm:inline">Times shown in IST</span>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
