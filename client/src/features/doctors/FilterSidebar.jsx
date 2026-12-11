import { Button, Input, Select } from '../../components/ui/index.js';
import { LANGUAGES, SPECIALTY_NAMES } from '../../lib/constants.js';
import { cn } from '../../lib/utils.js';

const FEE_PRESETS = [
  { label: 'Under ₹500', min: '', max: '500' },
  { label: '₹500 – ₹800', min: '500', max: '800' },
  { label: 'Above ₹800', min: '800', max: '' },
];

/** Filters are plain URL params; this component just reads/writes them via `onChange`. */
export function FilterSidebar({ filters, onChange, onReset }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">Specialty</p>
        <div className="flex flex-col gap-0.5">
          {['', ...SPECIALTY_NAMES].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => onChange({ specialty: s })}
              className={cn(
                'rounded-lg px-3 py-1.5 text-left text-sm transition',
                filters.specialty === s ? 'bg-primary-50 font-medium text-primary-700' : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              {s || 'All specialties'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">Consultation fee</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {FEE_PRESETS.map((p) => {
            const active = filters.minFee === p.min && filters.maxFee === p.max;
            return (
              <button
                key={p.label}
                onClick={() => onChange(active ? { minFee: '', maxFee: '' } : { minFee: p.min, maxFee: p.max })}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition',
                  active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" min="0" placeholder="Min ₹" value={filters.minFee} onChange={(e) => onChange({ minFee: e.target.value })} aria-label="Minimum fee" />
          <Input type="number" min="0" placeholder="Max ₹" value={filters.maxFee} onChange={(e) => onChange({ maxFee: e.target.value })} aria-label="Maximum fee" />
        </div>
      </div>

      <Select label="Language" value={filters.language} onChange={(e) => onChange({ language: e.target.value })}>
        <option value="">Any language</option>
        {LANGUAGES.map((l) => (
          <option key={l}>{l}</option>
        ))}
      </Select>

      <Button variant="secondary" className="w-full" onClick={onReset}>
        Reset filters
      </Button>
    </div>
  );
}
