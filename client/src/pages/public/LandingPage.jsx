import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CalendarCheck, Search, ShieldCheck, Video } from 'lucide-react';
import { useDoctors } from '../../api/doctors.js';
import { Button, Card, ErrorState } from '../../components/ui/index.js';
import { DoctorCard, DoctorCardSkeleton } from '../../features/doctors/DoctorCard.jsx';
import { SPECIALTIES } from '../../lib/constants.js';

const STEPS = [
  { icon: Search, title: 'Find the right doctor', text: 'Filter by specialty, language and fee. Every profile is verified.' },
  { icon: CalendarCheck, title: 'Pick a slot and pay', text: 'See live availability for the next 14 days and confirm in a minute.' },
  { icon: Video, title: 'Consult online', text: 'Join your consultation from home at the booked time.' },
];

function Hero() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [specialty, setSpecialty] = useState('');

  const onSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (specialty) params.set('specialty', specialty);
    navigate(`/doctors?${params}`);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-primary-200/40 blur-3xl" />
      <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-primary-700 shadow-sm ring-1 ring-primary-100">
            <BadgeCheck className="h-3.5 w-3.5" /> Verified doctors · 12 specialties
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            See a doctor <span className="text-primary-600">today</span>, without the waiting room.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-600">
            CuraLink connects you with experienced doctors for online consultations. Book a slot that suits you and talk to them from home.
          </p>

          <form onSubmit={onSearch} className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-soft ring-1 ring-slate-200 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Doctor name or condition"
                className="h-11 w-full rounded-xl border-0 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="h-11 rounded-xl border-0 bg-slate-50 px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="">All specialties</option>
              {SPECIALTIES.map((s) => (
                <option key={s.name}>{s.name}</option>
              ))}
            </select>
            <Button type="submit" size="lg" className="h-11">Search</Button>
          </form>

          <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-600">
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary-600" /> Secure payments</span>
            <span className="flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-primary-600" /> Free cancellation up to 2h before</span>
          </div>
        </div>

        <div className="relative hidden lg:block">
          <Card className="relative mx-auto max-w-md p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-emerald-500 text-white">
                <Video className="h-7 w-7" />
              </div>
              <div>
                <p className="font-semibold">Your next consultation</p>
                <p className="text-sm text-slate-500">Dr. Ananya Sharma · General Physician</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-4 gap-2">
              {['09:00', '09:20', '09:40', '10:00', '10:20', '10:40', '11:00', '11:20'].map((t, i) => (
                <div key={t} className={`rounded-lg py-2 text-center text-xs font-medium ${i === 2 ? 'bg-primary-600 text-white' : 'bg-slate-50 text-slate-600'}`}>
                  {t}
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between rounded-xl bg-primary-50 px-4 py-3">
              <span className="text-sm text-primary-800">Consultation fee</span>
              <span className="font-semibold text-primary-800">₹400</span>
            </div>
          </Card>
          <Card className="absolute -bottom-6 -left-2 flex items-center gap-3 px-4 py-3">
            <BadgeCheck className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-medium">Appointment confirmed</span>
          </Card>
        </div>
      </div>
    </section>
  );
}

function TopDoctors() {
  const { data, isLoading, isError, refetch } = useDoctors({ sort: 'rating', limit: 4 });
  return (
    <section className="container-page py-16">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Top rated doctors</h2>
          <p className="mt-1 text-slate-500">Loved by patients across India.</p>
        </div>
        <Link to="/doctors" className="hidden items-center gap-1 text-sm font-medium text-primary-700 hover:underline sm:flex">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading && Array.from({ length: 4 }, (_, i) => <DoctorCardSkeleton key={i} />)}
        {data?.data.map((d) => <DoctorCard key={d.id} doctor={d} />)}
      </div>
      {isError && <ErrorState message="Could not load doctors." onRetry={refetch} />}
    </section>
  );
}

export default function LandingPage() {
  return (
    <>
      <Hero />

      <section id="how-it-works" className="container-page scroll-mt-20 py-16">
        <h2 className="text-center text-2xl font-semibold tracking-tight">How it works</h2>
        <p className="mt-1 text-center text-slate-500">Three steps from search to consultation.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Card key={title} className="p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-primary-50 p-2.5 text-primary-600"><Icon className="h-5 w-5" /></div>
                <span className="text-sm font-semibold text-primary-600">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="specialties" className="scroll-mt-20 bg-white py-16">
        <div className="container-page">
          <h2 className="text-2xl font-semibold tracking-tight">Browse by specialty</h2>
          <p className="mt-1 text-slate-500">From everyday illnesses to specialist care.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {SPECIALTIES.map(({ name, icon: Icon, blurb }) => (
              <Link
                key={name}
                to={`/doctors?specialty=${encodeURIComponent(name)}`}
                className="group rounded-2xl border border-slate-200 p-4 transition hover:border-primary-300 hover:bg-primary-50/40"
              >
                <Icon className="h-6 w-6 text-primary-600 transition group-hover:scale-110" />
                <p className="mt-3 text-sm font-semibold text-slate-800">{name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{blurb}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <TopDoctors />

      <section className="container-page pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-white sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold text-white">Are you a doctor?</h2>
            <p className="mt-2 max-w-lg text-slate-300">
              Join CuraLink, set your own hours and fees, and consult patients online. Applications are reviewed within 48 hours.
            </p>
          </div>
          <div className="flex gap-3">
            <Button size="lg" to="/register?role=doctor">Apply now</Button>
            <Button size="lg" variant="secondary" to="/doctors">Find a doctor</Button>
          </div>
        </div>
      </section>
    </>
  );
}
