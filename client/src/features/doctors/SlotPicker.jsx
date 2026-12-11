import { useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDoctorSlots } from '../../api/doctors.js';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/index.js';
import { addDays, cn, formatDate, formatTime } from '../../lib/utils.js';

/** Horizontal strip of the 14 bookable dates. `firstDate` comes from the server (IST "today"). */
export function DateStrip({ firstDate, value, onChange }) {
  const ref = useRef(null);
  const dates = Array.from({ length: 14 }, (_, i) => addDays(firstDate, i));
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => scroll(-1)} className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 sm:block" aria-label="Earlier dates">
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div ref={ref} className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {dates.map((d, i) => (
          <button
            key={d}
            onClick={() => onChange(d)}
            className={cn(
              'flex min-w-[64px] flex-col items-center rounded-xl border px-3 py-2 transition',
              value === d ? 'border-primary-600 bg-primary-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300'
            )}
          >
            <span className={cn('text-[11px] font-medium uppercase', value === d ? 'text-primary-100' : 'text-slate-400')}>
              {i === 0 ? 'Today' : i === 1 ? 'Tmrw' : formatDate(d, 'EEE')}
            </span>
            <span className="text-lg font-semibold leading-tight">{formatDate(d, 'd')}</span>
            <span className={cn('text-[11px]', value === d ? 'text-primary-100' : 'text-slate-400')}>{formatDate(d, 'MMM')}</span>
          </button>
        ))}
      </div>
      <button onClick={() => scroll(1)} className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 sm:block" aria-label="Later dates">
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

/** Grid of free slots for one doctor/date. */
export function SlotGrid({ doctorId, date, value, onChange }) {
  const { data: slots, isLoading, isError, refetch } = useDoctorSlots(doctorId, date);

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-10" />)}
      </div>
    );
  }
  if (isError) return <ErrorState message="Could not load slots." onRetry={refetch} />;
  if (!slots.length) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No free slots on this day"
        message="The doctor is either fully booked or not available. Try another date."
        className="py-8"
      />
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
      {slots.map((s) => (
        <button
          key={s.startTime}
          onClick={() => onChange(s.startTime)}
          className={cn(
            'rounded-xl border py-2.5 text-sm font-medium transition',
            value === s.startTime
              ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-700 hover:border-primary-400 hover:text-primary-700'
          )}
        >
          {formatTime(s.startTime)}
        </button>
      ))}
    </div>
  );
}
