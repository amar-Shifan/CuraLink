import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Stethoscope, User } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { Button, Card, Input, Select } from '../../components/ui/index.js';
import { homeFor, useAuth } from '../../context/AuthContext.jsx';
import { AuthShell } from '../../features/auth/AuthShell.jsx';
import { registerSchema } from '../../features/auth/schemas.js';
import { SPECIALTY_NAMES } from '../../lib/constants.js';
import { cn } from '../../lib/utils.js';
import { safeRedirect } from '../../routes/guards.jsx';

const ROLES = [
  { value: 'patient', label: 'I need a doctor', icon: User },
  { value: 'doctor', label: "I'm a doctor", icon: Stethoscope },
];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: params.get('role') === 'doctor' ? 'doctor' : 'patient',
      name: '',
      email: '',
      password: '',
      specialty: '',
      licenseNumber: '',
    },
  });
  const role = watch('role');

  const onSubmit = async (values) => {
    const payload = { role: values.role, name: values.name, email: values.email, password: values.password };
    if (values.role === 'doctor') Object.assign(payload, { specialty: values.specialty, licenseNumber: values.licenseNumber });
    try {
      const user = await registerUser(payload);
      toast.success(user.role === 'doctor' ? 'Application submitted! Add your documents next.' : 'Account created!');
      if (user.role === 'doctor') navigate('/doctor/profile', { replace: true });
      else navigate(redirect || homeFor(user), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="It takes less than a minute.">
      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            {ROLES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setValue('role', value)}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition',
                  role === value ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                )}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>

          <Input label="Full name" autoComplete="name" placeholder={role === 'doctor' ? 'Ananya Sharma' : 'Your name'} error={errors.name?.message} {...register('name')} />
          <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
          <Input label="Password" type="password" autoComplete="new-password" hint="8+ characters with a letter and a number" error={errors.password?.message} {...register('password')} />

          {role === 'doctor' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Specialty" error={errors.specialty?.message} {...register('specialty')}>
                <option value="">Choose…</option>
                {SPECIALTY_NAMES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Input label="License number" placeholder="MCI-123456" error={errors.licenseNumber?.message} {...register('licenseNumber')} />
            </div>
          )}

          {role === 'doctor' && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Doctor accounts are reviewed by an admin before you appear in search.
            </p>
          )}

          <Button type="submit" className="w-full" loading={isSubmitting}>
            {role === 'doctor' ? 'Apply as a doctor' : 'Create account'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-medium text-primary-700 hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
