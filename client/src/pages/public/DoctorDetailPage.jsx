import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Briefcase, Clock, GraduationCap, Languages, ShieldCheck } from 'lucide-react';
import { useDoctor } from '../../api/doctors.js';
import { Avatar, Badge, Button, Card, EmptyState, PageSpinner } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Rating } from '../../features/doctors/DoctorCard.jsx';
import { DateStrip, SlotGrid } from '../../features/doctors/SlotPicker.jsx';
import { formatDate, formatINR, formatTime } from '../../lib/utils.js';

export default function DoctorDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: doctor, isLoading, isError } = useDoctor(id);

  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);

  if (isLoading) return <PageSpinner />;
  if (isError || !doctor) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Doctor not found" message="This profile may be unavailable." action={<Button to="/doctors">Browse doctors</Button>} />
      </div>
    );
  }

  const selectedDate = date || doctor.bookingWindow.first;

  const onBook = () => {
    const bookUrl = `/book/${doctor.id}?date=${selectedDate}&time=${time}`;
    if (!user) {
      toast('Log in to book your appointment', { icon: '🔒' });
      navigate(`/login?redirect=${encodeURIComponent(bookUrl)}`);
    } else if (user.role !== 'patient') {
      toast.error('Only patient accounts can book appointments');
    } else {
      navigate(bookUrl);
    }
  };

  return (
    <div className="container-page py-8">
      <Link to="/doctors" className="mb-5 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All doctors
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar name={doctor.name} src={doctor.avatarUrl} size="xl" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight">Dr. {doctor.name}</h1>
                  <Badge tone="teal"><ShieldCheck className="h-3 w-3" /> Verified</Badge>
                </div>
                <p className="mt-1 font-medium text-primary-700">{doctor.specialty}</p>
                <div className="mt-2"><Rating value={doctor.ratingAvg} count={doctor.ratingCount} /></div>
                <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-slate-400" /> {doctor.qualifications || 'Qualifications not listed'}</p>
                  <p className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-slate-400" /> {doctor.experienceYears} years experience</p>
                  <p className="flex items-center gap-2"><Languages className="h-4 w-4 text-slate-400" /> {doctor.languages.join(', ')}</p>
                  <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-slate-400" /> {doctor.slotMinutes}-minute consultations</p>
                </div>
              </div>
            </div>
            {doctor.bio && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-sm font-semibold">About</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{doctor.bio}</p>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold">Choose a date</h2>
            <p className="mb-4 text-sm text-slate-500">Times are in IST. Bookings open for the next 14 days.</p>
            <DateStrip
              firstDate={doctor.bookingWindow.first}
              value={selectedDate}
              onChange={(d) => {
                setDate(d);
                setTime(null);
              }}
            />
            <h3 className="mb-3 mt-6 text-sm font-semibold">Available slots · {formatDate(selectedDate)}</h3>
            <SlotGrid doctorId={doctor.id} date={selectedDate} value={time} onChange={setTime} />
          </Card>
        </div>

        <aside>
          <Card className="p-6 lg:sticky lg:top-24">
            <p className="text-sm text-slate-500">Consultation fee</p>
            <p className="text-3xl font-semibold tracking-tight">{formatINR(doctor.consultationFee)}</p>
            <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="font-medium">{formatDate(selectedDate)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Time</span><span className="font-medium">{time ? formatTime(time) : '—'}</span></div>
            </div>
            <Button className="mt-5 w-full" size="lg" disabled={!time} onClick={onBook}>
              {time ? 'Book this slot' : 'Select a time slot'}
            </Button>
            <p className="mt-3 text-center text-xs text-slate-500">Free cancellation up to 2 hours before the consultation.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
