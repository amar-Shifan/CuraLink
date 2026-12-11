import { Clock } from 'lucide-react';
import { Avatar, Button, Card, StatusBadge } from '../../components/ui/index.js';
import { formatDate, formatTime } from '../../lib/utils.js';

/** Appointment as the doctor sees it: patient, reason, time, and a "mark completed" action. */
export function DoctorAppointmentRow({ appt, onComplete, completing, showDate = true }) {
  const started = new Date(appt.startAt) <= new Date();
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Avatar name={appt.patient.name} size="sm" className="mt-0.5" />
          <div className="min-w-0">
            <p className="font-medium text-slate-800">{appt.patient.name}</p>
            <p className="text-sm text-slate-500">{appt.reason || 'No reason given'}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="text-right text-sm">
            <p className="flex items-center gap-1.5 font-medium text-slate-700">
              <Clock className="h-4 w-4 text-slate-400" /> {formatTime(appt.startTime)} – {formatTime(appt.endTime)}
            </p>
            {showDate && <p className="text-xs text-slate-500">{formatDate(appt.date)}</p>}
          </div>
          <StatusBadge status={appt.status} />
          {onComplete && appt.status === 'confirmed' && started && (
            <Button size="sm" variant="soft" loading={completing} onClick={() => onComplete(appt._id)}>
              Mark done
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
