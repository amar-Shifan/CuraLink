import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Hourglass, Lock, XCircle } from 'lucide-react';
import { useAppointment, useVerifyPayment } from '../../api/appointments.js';
import { getErrorMessage } from '../../api/client.js';
import { Badge, Button, Card, EmptyState, PageSpinner } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { BookingSummary } from '../../features/booking/BookingSummary.jsx';
import { openRazorpayCheckout } from '../../features/booking/razorpay.js';
import { formatINR } from '../../lib/utils.js';

/** mm:ss left until the slot hold expires. */
function useCountdown(until) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = until ? new Date(until).getTime() - now : 0;
  const s = Math.max(0, Math.floor(ms / 1000));
  return { expired: ms <= 0, label: `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` };
}

export default function CheckoutPage() {
  const { appointmentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useAppointment(appointmentId);
  const verify = useVerifyPayment(appointmentId);
  const countdown = useCountdown(data?.appointment.expiresAt);
  const [busy, setBusy] = useState(false);

  if (isLoading) return <PageSpinner />;
  if (isError || !data) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Booking not found" action={<Button to="/patient/appointments">My appointments</Button>} />
      </div>
    );
  }

  const { appointment: appt, order } = data;
  if (appt.status === 'confirmed') return <Navigate to={`/booking/success/${appt._id}`} replace />;

  const holdGone = appt.status !== 'pending_payment' || countdown.expired;
  if (holdGone) {
    return (
      <div className="container-page max-w-xl py-16">
        <EmptyState
          icon={Hourglass}
          title="This booking is no longer awaiting payment"
          message="The 10-minute hold expired or the booking was cancelled. Pick a slot again to continue."
          action={<Button to={`/doctors/${appt.doctor._id}`}>Choose another slot</Button>}
        />
      </div>
    );
  }

  const pay = async (body) => {
    try {
      await verify.mutateAsync(body);
      toast.success('Payment successful! Appointment confirmed.');
      navigate(`/booking/success/${appt._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Payment failed'));
    }
  };

  const payWithRazorpay = async () => {
    setBusy(true);
    try {
      const result = await openRazorpayCheckout({ order, user, description: `Consultation with Dr. ${appt.doctor.name}` });
      await pay(result);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-page max-w-4xl py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
          <p className="mt-1 text-sm text-slate-500">Complete the payment to confirm your appointment.</p>
        </div>
        <Badge tone="amber" className="text-sm">
          <Hourglass className="h-3.5 w-3.5" /> Slot held for {countdown.label}
        </Badge>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-6">
          {order.mode === 'mock' ? (
            <>
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary-600" />
                <h2 className="font-semibold">Mock payment gateway</h2>
                <Badge tone="violet">Test mode</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                No real money moves. Use the buttons below to simulate a successful or failed payment.
              </p>
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
                <p className="text-slate-500">Order ID</p>
                <p className="font-mono text-xs text-slate-700">{order.orderId}</p>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Button size="lg" loading={verify.isPending} onClick={() => pay({ success: true })}>
                  <Lock className="h-4 w-4" /> Pay {formatINR(appt.fee)}
                </Button>
                <Button size="lg" variant="danger-soft" disabled={verify.isPending} onClick={() => pay({ success: false })}>
                  <XCircle className="h-4 w-4" /> Simulate failure
                </Button>
              </div>
              {verify.isError && (
                <p className="mt-4 text-sm text-slate-500">Payment didn&apos;t go through. Your slot is still held, so you can try again.</p>
              )}
            </>
          ) : (
            <>
              <h2 className="font-semibold">Pay securely with Razorpay</h2>
              <p className="mt-2 text-sm text-slate-500">UPI, cards, net banking and wallets (Razorpay test mode).</p>
              <Button size="lg" className="mt-6 w-full" loading={busy || verify.isPending} onClick={payWithRazorpay}>
                <Lock className="h-4 w-4" /> Pay {formatINR(appt.fee)}
              </Button>
            </>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-500">Booking summary</h2>
          <BookingSummary doctor={appt.doctor} date={appt.date} startTime={appt.startTime} endTime={appt.endTime} fee={appt.fee} />
          {appt.reason && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">“{appt.reason}”</p>}
        </Card>
      </div>
    </div>
  );
}
