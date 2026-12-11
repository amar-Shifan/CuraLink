import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { homeFor, useAuth } from '../context/AuthContext.jsx';
import { cn } from '../lib/utils.js';
import { Logo } from './Logo.jsx';
import { Avatar, Button } from './ui/index.js';

const linkClass = ({ isActive }) =>
  cn('text-sm font-medium transition-colors', isActive ? 'text-primary-700' : 'text-slate-600 hover:text-slate-900');

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/doctors" className={linkClass}>Find doctors</NavLink>
            <a href="/#how-it-works" className="text-sm font-medium text-slate-600 hover:text-slate-900">How it works</a>
            <a href="/#specialties" className="text-sm font-medium text-slate-600 hover:text-slate-900">Specialties</a>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Button variant="soft" size="sm" to={homeFor(user)}>
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Button>
              <div className="flex items-center gap-2 pl-2">
                <Avatar name={user.name} size="sm" />
                <span className="max-w-[120px] truncate text-sm font-medium text-slate-700">{user.name}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={onLogout} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" to="/login">Log in</Button>
              <Button size="sm" to="/register">Get started</Button>
            </>
          )}
        </div>

        <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white md:hidden" onClick={() => setOpen(false)}>
          <nav className="container-page flex flex-col gap-1 py-3">
            <NavLink to="/doctors" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Find doctors</NavLink>
            <a href="/#how-it-works" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">How it works</a>
            {user ? (
              <>
                <NavLink to={homeFor(user)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Dashboard</NavLink>
                <button onClick={onLogout} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">Log out</button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button variant="secondary" to="/login">Log in</Button>
                <Button to="/register">Get started</Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
