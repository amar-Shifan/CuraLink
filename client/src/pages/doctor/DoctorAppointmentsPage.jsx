import { useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { useCompleteAppointment, useDoctorAppointments } from '../../api/doctors.js';
import { EmptyState, ErrorState, PageHeader, Skeleton, Tabs } from '../../components/ui/index.js';
import { DoctorAppointmentRow } from '../../features/doctor/DoctorAppointmentRow.jsx';
import { formatDate, todayIST } from '../../lib/utils.js';

/** Splits appointments into today / upcoming / past (by IST date and start time). */
function split(items = []) {
  const today = todayIST();
  const now = new Date();
  return {
    today: items.filter((a) => a.date === today && ['confirmed', 'completed', 'pending_payment'].includes(a.status)),
    upcoming: items.filter((a) => a.date > today && ['confirmed', 'pending_payment'].includes(a.status)),
    past: items.filter((a) => new Date(a.startAt) < now && a.date !== today).reverse(),
  };
}

export default function DoctorAppointmentsPage() {
  const [tab, setTab] = useState('today');
  const { data, isLoading, isError, refetch } = useDoctorAppointments();
  const complete = useCompleteAppointment();
  const groups = split(data);
  const list = groups[tab];

  const onComplete = async (id) => {
    try {
      await complete.mutateAsync(id);
      toast.success('Marked as completed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Group upcoming/past by date for readability
  const byDate = list.reduce((acc, a) => {
    (acc[a.date] ||= []).push(a);
    return acc;
  }, {});

  return (
    <>
      <PageHeader title="Appointments" description="Your consultations with patients. Times in IST." />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'today', label: 'Today', count: data ? groups.today.length : undefined },
          { value: 'upcoming', label: 'Upcoming', count: data ? groups.upcoming.length : undefined },
          { value: 'past', label: 'Past', count: data ? groups.past.length : undefined },
        ]}
      />

      {isError && <ErrorState onRetry={refetch} />}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      )}

      {data && !list.length && (
        <EmptyState
          icon={CalendarDays}
          title={`No ${tab === 'today' ? 'appointments today' : `${tab} appointments`}`}
          message="Bookings show up here as soon as patients pay for a slot."
        />
      )}

      <div className="space-y-6">
        {Object.entries(byDate).map(([date, items]) => (
          <div key={date}>
            {tab !== 'today' && <p className="mb-2 text-sm font-semibold text-slate-500">{formatDate(date)}</p>}
            <div className="space-y-2">
              {items.map((a) => (
                <DoctorAppointmentRow
                  key={a._id}
                  appt={a}
                  showDate={false}
                  onComplete={onComplete}
                  completing={complete.isPending && complete.variables === a._id}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
