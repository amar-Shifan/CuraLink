import { CalendarDays, Clock } from 'lucide-react';
import { Avatar } from '../../components/ui/index.js';
import { formatDate, formatINR, formatTime } from '../../lib/utils.js';

/** Doctor + date/time + fee block reused by the booking, checkout and success pages. */
export function BookingSummary({ doctor, date, startTime, endTime, fee }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar name={doctor.name} src={doctor.avatarUrl} />
        <div>
          <p className="font-semibold">Dr. {doctor.name}</p>
          <p className="text-sm text-slate-500">{doctor.specialty}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays className="h-3.5 w-3.5" /> Date</p>
          <p className="mt-0.5 font-medium">{formatDate(date)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><Clock className="h-3.5 w-3.5" /> Time (IST)</p>
          <p className="mt-0.5 font-medium">
            {formatTime(startTime)}
            {endTime && ` – ${formatTime(endTime)}`}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm text-slate-500">Consultation fee</span>
        <span className="text-lg font-semibold">{formatINR(fee)}</span>
      </div>
    </div>
  );
}
