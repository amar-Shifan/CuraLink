import { CalendarCheck, CalendarDays, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { useDoctorAppointments, useDoctorStats } from '../../api/doctors.js';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton, StatCard } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { DoctorAppointmentRow } from '../../features/doctor/DoctorAppointmentRow.jsx';
import { formatINR, todayIST } from '../../lib/utils.js';

export default function DoctorOverviewPage() {
  const { user } = useAuth();
  const stats = useDoctorStats();
  const today = useDoctorAppointments({ date: todayIST() });
  const todays = today.data?.filter((a) => ['confirmed', 'completed'].includes(a.status)) ?? [];

  return (
    <>
      <PageHeader
        title={`Good to see you, Dr. ${user.name.split(' ')[0]}`}
        description="Your practice at a glance."
        actions={<Button variant="secondary" to="/doctor/availability"><Clock className="h-4 w-4" /> Edit availability</Button>}
      />

      {stats.isError && <ErrorState onRetry={stats.refetch} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.isLoading ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[104px]" />)
        ) : (
          stats.data && (
            <>
              <StatCard label="Today" value={stats.data.todayCount} icon={CalendarDays} />
              <StatCard label="Upcoming" value={stats.data.upcomingCount} icon={CalendarCheck} tone="blue" />
              <StatCard label="Completed" value={stats.data.completedCount} icon={CheckCircle2} tone="violet" />
              <StatCard label="Total earnings" value={formatINR(stats.data.totalEarnings)} icon={Wallet} tone="emerald" hint="After 10% platform fee" />
            </>
          )
        )}
      </div>

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Today&apos;s schedule</h2>
        <Button variant="ghost" size="sm" to="/doctor/appointments">All appointments</Button>
      </div>
      {today.isLoading ? (
        <Skeleton className="h-40" />
      ) : todays.length ? (
        <div className="space-y-2">
          {todays.map((a) => <DoctorAppointmentRow key={a._id} appt={a} showDate={false} />)}
        </div>
      ) : (
        <EmptyState icon={CalendarDays} title="No consultations today" message="Enjoy the quiet, or open more slots in your availability." />
      )}
    </>
  );
}
