import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ExternalLink, FileText, Upload } from 'lucide-react';
import { fileUrl, getErrorMessage } from '../../api/client.js';
import { useMyDoctorProfile, useUpdateDoctorProfile, useUploadDocument } from '../../api/doctors.js';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  TagInput,
  Textarea,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { LANGUAGES, SPECIALTY_NAMES } from '../../lib/constants.js';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is too short'),
  specialty: z.enum(SPECIALTY_NAMES, { message: 'Choose a specialty' }),
  qualifications: z.string().trim().max(200),
  experienceYears: z.coerce.number({ invalid_type_error: 'Enter a number' }).int().min(0).max(70),
  consultationFee: z.coerce.number({ invalid_type_error: 'Enter a number' }).int().min(100, 'Minimum ₹100').max(10000, 'Maximum ₹10,000'),
  languages: z.array(z.string()).min(1, 'Add at least one language'),
  licenseNumber: z.string().trim().min(3, 'Enter your license number'),
  bio: z.string().trim().max(1000),
});

const MAX_BYTES = 5 * 1024 * 1024;

function DocumentsCard({ documents }) {
  const upload = useUploadDocument();
  const inputRef = useRef(null);
  const [docName, setDocName] = useState('');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) return toast.error('Only PDF, JPG or PNG files');
    if (file.size > MAX_BYTES) return toast.error('File is larger than 5 MB');
    try {
      await upload.mutateAsync({ file, name: docName.trim() || file.name });
      setDocName('');
      toast.success('Document uploaded');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed'));
    }
  };

  return (
    <Card className="p-6">
      <h2 className="font-semibold">Verification documents</h2>
      <p className="mt-1 text-sm text-slate-500">Medical license, degree certificates or ID. PDF, JPG or PNG up to 5 MB.</p>

      <div className="mt-4 space-y-2">
        {documents.length ? (
          documents.map((d, i) => (
            <a
              key={`${d.url}-${i}`}
              href={fileUrl(d.url)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm hover:border-primary-300 hover:bg-primary-50/40"
            >
              <span className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-primary-600" />
                <span className="truncate">{d.name}</span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            </a>
          ))
        ) : (
          <EmptyState icon={FileText} title="No documents yet" message="Upload your medical license so we can verify you." className="py-8" />
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input placeholder="Document name (optional)" value={docName} onChange={(e) => setDocName(e.target.value)} className="flex-1" aria-label="Document name" />
        <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={onFile} />
        <Button variant="soft" loading={upload.isPending} onClick={() => inputRef.current?.click()}>
          <Upload className="h-4 w-4" /> Upload file
        </Button>
      </div>
    </Card>
  );
}

export default function DoctorProfilePage() {
  const { data, isLoading, isError, refetch } = useMyDoctorProfile();
  const save = useUpdateDoctorProfile();
  const { refreshUser } = useAuth();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (data) reset(data);
  }, [data, reset]);

  const onSubmit = async (values) => {
    try {
      const res = await save.mutateAsync(values);
      reset(res.data);
      await refreshUser(); // name or application status may have changed
      toast.success(data.status === 'rejected' ? 'Profile updated and resubmitted for review' : 'Profile saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isError) return <ErrorState onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-[600px]" />;

  return (
    <>
      <PageHeader
        title="Profile & documents"
        description="This is what patients see on your public profile."
        actions={<StatusBadge status={data.status} />}
      />

      {data.status === 'rejected' && data.rejectionReason && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span className="font-semibold">Application rejected:</span> {data.rejectionReason}. Saving your profile resubmits it for review.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" error={errors.name?.message} {...register('name')} />
              <Select label="Specialty" error={errors.specialty?.message} {...register('specialty')}>
                {SPECIALTY_NAMES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
              <Input label="Qualifications" placeholder="MBBS, MD (Medicine)" className="sm:col-span-2" error={errors.qualifications?.message} {...register('qualifications')} />
              <Input label="Years of experience" type="number" min="0" error={errors.experienceYears?.message} {...register('experienceYears')} />
              <Input label="Consultation fee (₹)" type="number" min="100" step="50" error={errors.consultationFee?.message} {...register('consultationFee')} />
              <Input label="Medical license number" error={errors.licenseNumber?.message} {...register('licenseNumber')} />
              <div className="sm:col-span-2">
                <Controller
                  name="languages"
                  control={control}
                  render={({ field }) => (
                    <TagInput label="Languages you consult in" value={field.value} onChange={field.onChange} suggestions={LANGUAGES} error={errors.languages?.message} />
                  )}
                />
              </div>
              <Textarea label="About you" rows={5} className="sm:col-span-2" placeholder="Your approach, areas of interest, hospitals you've worked at…" error={errors.bio?.message} {...register('bio')} />
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="submit" loading={save.isPending} disabled={!isDirty}>Save profile</Button>
            </div>
          </Card>
        </form>

        <DocumentsCard documents={data.documents} />
      </div>
    </>
  );
}
