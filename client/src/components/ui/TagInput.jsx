import { useState } from 'react';
import { X } from 'lucide-react';
import { Field } from './Field.jsx';

/**
 * Free-text list input (languages, allergies...). Enter or comma adds a tag.
 * `suggestions` renders quick-add chips. Works as a controlled react-hook-form field.
 */
export function TagInput({ label, value = [], onChange, placeholder, suggestions = [], error, hint, max = 20 }) {
  const [text, setText] = useState('');

  const add = (raw) => {
    const tag = raw.trim();
    if (!tag || value.length >= max) return;
    if (value.some((v) => v.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
    setText('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(text);
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const unused = suggestions.filter((s) => !value.includes(s));

  return (
    <Field label={label} error={error} hint={hint}>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-sm focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-100">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700">
            {tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove ${tag}`}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(text)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[120px] flex-1 border-0 bg-transparent py-1 text-sm focus:outline-none"
        />
      </div>
      {unused.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {unused.slice(0, 8).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="rounded-lg border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-500 hover:border-primary-400 hover:text-primary-700"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </Field>
  );
}
