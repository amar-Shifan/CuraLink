import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, FileText, Hourglass, RefreshCw, ShieldX } from 'lucide-react';
import { Button, Card } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { cn } from '../../lib/utils.js';

/** Shown to doctors whose application is pending or rejected, instead of practice pages. */
export default function ApplicationStatusPage() {
  const { user, refreshUser } = useAuth();
  const [checking, setChecking] = useState(false);
  const rejected = user.doctorStatus === 'rejected';

  // Re-check once on open, in case an admin approved the doctor meanwhile
  useEffect(() => {
    refreshUser().catch(() => {});
  }, [refreshUser]);

  const check = async () => {
    setChecking(true);
    try {
      const u = await refreshUser();
      if (u.doctorStatus === 'approved') toast.success('You are approved! Welcome to CuraLink.');
      else toast('Still under review', { icon: '⏳' });
    } finally {
      setChecking(false);
    }
  };

  const steps = [
    { label: 'Account created', done: true },
    { label: 'Profile and documents', done: true },
    { label: 'Admin review', done: false, current: true },
    { label: 'Go live and set availability', done: false },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-8 text-center">
        <div className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-full', rejected ? 'bg-red-50' : 'bg-amber-50')}>
          {rejected ? <ShieldX className="h-8 w-8 text-red-600" /> : <Hourglass className="h-8 w-8 text-amber-600" />}
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {rejected ? 'Application not approved' : 'Application under review'}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          {rejected
            ? 'Our team could not approve your application yet. Update your profile or documents and it will go back into review.'
            : 'Thanks for applying, Dr. ' + user.name + '. Our team reviews new doctors within 48 hours. Meanwhile, complete your profile and upload your documents.'}
        </p>

        {rejected && user.rejectionReason && (
          <div className="mx-auto mt-5 max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-left text-sm text-red-800">
            <p className="font-semibold">Reason from the reviewer</p>
            <p className="mt-1">{user.rejectionReason}</p>
          </div>
        )}

        {!rejected && (
          <ol className="mx-auto mt-8 max-w-sm space-y-3 text-left">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-3 text-sm">
                {s.done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <span className={cn('h-5 w-5 rounded-full border-2', s.current ? 'border-amber-500' : 'border-slate-300')} />
                )}
                <span className={cn(s.done ? 'text-slate-700' : s.current ? 'font-medium text-amber-700' : 'text-slate-400')}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button to="/doctor/profile">
            <FileText className="h-4 w-4" /> {rejected ? 'Update application' : 'Profile & documents'}
          </Button>
          <Button variant="secondary" onClick={check} loading={checking}>
            <RefreshCw className="h-4 w-4" /> Check status
          </Button>
        </div>
      </Card>
    </div>
  );
}
