import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client.js';
import { usePatientProfile, useUpdatePatientProfile } from '../../api/patients.js';
import { Button, Card, ErrorState, Input, PageHeader, Select, Skeleton, TagInput } from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { BLOOD_GROUPS } from '../../lib/constants.js';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is too short'),
  dob: z.string().optional(),
  gender: z.enum(['', 'male', 'female', 'other']),
  phone: z.string().trim().regex(/^[+\d\s-]{0,20}$/, 'Enter a valid phone number'),
  bloodGroup: z.string(),
  allergies: z.array(z.string()),
  conditions: z.array(z.string()),
});

export default function HealthProfilePage() {
  const { data, isLoading, isError, refetch } = usePatientProfile();
  const save = useUpdatePatientProfile();
  const { refreshUser } = useAuth();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema) });

  // Fill the form once the profile loads
  useEffect(() => {
    if (data) reset(data);
  }, [data, reset]);

  const onSubmit = async ({ name, dob, gender, phone, bloodGroup, allergies, conditions }) => {
    try {
      const res = await save.mutateAsync({ name, dob: dob || '', gender, phone, bloodGroup, allergies, conditions });
      reset(res.data);
      refreshUser(); // keeps the name in the sidebar in sync
      toast.success('Health profile saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Health profile" description="Shared with doctors you book, so they can prepare for your consultation." />
      {isError && <ErrorState onRetry={refetch} />}
      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        data && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Card className="p-6">
              <h2 className="mb-4 font-semibold">Personal details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" error={errors.name?.message} {...register('name')} />
                <Input label="Email" value={data.email} disabled readOnly />
                <Input label="Date of birth" type="date" max={new Date().toISOString().slice(0, 10)} {...register('dob')} />
                <Select label="Gender" {...register('gender')}>
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </Select>
                <Input label="Phone" placeholder="+91 98765 43210" error={errors.phone?.message} {...register('phone')} />
                <Select label="Blood group" {...register('bloodGroup')}>
                  <option value="">Unknown</option>
                  {BLOOD_GROUPS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Select>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="mb-4 font-semibold">Medical information</h2>
              <div className="grid gap-5">
                <Controller
                  name="allergies"
                  control={control}
                  render={({ field }) => (
                    <TagInput label="Allergies" placeholder="Type and press Enter" value={field.value} onChange={field.onChange} suggestions={['Penicillin', 'Peanuts', 'Dust', 'Pollen', 'Lactose']} />
                  )}
                />
                <Controller
                  name="conditions"
                  control={control}
                  render={({ field }) => (
                    <TagInput label="Ongoing conditions" placeholder="Type and press Enter" value={field.value} onChange={field.onChange} suggestions={['Asthma', 'Diabetes', 'Hypertension', 'Thyroid', 'Migraine']} />
                  )}
                />
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" loading={save.isPending} disabled={!isDirty}>Save changes</Button>
            </div>
          </form>
        )
      )}
    </>
  );
}
