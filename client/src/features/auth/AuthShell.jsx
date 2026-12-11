import { BadgeCheck, CalendarCheck, ShieldCheck } from 'lucide-react';

/** Two-column frame for login and register: form on the left, pitch on the right. */
export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
      <div className="hidden rounded-3xl bg-gradient-to-br from-primary-600 to-emerald-600 p-10 text-white shadow-soft lg:block">
        <h2 className="text-2xl font-semibold text-white">Care that fits your day.</h2>
        <p className="mt-2 text-primary-50/90">Book a verified doctor in minutes and consult from home.</p>
        <ul className="mt-8 space-y-5">
          {[
            { icon: BadgeCheck, title: 'Verified doctors', text: 'Every doctor is reviewed by our team before going live.' },
            { icon: CalendarCheck, title: 'Real-time slots', text: 'See open slots for the next 14 days and book instantly.' },
            { icon: ShieldCheck, title: 'Private by default', text: 'Your health profile is only shared with your doctor.' },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <div className="rounded-xl bg-white/15 p-2.5">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-primary-50/80">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
