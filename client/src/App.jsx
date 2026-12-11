import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PageSpinner } from './components/ui/index.js';
import { useAuth } from './context/AuthContext.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import { ApprovedDoctorRoute, GuestRoute, ProtectedRoute, RoleRoute } from './routes/guards.jsx';

// Pages are code-split so each visitor only downloads what they open
const LandingPage = lazy(() => import('./pages/public/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/public/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage.jsx'));
const FindDoctorsPage = lazy(() => import('./pages/public/FindDoctorsPage.jsx'));
const DoctorDetailPage = lazy(() => import('./pages/public/DoctorDetailPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage.jsx'));

const BookAppointmentPage = lazy(() => import('./pages/patient/BookAppointmentPage.jsx'));
const CheckoutPage = lazy(() => import('./pages/patient/CheckoutPage.jsx'));
const BookingSuccessPage = lazy(() => import('./pages/patient/BookingSuccessPage.jsx'));
const PatientOverviewPage = lazy(() => import('./pages/patient/PatientOverviewPage.jsx'));
const PatientAppointmentsPage = lazy(() => import('./pages/patient/PatientAppointmentsPage.jsx'));
const HealthProfilePage = lazy(() => import('./pages/patient/HealthProfilePage.jsx'));

const DoctorOverviewPage = lazy(() => import('./pages/doctor/DoctorOverviewPage.jsx'));
const DoctorAppointmentsPage = lazy(() => import('./pages/doctor/DoctorAppointmentsPage.jsx'));
const AvailabilityPage = lazy(() => import('./pages/doctor/AvailabilityPage.jsx'));
const DoctorProfilePage = lazy(() => import('./pages/doctor/DoctorProfilePage.jsx'));

const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage.jsx'));
const AdminDoctorsPage = lazy(() => import('./pages/admin/AdminDoctorsPage.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const AdminAppointmentsPage = lazy(() => import('./pages/admin/AdminAppointmentsPage.jsx'));

export default function App() {
  const { ready } = useAuth();
  // Wait until we know if there's a session, so protected pages don't flash the login screen
  if (!ready) return <PageSpinner />;

  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="doctors" element={<FindDoctorsPage />} />
          <Route path="doctors/:id" element={<DoctorDetailPage />} />
          <Route element={<GuestRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
          {/* Booking flow: patients only, in the focused public layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<RoleRoute roles={['patient']} />}>
              <Route path="book/:doctorId" element={<BookAppointmentPage />} />
              <Route path="checkout/:appointmentId" element={<CheckoutPage />} />
              <Route path="booking/success/:appointmentId" element={<BookingSuccessPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<RoleRoute roles={['patient']} />}>
              <Route path="patient" element={<PatientOverviewPage />} />
              <Route path="patient/appointments" element={<PatientAppointmentsPage />} />
              <Route path="patient/profile" element={<HealthProfilePage />} />
            </Route>

            <Route element={<RoleRoute roles={['doctor']} />}>
              <Route path="doctor/profile" element={<DoctorProfilePage />} />
              <Route element={<ApprovedDoctorRoute />}>
                <Route path="doctor" element={<DoctorOverviewPage />} />
                <Route path="doctor/appointments" element={<DoctorAppointmentsPage />} />
                <Route path="doctor/availability" element={<AvailabilityPage />} />
              </Route>
            </Route>

            <Route element={<RoleRoute roles={['admin']} />}>
              <Route path="admin" element={<AdminOverviewPage />} />
              <Route path="admin/doctors" element={<AdminDoctorsPage />} />
              <Route path="admin/users" element={<AdminUsersPage />} />
              <Route path="admin/appointments" element={<AdminAppointmentsPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
