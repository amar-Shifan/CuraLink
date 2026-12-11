import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageSpinner } from '../components/ui/index.js';
import { homeFor, useAuth } from '../context/AuthContext.jsx';
import ApplicationStatusPage from '../pages/doctor/ApplicationStatusPage.jsx';

/** Only same-site paths are allowed as redirect targets (no "//evil.com" or "https://..."). */
export const safeRedirect = (path) => (path && path.startsWith('/') && !path.startsWith('//') ? path : null);

/** Requires a logged-in user; otherwise sends them to /login and back afterwards. */
export function ProtectedRoute() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageSpinner />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <Outlet />;
}

/** Only lets the given roles through; others go to their own dashboard. */
export function RoleRoute({ roles }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}

/** Doctor pages that need admin approval show the application status screen instead. */
export function ApprovedDoctorRoute() {
  const { user } = useAuth();
  if (user?.doctorStatus !== 'approved') return <ApplicationStatusPage />;
  return <Outlet />;
}

/** Login/register: logged-in users are sent on to where they were going. */
export function GuestRoute() {
  const { user, ready } = useAuth();
  const params = new URLSearchParams(useLocation().search);
  if (!ready) return <PageSpinner />;
  if (user) return <Navigate to={safeRedirect(params.get('redirect')) || homeFor(user)} replace />;
  return <Outlet />;
}
