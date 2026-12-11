import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useAdminAppointments } from '../../api/admin.js';
import { EmptyState, ErrorState, PageHeader, Pagination, Select, StatusBadge, Table, TableSkeleton } from '../../components/ui/index.js';
import { STATUS_STYLES } from '../../lib/constants.js';
import { formatDate, formatINR, formatTime } from '../../lib/utils.js';

const STATUSES = ['pending_payment', 'confirmed', 'completed', 'cancelled', 'expired'];

export default function AdminAppointmentsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useAdminAppointments({ status, page, limit: 10 });

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Every booking on the platform."
        actions={
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="w-48"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_STYLES[s].label}</option>
            ))}
          </Select>
        }
      />

      {isError && <ErrorState onRetry={refetch} />}

      <Table head={['When (IST)', 'Patient', 'Doctor', 'Fee', 'Platform fee', 'Status']}>
        {isLoading && <TableSkeleton cols={6} />}
        {data?.data.map((a) => (
          <tr key={a._id} className="hover:bg-slate-50/60">
            <td className="whitespace-nowrap px-4 py-3">
              <p className="font-medium text-slate-800">{formatDate(a.date, 'd MMM yyyy')}</p>
              <p className="text-xs text-slate-500">{formatTime(a.startTime)}</p>
            </td>
            <td className="px-4 py-3">
              <p className="text-slate-800">{a.patient?.name}</p>
              <p className="text-xs text-slate-500">{a.patient?.email}</p>
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-slate-800">Dr. {a.doctor?.name}</td>
            <td className="px-4 py-3">{formatINR(a.fee)}</td>
            <td className="px-4 py-3 text-slate-500">{formatINR(a.platformFee)}</td>
            <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
          </tr>
        ))}
      </Table>
      {data && !data.data.length && <EmptyState icon={CalendarDays} title="No appointments" className="mt-4" />}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}
