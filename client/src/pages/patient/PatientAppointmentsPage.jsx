import { useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays } from 'lucide-react';
import { useCancelAppointment, useMyAppointments } from '../../api/appointments.js';
import { getErrorMessage } from '../../api/client.js';
import { Button, ConfirmModal, EmptyState, ErrorState, PageHeader, Skeleton, Tabs } from '../../components/ui/index.js';
import { PatientAppointmentCard } from '../../features/patient/PatientAppointmentCard.jsx';
import { formatDate, formatTime } from '../../lib/utils.js';

export default function PatientAppointmentsPage() {
  const [tab, setTab] = useState('upcoming');
  const [toCancel, setToCancel] = useState(null);
  const { data, isLoading, isError, refetch } = useMyAppointments();
  const cancel = useCancelAppointment();

  const list = data?.[tab] ?? [];

  const onConfirmCancel = async () => {
    try {
      await cancel.mutateAsync(toCancel._id);
      toast.success('Appointment cancelled');
      setToCancel(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="My appointments" description="Your upcoming and past consultations." actions={<Button to="/doctors">Book new</Button>} />

      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'upcoming', label: 'Upcoming', count: data?.upcoming.length },
          { value: 'past', label: 'Past', count: data?.past.length },
        ]}
      />

      {isError && <ErrorState onRetry={refetch} />}
      <div className="space-y-3">
        {isLoading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28" />)}
        {list.map((a) => (
          <PatientAppointmentCard key={a._id} appt={a} onCancel={tab === 'upcoming' ? setToCancel : undefined} />
        ))}
        {data && !list.length && (
          <EmptyState
            icon={CalendarDays}
            title={tab === 'upcoming' ? 'Nothing scheduled' : 'No past appointments yet'}
            message={tab === 'upcoming' ? 'Book a consultation and it will show up here.' : 'Completed and cancelled consultations appear here.'}
            action={tab === 'upcoming' && <Button to="/doctors">Find a doctor</Button>}
          />
        )}
      </div>

      <ConfirmModal
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        onConfirm={onConfirmCancel}
        loading={cancel.isPending}
        title="Cancel this appointment?"
        confirmLabel="Yes, cancel"
        message={
          toCancel &&
          `Your consultation with Dr. ${toCancel.doctor.name} on ${formatDate(toCancel.date)} at ${formatTime(toCancel.startTime)} will be cancelled and the slot released.`
        }
      />
    </>
  );
}
