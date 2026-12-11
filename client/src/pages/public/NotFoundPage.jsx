import { Button } from '../../components/ui/index.js';

export default function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-primary-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you are looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-6 flex gap-3">
        <Button to="/">Go home</Button>
        <Button variant="secondary" to="/doctors">Find doctors</Button>
      </div>
    </div>
  );
}
