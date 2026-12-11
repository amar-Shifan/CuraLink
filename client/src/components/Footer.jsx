import { Link } from 'react-router-dom';
import { Logo } from './Logo.jsx';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-sm text-sm text-slate-500">Consult verified doctors online, from anywhere in India.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
          <Link to="/doctors" className="hover:text-primary-700">Find doctors</Link>
          <Link to="/register?role=doctor" className="hover:text-primary-700">Join as a doctor</Link>
          <Link to="/login" className="hover:text-primary-700">Log in</Link>
        </nav>
      </div>
      <div className="border-t border-slate-100">
        <div className="container-page flex flex-col gap-1 py-4 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} CuraLink</p>
          <p className="font-medium text-amber-700">Demo project, not for real medical use.</p>
        </div>
      </div>
    </footer>
  );
}
