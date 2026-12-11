import { Link } from 'react-router-dom';
import { Briefcase, Languages, Star } from 'lucide-react';
import { Avatar, Badge, Button, Card, Skeleton } from '../../components/ui/index.js';
import { formatINR } from '../../lib/utils.js';

export function Rating({ value, count }) {
  if (!count) return <span className="text-xs text-slate-400">New on CuraLink</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      <span className="font-semibold text-slate-800">{value.toFixed(1)}</span>
      <span className="text-slate-400">({count})</span>
    </span>
  );
}

export function DoctorCard({ doctor }) {
  return (
    <Card className="flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-4">
        <Avatar name={doctor.name} src={doctor.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <Link to={`/doctors/${doctor.id}`} className="block truncate font-semibold text-slate-900 hover:text-primary-700">
            Dr. {doctor.name}
          </Link>
          <Badge tone="teal" className="mt-1">{doctor.specialty}</Badge>
          <p className="mt-1.5 truncate text-xs text-slate-500">{doctor.qualifications}</p>
        </div>
      </div>
      <div className="mb-5 mt-4 space-y-1.5 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-slate-400" /> {doctor.experienceYears} years experience
        </p>
        <p className="flex items-center gap-2 truncate">
          <Languages className="h-4 w-4 shrink-0 text-slate-400" /> {doctor.languages.join(', ')}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">{formatINR(doctor.consultationFee)}</p>
          <Rating value={doctor.ratingAvg} count={doctor.ratingCount} />
        </div>
        <Button size="sm" to={`/doctors/${doctor.id}`}>Book now</Button>
      </div>
    </Card>
  );
}

export function DoctorCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="mt-5 h-4 w-2/3" />
      <Skeleton className="mt-2 h-4 w-1/2" />
      <Skeleton className="mt-6 h-9 w-full" />
    </Card>
  );
}
