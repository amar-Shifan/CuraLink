import { useParams } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { useAppointment } from '../../api/appointments.js';
import { Button, Card, EmptyState, PageSpinner, StatusBadge } from '../../components/ui/index.js';
import { BookingSummary } from '../../features/booking/BookingSummary.jsx';

export default function BookingSuccessPage() {
  const { appointmentId } = useParams();
  const { data, isLoading, isError } = useAppointment(appointmentId);

  if (isLoading) return <PageSpinner />;
  if (isError || !data) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Booking not found" action={<Button to="/patient/appointments">My appointments</Button>} />
      </div>
    );
  }
  const appt = data.appointment;

  return (
    <div className="container-page max-w-xl py-12">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 className="h-9 w-9 text-emerald-600" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">You&apos;re booked!</h1>
        <p className="mt-1 text-sm text-slate-500">
          We&apos;ve sent the details to your email. See you at the consultation.
        </p>
      </div>

      <Card className="mt-8 p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-500">Appointment summary</p>
          <StatusBadge status={appt.status} />
        </div>
        <BookingSummary doctor={appt.doctor} date={appt.date} startTime={appt.startTime} endTime={appt.endTime} fee={appt.fee} />
        {appt.payment?.paymentId && (
          <p className="mt-4 text-xs text-slate-500">
            Payment ID: <span className="font-mono">{appt.payment.paymentId}</span>
          </p>
        )}
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <Mail className="h-4 w-4" /> Need to cancel? You can do it from your dashboard up to 2 hours before.
        </p>
      </Card>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="secondary" to="/doctors">Book another</Button>
        <Button to="/patient/appointments">My appointments</Button>
      </div>
    </div>
  );
}
