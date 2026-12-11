import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

const inputBase =
  'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500';
const tone = (error) =>
  error
    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
    : 'border-slate-200 focus:border-primary-400 focus:ring-primary-100';

/** Label + control + hint/error. Used by Input, Select and Textarea. */
export function Field({ label, error, hint, htmlFor, className, children }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, className, id, icon: Icon, ...props }, ref) {
  const inputId = id || props.name;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} className={className}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
        <input ref={ref} id={inputId} className={cn(inputBase, tone(error), Icon && 'pl-9')} {...props} />
      </div>
    </Field>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, className, id, children, ...props }, ref) {
  const selectId = id || props.name;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={selectId} className={className}>
      <select ref={ref} id={selectId} className={cn(inputBase, tone(error), 'pr-8')} {...props}>
        {children}
      </select>
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, className, id, rows = 4, ...props }, ref) {
  const areaId = id || props.name;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={areaId} className={className}>
      <textarea ref={ref} id={areaId} rows={rows} className={cn(inputBase, tone(error), 'resize-y')} {...props} />
    </Field>
  );
});
