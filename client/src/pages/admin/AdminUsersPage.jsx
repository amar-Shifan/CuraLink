import { useState } from 'react';
import toast from 'react-hot-toast';
import { Ban, Search, Users } from 'lucide-react';
import { useAdminUsers, useToggleBlock } from '../../api/admin.js';
import { getErrorMessage } from '../../api/client.js';
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Pagination,
  Select,
  Table,
  TableSkeleton,
} from '../../components/ui/index.js';
import { useDebounce } from '../../lib/useDebounce.js';
import { formatDate } from '../../lib/utils.js';

const ROLE_TONE = { admin: 'violet', doctor: 'blue', patient: 'teal' };

export default function AdminUsersPage() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const debouncedQ = useDebounce(q);
  const { data, isLoading, isError, refetch } = useAdminUsers({ q: debouncedQ, role, page, limit: 10 });
  const toggle = useToggleBlock();
  const [target, setTarget] = useState(null);

  const confirm = async () => {
    const block = !target.isBlocked;
    try {
      await toggle.mutateAsync({ id: target.id, block });
      toast.success(`${target.name} ${block ? 'blocked' : 'unblocked'}`);
      setTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Users" description="Search accounts and block misuse. Blocking signs the user out everywhere." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          icon={Search}
          placeholder="Search name or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className="flex-1"
          aria-label="Search users"
        />
        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="sm:w-48"
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          <option value="patient">Patients</option>
          <option value="doctor">Doctors</option>
          <option value="admin">Admins</option>
        </Select>
      </div>

      {isError && <ErrorState onRetry={refetch} />}

      <Table head={['User', 'Role', 'Status', 'Joined', '']}>
        {isLoading && <TableSkeleton cols={5} />}
        {data?.data.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50/60">
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <Avatar name={u.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">{u.email}</p>
                </div>
              </div>
            </td>
            <td className="px-4 py-3"><Badge tone={ROLE_TONE[u.role]} className="capitalize">{u.role}</Badge></td>
            <td className="px-4 py-3">{u.isBlocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="teal">Active</Badge>}</td>
            <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(u.createdAt.slice(0, 10), 'd MMM yyyy')}</td>
            <td className="px-4 py-3 text-right">
              {u.role !== 'admin' && (
                <Button size="sm" variant={u.isBlocked ? 'secondary' : 'danger-soft'} onClick={() => setTarget(u)}>
                  {u.isBlocked ? 'Unblock' : <><Ban className="h-3.5 w-3.5" /> Block</>}
                </Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
      {data && !data.data.length && <EmptyState icon={Users} title="No users found" className="mt-4" />}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}

      <ConfirmModal
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={confirm}
        loading={toggle.isPending}
        variant={target?.isBlocked ? 'primary' : 'danger'}
        title={target?.isBlocked ? 'Unblock user?' : 'Block user?'}
        confirmLabel={target?.isBlocked ? 'Unblock' : 'Block'}
        message={
          target &&
          (target.isBlocked
            ? `${target.name} will be able to log in again.`
            : `${target.name} will be signed out immediately and won't be able to log in.${target.role === 'doctor' ? ' Their profile will be hidden from search.' : ''}`)
        }
      />
    </>
  );
}
