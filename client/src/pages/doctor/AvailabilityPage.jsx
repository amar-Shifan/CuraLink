import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { useMyDoctorProfile, useUpdateAvailability } from '../../api/doctors.js';
import { Button, Card, ErrorState, PageHeader, Skeleton } from '../../components/ui/index.js';
import { SLOT_OPTIONS, WEEK_DAYS } from '../../lib/constants.js';
import { cn, formatTime, generateSlots, isEndAfterStart } from '../../lib/utils.js';

const DEFAULT_RANGE = { start: '09:00', end: '13:00' };

/** [{day, start, end}] -> { 0: [{start,end}], 1: [...], ... } */
const toDayMap = (weekly = []) => {
  const map = Object.fromEntries(WEEK_DAYS.map((d) => [d.value, []]));
  for (const w of weekly) map[w.day].push({ start: w.start, end: w.end });
  return map;
};

const toWeekly = (map) =>
  Object.entries(map).flatMap(([day, ranges]) => ranges.map((r) => ({ day: Number(day), start: r.start, end: r.end })));

const timeInput =
  'h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm shadow-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100';

export default function AvailabilityPage() {
  const { data, isLoading, isError, refetch } = useMyDoctorProfile();
  const save = useUpdateAvailability();

  const [days, setDays] = useState(null);
  const [slotMinutes, setSlotMinutes] = useState(20);
  const [previewDay, setPreviewDay] = useState(1);

  useEffect(() => {
    if (data) {
      setDays(toDayMap(data.availability.weekly));
      setSlotMinutes(data.availability.slotMinutes);
    }
  }, [data]);

  const invalid = useMemo(
    () => days && Object.values(days).some((ranges) => ranges.some((r) => !isEndAfterStart(r.start, r.end))),
    [days]
  );

  if (isError) return <ErrorState onRetry={refetch} />;
  if (isLoading || !days) return <Skeleton className="h-[520px]" />;

  const setRanges = (day, ranges) => setDays((d) => ({ ...d, [day]: ranges }));
  const toggleDay = (day) => setRanges(day, days[day].length ? [] : [{ ...DEFAULT_RANGE }]);
  const updateRange = (day, i, key, value) =>
    setRanges(day, days[day].map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  const addRange = (day) => {
    const last = days[day].at(-1);
    setRanges(day, [...days[day], last ? { start: last.end, end: last.end < '20:00' ? '20:00' : '23:00' } : { ...DEFAULT_RANGE }]);
  };

  const weeklyTotal = WEEK_DAYS.reduce((sum, d) => sum + generateSlots(days[d.value], slotMinutes).length, 0);
  const preview = generateSlots(days[previewDay], slotMinutes);

  const onSave = async () => {
    try {
      await save.mutateAsync({ weekly: toWeekly(days), slotMinutes });
      toast.success('Availability saved. Patients can now book these slots.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Availability"
        description="Set your weekly consulting hours (IST). Patients can book up to 14 days ahead."
        actions={
          <Button onClick={onSave} loading={save.isPending} disabled={invalid}>
            Save availability
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="divide-y divide-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">Slot length</p>
              <p className="text-sm text-slate-500">How long each consultation lasts.</p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              {SLOT_OPTIONS.map((m) => (
                <button
                  key={m}
                  onClick={() => setSlotMinutes(m)}
                  className={cn('rounded-lg px-4 py-1.5 text-sm font-medium transition', slotMinutes === m ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500')}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          {WEEK_DAYS.map((d) => {
            const ranges = days[d.value];
            const on = ranges.length > 0;
            return (
              <div key={d.value} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                <label className="flex w-40 shrink-0 cursor-pointer items-center gap-3 pt-1.5">
                  {/* Toggle switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggleDay(d.value)}
                    className={cn('relative h-6 w-11 rounded-full transition', on ? 'bg-primary-600' : 'bg-slate-200')}
                  >
                    <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
                  </button>
                  <span className={cn('text-sm font-medium', on ? 'text-slate-800' : 'text-slate-400')}>{d.label}</span>
                </label>

                <div className="flex-1 space-y-2">
                  {!on && <p className="pt-1.5 text-sm text-slate-400">Unavailable</p>}
                  {ranges.map((r, i) => {
                    const bad = !isEndAfterStart(r.start, r.end);
                    return (
                      <div key={i} className="flex flex-wrap items-center gap-2">
                        <input type="time" step="300" value={r.start} onChange={(e) => updateRange(d.value, i, 'start', e.target.value)} className={timeInput} aria-label="Start time" />
                        <span className="text-sm text-slate-400">to</span>
                        <input type="time" step="300" value={r.end} onChange={(e) => updateRange(d.value, i, 'end', e.target.value)} className={cn(timeInput, bad && 'border-red-300')} aria-label="End time" />
                        <button onClick={() => setRanges(d.value, ranges.filter((_, idx) => idx !== i))} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove range">
                          <Trash2 className="h-4 w-4" />
                        </button>
                        {bad && <span className="text-xs text-red-600">End must be after start</span>}
                      </div>
                    );
                  })}
                  {on && (
                    <button onClick={() => addRange(d.value)} className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline">
                      <Plus className="h-3.5 w-3.5" /> Add another range
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </Card>

        <Card className="h-fit p-5 xl:sticky xl:top-24">
          <p className="font-semibold">Live preview</p>
          <p className="text-sm text-slate-500">{weeklyTotal} slots per week</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {WEEK_DAYS.map((d) => {
              const count = generateSlots(days[d.value], slotMinutes).length;
              return (
                <button
                  key={d.value}
                  onClick={() => setPreviewDay(d.value)}
                  className={cn(
                    'flex flex-col items-center rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                    previewDay === d.value ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {d.short}
                  <span className={cn('text-[10px]', previewDay === d.value ? 'text-primary-100' : 'text-slate-400')}>{count}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 max-h-80 overflow-y-auto">
            {preview.length ? (
              <div className="grid grid-cols-3 gap-1.5">
                {preview.map((t) => (
                  <span key={t} className="rounded-lg border border-primary-100 bg-primary-50 py-1.5 text-center text-xs font-medium text-primary-700">
                    {formatTime(t)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">No slots on this day.</p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
