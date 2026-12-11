import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Info } from 'lucide-react';
import { useCreateAppointment } from '../../api/appointments.js';
import { getErrorMessage } from '../../api/client.js';
import { useDoctor } from '../../api/doctors.js';
import { Button, Card, EmptyState, PageSpinner, Textarea } from '../../components/ui/index.js';
import { BookingSummary } from '../../features/booking/BookingSummary.jsx';

/** Step 1 of booking: confirm details and add a reason, then claim the slot. */
export default function BookAppointmentPage() {
  const { doctorId } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date');
  const time = params.get('time');
  const navigate = useNavigate();

  const { data: doctor, isLoading, isError } = useDoctor(doctorId);
  const create = useCreateAppointment();
  const [reason, setReason] = useState('');

  if (isLoading) return <PageSpinner />;
  if (isError || !doctor || !date || !time) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Booking details missing" message="Pick a doctor and a time slot first." action={<Button to="/doctors">Find doctors</Button>} />
      </div>
    );
  }

  const onConfirm = async () => {
    try {
      const { appointment } = await create.mutateAsync({ doctorId, date, startTime: time, reason });
      navigate(`/checkout/${appointment._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not book this slot'));
      // The slot was taken by someone else: send them back to pick another one
      if (err.response?.status === 409) navigate(`/doctors/${doctorId}`);
    }
  };

  return (
    <div className="container-page max-w-2xl py-8">
      <Link to={`/doctors/${doctorId}`} className="mb-5 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Change slot
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Confirm your appointment</h1>
      <p className="mt-1 text-sm text-slate-500">Check the details and tell the doctor why you are booking.</p>

      <Card className="mt-6 p-6">
        <BookingSummary doctor={doctor} date={date} startTime={time} fee={doctor.consultationFee} />
      </Card>

      <Card className="mt-4 p-6">
        <Textarea
          label="Reason for consultation"
          placeholder="e.g. Fever and sore throat for 3 days"
          maxLength={500}
          hint={`${reason.length}/500 · shared only with your doctor`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="mt-4 flex gap-2 rounded-xl bg-primary-50 p-3 text-sm text-primary-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>We will hold this slot for 10 minutes while you complete the payment.</p>
        </div>
        <Button className="mt-5 w-full" size="lg" loading={create.isPending} onClick={onConfirm}>
          Continue to payment
        </Button>
      </Card>
    </div>
  );
}
