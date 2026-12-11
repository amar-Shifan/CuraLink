import { CalendarCheck, CalendarDays, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { useMyAppointments } from '../../api/appointments.js';
import { Avatar, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatCard } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, formatTime } from '../../lib/utils.js';

export default function PatientOverviewPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useMyAppointments();

  const next = data?.upcoming.find((a) => a.status === 'confirmed');
  const count = (list, status) => list?.filter((a) => a.status === status).length ?? 0;

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]} 👋`}
        description="Here's what's coming up with your health."
        actions={<Button to="/doctors"><Search className="h-4 w-4" /> Find a doctor</Button>}
      />

      {isError && <ErrorState onRetry={refetch} />}

      <div className="grid gap-4 sm:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[104px]" />)
        ) : (
          <>
            <StatCard label="Upcoming" value={count(data?.upcoming, 'confirmed')} icon={CalendarCheck} />
            <StatCard label="Completed" value={count(data?.past, 'completed')} icon={CheckCircle2} tone="blue" />
            <StatCard label="Cancelled" value={count(data?.past, 'cancelled')} icon={XCircle} tone="rose" />
          </>
        )}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Next appointment</h2>
      {isLoading ? (
        <Skeleton className="h-36" />
      ) : next ? (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-5 bg-gradient-to-r from-primary-600 to-emerald-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={next.doctor.name} size="lg" className="ring-4 ring-white/20" />
              <div>
                <p className="text-lg font-semibold">Dr. {next.doctor.name}</p>
                <p className="text-primary-100">{next.doctor.specialty}</p>
              </div>
            </div>
            <div className="flex gap-6 text-sm">
              <div>
                <p className="flex items-center gap-1.5 text-primary-100"><CalendarDays className="h-4 w-4" /> Date</p>
                <p className="font-semibold">{formatDate(next.date)}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-primary-100"><Clock className="h-4 w-4" /> Time</p>
                <p className="font-semibold">{formatTime(next.startTime)} IST</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <p className="text-sm text-slate-500">The video room opens a few minutes before your slot (coming soon).</p>
            <Button variant="secondary" size="sm" to="/patient/appointments">View all</Button>
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming appointments"
          message="Find a doctor and book a consultation in a couple of minutes."
          action={<Button to="/doctors">Find a doctor</Button>}
        />
      )}
    </>
  );
}
