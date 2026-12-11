import { Link } from 'react-router-dom';
import { cn } from '../lib/utils.js';

export function Logo({ className, to = '/' }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2 font-semibold tracking-tight text-slate-900', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-emerald-500 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
          <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
        </svg>
      </span>
      <span className="text-lg">
        Cura<span className="text-primary-600">Link</span>
      </span>
    </Link>
  );
}
