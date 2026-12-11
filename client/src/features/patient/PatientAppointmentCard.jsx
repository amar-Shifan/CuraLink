import { CalendarDays, Clock } from 'lucide-react';
import { Avatar, Button, Card, StatusBadge } from '../../components/ui/index.js';
import { formatDate, formatINR, formatTime } from '../../lib/utils.js';

const CANCEL_CUTOFF_MS = 2 * 60 * 60 * 1000;

/** One appointment row for the patient, with "complete payment" / "cancel" actions. */
export function PatientAppointmentCard({ appt, onCancel }) {
  const msToStart = new Date(appt.startAt).getTime() - Date.now();
  const canCancel =
    appt.status === 'pending_payment' || (appt.status === 'confirmed' && msToStart > CANCEL_CUTOFF_MS);

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={appt.doctor.name} src={appt.doctor.avatarUrl} />
          <div>
            <p className="font-semibold">Dr. {appt.doctor.name}</p>
            <p className="text-sm text-slate-500">{appt.doctor.specialty}</p>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-slate-400" /> {formatDate(appt.date)}</span>
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" /> {formatTime(appt.startTime)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">{formatINR(appt.fee)}</span>
            <StatusBadge status={appt.status} />
          </div>
          <div className="flex gap-2">
            {appt.status === 'pending_payment' && (
              <Button size="sm" to={`/checkout/${appt._id}`}>Complete payment</Button>
            )}
            {onCancel && canCancel && (
              <Button size="sm" variant="danger-soft" onClick={() => onCancel(appt)}>Cancel</Button>
            )}
            {onCancel && appt.status === 'confirmed' && !canCancel && (
              <span className="text-xs text-slate-400">Can&apos;t cancel within 2h</span>
            )}
          </div>
        </div>
      </div>
      {appt.reason && <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">Reason: {appt.reason}</p>}
    </Card>
  );
}
