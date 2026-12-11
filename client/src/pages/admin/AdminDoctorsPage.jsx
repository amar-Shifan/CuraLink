import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, ExternalLink, FileText, ShieldCheck, X } from 'lucide-react';
import { useAdminDoctors, useReviewDoctor } from '../../api/admin.js';
import { fileUrl, getErrorMessage } from '../../api/client.js';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../components/ui/index.js';
import { formatINR } from '../../lib/utils.js';

const isImage = (url) => /\.(png|jpe?g)$/i.test(url);

function DocumentsModal({ doctor, onClose }) {
  return (
    <Modal open={!!doctor} onClose={onClose} title={doctor && `Documents · Dr. ${doctor.user.name}`} description={doctor && `License: ${doctor.licenseNumber || 'not provided'}`} size="lg">
      {doctor?.documents.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {doctor.documents.map((d, i) => (
            <a key={i} href={fileUrl(d.url)} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-xl border border-slate-200 hover:border-primary-300">
              {isImage(d.url) ? (
                <img src={fileUrl(d.url)} alt={d.name} className="h-40 w-full object-cover" />
              ) : (
                <div className="flex h-40 items-center justify-center bg-slate-50">
                  <FileText className="h-10 w-10 text-slate-400 group-hover:text-primary-600" />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="truncate">{d.name}</span>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
            </a>
          ))}
        </div>
      ) : (
        <EmptyState icon={FileText} title="No documents uploaded" message="Ask the doctor to upload their license before approving." />
      )}
    </Modal>
  );
}

function RejectModal({ doctor, onClose }) {
  const review = useReviewDoctor();
  const [reason, setReason] = useState('');
  const tooShort = reason.trim().length < 5;

  const submit = async () => {
    try {
      await review.mutateAsync({ id: doctor.id, action: 'reject', reason: reason.trim() });
      toast.success(`Dr. ${doctor.user.name}'s application rejected`);
      setReason('');
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Modal
      open={!!doctor}
      onClose={onClose}
      title="Reject application"
      description={doctor && `Dr. ${doctor.user.name} will be emailed this reason.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={submit} loading={review.isPending} disabled={tooShort}>Reject</Button>
        </>
      }
    >
      <Textarea label="Reason" rows={4} placeholder="e.g. License number could not be verified with the medical council." value={reason} onChange={(e) => setReason(e.target.value)} hint="At least 5 characters" />
    </Modal>
  );
}

export default function AdminDoctorsPage() {
  const [status, setStatus] = useState('pending');
  const { data, isLoading, isError, refetch } = useAdminDoctors(status);
  const review = useReviewDoctor();
  const [docsFor, setDocsFor] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const approve = async (doctor) => {
    try {
      await review.mutateAsync({ id: doctor.id, action: 'approve' });
      toast.success(`Dr. ${doctor.user.name} approved and now live`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Doctor applications" description="Verify documents before doctors appear in search." />
      <Tabs
        className="mb-5"
        value={status}
        onChange={setStatus}
        tabs={[
          { value: 'pending', label: 'Pending' },
          { value: 'approved', label: 'Approved' },
          { value: 'rejected', label: 'Rejected' },
        ]}
      />

      {isError && <ErrorState onRetry={refetch} />}
      <div className="space-y-3">
        {isLoading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-32" />)}
        {data?.map((d) => (
          <Card key={d.id} className="p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <Avatar name={d.user.name} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">Dr. {d.user.name}</p>
                    <StatusBadge status={d.status} />
                    {d.user.isBlocked && <Badge tone="red">Blocked</Badge>}
                  </div>
                  <p className="text-sm text-slate-500">{d.user.email}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span>{d.specialty}</span>
                    <span>{d.experienceYears} yrs exp</span>
                    <span>{formatINR(d.consultationFee)}</span>
                    <span>License: {d.licenseNumber || '—'}</span>
                  </div>
                  {d.qualifications && <p className="mt-1 text-xs text-slate-500">{d.qualifications}</p>}
                  {d.status === 'rejected' && d.rejectionReason && (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">Reason: {d.rejectionReason}</p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setDocsFor(d)}>
                  <FileText className="h-4 w-4" /> Documents ({d.documents.length})
                </Button>
                {d.status !== 'approved' && (
                  <Button size="sm" onClick={() => approve(d)} loading={review.isPending && review.variables?.id === d.id && review.variables?.action === 'approve'}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                )}
                {d.status !== 'rejected' && (
                  <Button variant="danger-soft" size="sm" onClick={() => setRejecting(d)}>
                    <X className="h-4 w-4" /> {d.status === 'approved' ? 'Revoke' : 'Reject'}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
        {data && !data.length && (
          <EmptyState icon={ShieldCheck} title={`No ${status} applications`} message={status === 'pending' ? 'You are all caught up.' : undefined} />
        )}
      </div>

      <DocumentsModal doctor={docsFor} onClose={() => setDocsFor(null)} />
      <RejectModal doctor={rejecting} onClose={() => setRejecting(null)} />
    </>
  );
}
