import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Mail } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { Button, Card, Input } from '../../components/ui/index.js';
import { homeFor, useAuth } from '../../context/AuthContext.jsx';
import { AuthShell } from '../../features/auth/AuthShell.jsx';
import { loginSchema } from '../../features/auth/schemas.js';
import { safeRedirect } from '../../routes/guards.jsx';

const DEMO = [
  { label: 'Patient', email: 'patient1@curalink.dev' },
  { label: 'Doctor', email: 'doctor1@curalink.dev' },
  { label: 'Admin', email: 'admin@curalink.dev' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(redirect || homeFor(user), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login failed'));
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'Password@123');
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your consultations.">
      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
          <Input label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Log in
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          New to CuraLink?{' '}
          <Link to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-medium text-primary-700 hover:underline">
            Create an account
          </Link>
        </p>
      </Card>

      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => fillDemo(d.email)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-700"
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Password for all: Password@123</p>
      </div>
    </AuthShell>
  );
}
