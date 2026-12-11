import { Activity, CalendarCheck, Hourglass, IndianRupee, Stethoscope, Users, Wallet } from 'lucide-react';
import { useAdminStats } from '../../api/admin.js';
import { Button, Card, ErrorState, PageHeader, Skeleton, StatCard, StatusBadge } from '../../components/ui/index.js';
import { BookingsChart } from '../../features/admin/BookingsChart.jsx';
import { formatINR } from '../../lib/utils.js';

export default function AdminOverviewPage() {
  const { data, isLoading, isError, refetch } = useAdminStats();

  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <>
      <PageHeader title="Admin overview" description="Platform health at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[104px]" />)
        ) : (
          <>
            <StatCard label="Patients" value={data.patients} icon={Users} />
            <StatCard label="Approved doctors" value={data.doctors.approved} icon={Stethoscope} tone="blue" hint={`${data.doctors.total} total · ${data.doctors.rejected} rejected`} />
            <StatCard label="Pending applications" value={data.doctors.pending} icon={Hourglass} tone="amber" />
            <StatCard label="Appointments" value={data.appointments.total} icon={CalendarCheck} tone="violet" hint={`${data.appointments.confirmed} confirmed · ${data.appointments.completed} completed`} />
            <StatCard label="Total revenue" value={formatINR(data.totalRevenue)} icon={IndianRupee} tone="emerald" hint="Confirmed + completed bookings" />
            <StatCard label="Platform earnings" value={formatINR(data.platformEarnings)} icon={Wallet} tone="rose" hint="10% platform fee" />
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary-600" />
            <h2 className="font-semibold">Bookings per day</h2>
            <span className="text-sm text-slate-500">· last 14 days</span>
          </div>
          {isLoading ? <Skeleton className="h-72" /> : <BookingsChart data={data.bookingsPerDay} />}
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Appointments by status</h2>
          {isLoading ? (
            <Skeleton className="h-48" />
          ) : (
            <ul className="space-y-3">
              {['confirmed', 'completed', 'pending_payment', 'cancelled', 'expired'].map((s) => (
                <li key={s} className="flex items-center justify-between">
                  <StatusBadge status={s} />
                  <span className="font-semibold text-slate-800">{data.appointments[s]}</span>
                </li>
              ))}
            </ul>
          )}
          {data?.doctors.pending > 0 && (
            <Button variant="soft" className="mt-6 w-full" to="/admin/doctors">
              Review {data.doctors.pending} application{data.doctors.pending > 1 ? 's' : ''}
            </Button>
          )}
        </Card>
      </div>
    </>
  );
}
