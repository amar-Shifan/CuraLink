# CuraLink

**Online doctor consultations, end to end.** Patients find verified doctors, pick a live slot and pay. Doctors apply, get approved, and manage their hours. Admins vet doctors and watch the platform.

A full-stack MERN portfolio project. It runs locally with **zero external accounts**: no database, payment gateway, storage bucket or SMTP server needed.

> ⚠️ Demo project, not for real medical use.

---

## Features by role

**Patient**
- Search doctors by specialty, name, fee range and language; sort by rating, experience or fee; paginated results
- Doctor profile with a 14-day date strip and a live slot grid (IST)
- Booking flow: confirm, add a reason, pay (mock gateway or Razorpay test mode), get a confirmation
- 10-minute slot hold during checkout with a countdown
- Dashboard: next appointment, counts, upcoming/past tabs, cancel (more than 2h before start)
- Health profile: DOB, gender, phone, blood group, allergies, conditions

**Doctor**
- Apply with specialty and license number, then upload documents (PDF/JPG/PNG, 5 MB)
- "Under review" or "Rejected (reason)" screen until an admin approves
- Weekly availability editor: day toggles, multiple time ranges per day, slot length (15/20/30 min) and a live slot preview
- Appointments for today, upcoming and past, with patient name, reason and time; mark consultations as done
- Overview: today's count, upcoming count, completed count, earnings after the platform fee

**Admin** (seeded account only)
- Stats: patients, doctors by status, appointments by status, revenue, platform earnings, bookings-per-day chart
- Doctor applications: tabs by status, documents modal, approve, reject with a reason (the doctor gets an email)
- Users: search, role filter, block/unblock (blocking signs the user out everywhere)
- Appointments table with a status filter

## Tech stack

| Layer | Tech |
| --- | --- |
| Client | React 18, Vite, React Router, TanStack Query, axios, Tailwind CSS, react-hook-form + zod, react-hot-toast, lucide-react, date-fns, recharts |
| Server | Node 20+, Express 5, Mongoose 8, zod, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit, multer, morgan, dotenv, nodemailer, Cloudinary SDK |
| Tests | Jest, Supertest, mongodb-memory-server |
| Tooling | npm workspaces + concurrently (one `npm run dev` for both apps) |

## Architecture

```
┌──────────────── client (Vite, :5173) ─────────────────┐        ┌───────────── server (Express, :5000) ─────────────┐
│ pages/  → features/ → components/ui                   │        │ routes → middleware (auth, role, validate)         │
│ api/ (axios + TanStack Query hooks)                   │ /api → │       → controllers → services → models (Mongoose) │
│ context/AuthContext (user + session bootstrap)        │ proxy  │ services: slots, payment, storage, email, jobs     │
│ access token in memory · refresh token = httpOnly     │        │ central errorHandler → { success:false, message }  │
└───────────────────────────────────────────────────────┘        └────────────────────────┬──────────────────────────┘
                                                                                          │
                                                       MongoDB (MONGODB_URI) or mongodb-memory-server in dev
```

- **Monorepo:** `client/` and `server/` are npm workspaces. The root `npm run dev` starts both.
- **Server layering:** routes only wire middleware and controllers. Controllers stay thin. Anything reusable or external (payments, storage, email, slot maths) lives in `services/`. Every request body and query is validated with zod in `middleware/validate.js`.
- **External services behind switches:** `PAYMENT_MODE=mock|razorpay`, `STORAGE=local|cloudinary`, email falls back to the console without SMTP, and the database falls back to an in-memory MongoDB in development.
- **Client data:** TanStack Query owns server state (caching, refetching, loading and error states). The only global client state is the logged-in user in `AuthContext`. Search filters live in the URL, so results are shareable.
- **Time zone:** all scheduling is in Asia/Kolkata. IST has a fixed +05:30 offset and no daylight saving, so `utils/time.js` uses plain offset arithmetic.

## How double booking is prevented

1. Booking creates an appointment with status `pending_payment`. The insert itself claims the slot; nothing is checked beforehand and then written (no read-then-write race).
2. MongoDB enforces a **unique partial index** on `{ doctor, date, startTime }` that only includes documents whose status is `pending_payment` or `confirmed`:
   ```js
   appointmentSchema.index(
     { doctor: 1, date: 1, startTime: 1 },
     { unique: true, partialFilterExpression: { status: { $in: ['pending_payment', 'confirmed'] } } }
   );
   ```
3. If two requests race for the same slot, the database accepts one insert and rejects the other with `E11000`. The controller turns that into **HTTP 409 "Slot just got booked, pick another"**.
4. Cancelled and expired appointments drop out of the index, so their slot can be booked again.
5. An unpaid hold lasts **10 minutes** (`expiresAt`). Stale holds are expired by a 1-minute interval job and also lazily, right before slots are computed or a booking is made.
6. Payment confirmation is a conditional update (`status: 'pending_payment'` → `confirmed`), so it can't race the expiry job.

`server/tests/booking.test.js` fires two simultaneous `POST /api/appointments` for one slot and asserts exactly one 201 and one 409.

## How auth works

- **Access token:** JWT, 15 minutes, returned in the JSON body and kept **only in memory** on the client (never in localStorage).
- **Refresh token:** JWT, 7 days, in an **httpOnly, SameSite cookie** scoped to `/api/auth`. Every `/auth/refresh` issues a new access token and **rotates** the cookie.
- **Revocation:** both tokens carry the user's `tokenVersion`. Logout and blocking increment it, which instantly invalidates every token the user holds (on any device).
- **Every request** re-loads the user, so blocked users and stale tokens are rejected immediately.
- **Client interceptor:** on a 401, axios calls `/auth/refresh` once and retries the request. Concurrent 401s share one refresh promise. If the refresh fails, the user is logged out.
- **Page reload:** `AuthContext` calls `/auth/refresh` on startup to restore the session from the cookie.
- **Roles:** `auth` + `requireRole(...)` middleware on the server; `ProtectedRoute` / `RoleRoute` on the client. Doctors who aren't approved can log in but only see their application status and profile pages (enforced on the server as well).
- **Hardening:** helmet, CORS restricted to `CLIENT_URL` with credentials, rate limiting on `/api/auth/*`, bcrypt password hashes, zod validation everywhere, regex-escaped search, and random file names for uploads.

## Getting started

**Requirements:** Node 20+ and npm 9+.

```bash
npm install
npm run dev
```

- Client: http://localhost:5173 (Vite picks the next free port if 5173 is taken)
- API: http://localhost:5000/api

No `.env` is needed. The first run downloads a MongoDB binary (~600 MB, cached afterwards) for the in-memory database, which is seeded with demo data on every start.

### Demo logins

All passwords are `Password@123`. The login page has one-click buttons for these.

| Role | Email |
| --- | --- |
| Admin | `admin@curalink.dev` |
| Doctors (approved) | `doctor1@curalink.dev` … `doctor8@curalink.dev` |
| Doctors (pending) | `doctor9@curalink.dev`, `doctor10@curalink.dev` |
| Patients | `patient1@curalink.dev` … `patient4@curalink.dev` |

### Scripts (from the repository root)

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API (with `node --watch`) and the Vite dev server |
| `npm run build` | Builds the client to `client/dist` |
| `npm test` | Runs the server test suite (in-memory MongoDB) |
| `npm run seed` | Wipes and seeds the database in `MONGODB_URI` |
| `npm start` | Starts the API without watch mode |

## Environment variables

All optional in development. See [`server/.env.example`](server/.env.example) and [`client/.env.example`](client/.env.example).

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | *(empty → in-memory)* | MongoDB connection string. Required in production |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | dev placeholders | Token signing secrets. Required in production |
| `CLIENT_URL` | `http://localhost:5173` | CORS origin |
| `PAYMENT_MODE` | `mock` | `razorpay` uses `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (test mode) |
| `STORAGE` | `local` | `cloudinary` uses `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | *(empty → console)* | Outgoing email |
| `AUTO_SEED` | `true` | Seed the in-memory DB on startup |
| `VITE_API_URL` (client) | `/api` | API base URL when the client is deployed separately |

## Project structure

```
client/src/
  api/          axios instance, interceptors, TanStack Query hooks per domain
  components/   Navbar, Footer, Logo, ui/ (Button, Field, Modal, Badge, Card, Tabs, Table, …)
  context/      AuthContext
  features/     domain components: auth, doctors, booking, patient, doctor, admin
  layouts/      PublicLayout, DashboardLayout (role-based sidebar, mobile drawer)
  lib/          constants, formatting and slot helpers, useDebounce
  pages/        public/, patient/, doctor/, admin/
  routes/       ProtectedRoute, RoleRoute, ApprovedDoctorRoute, GuestRoute
server/
  src/config/      env, db, constants (SPECIALTIES, statuses, fees)
  src/models/      User, PatientProfile, DoctorProfile, Appointment
  src/controllers/ auth, patient, doctor, appointment, admin
  src/routes/      one router per area, mounted under /api
  src/middleware/  auth + requireRole, validate (zod), errorHandler, upload (multer)
  src/services/    slots, payment, storage, email, doctor, jobs
  src/validators/  zod schemas
  src/utils/       AppError, time (IST), tokens, helpers
  seed/seed.js     demo data
  tests/           Jest + Supertest suites
```

## API overview

All routes are prefixed with `/api`. Responses are `{ success: true, data, ... }` or `{ success: false, message, errors? }`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` |
| Patient | `GET/PUT /patients/me/profile` |
| Doctor (self) | `GET/PUT /doctors/me/profile` · `POST /doctors/me/documents` · `PUT /doctors/me/availability` · `GET /doctors/me/appointments` · `PATCH /doctors/me/appointments/:id/complete` · `GET /doctors/me/stats` |
| Public | `GET /doctors` · `GET /doctors/:id` · `GET /doctors/:id/slots?date=` |
| Booking | `POST /appointments` · `GET /appointments/me` · `GET /appointments/:id` · `POST /appointments/:id/verify-payment` · `POST /appointments/:id/cancel` |
| Admin | `GET /admin/stats` · `GET /admin/doctors` · `PATCH /admin/doctors/:id/approve` · `PATCH /admin/doctors/:id/reject` · `GET /admin/users` · `PATCH /admin/users/:id/block` · `PATCH /admin/users/:id/unblock` · `GET /admin/appointments` |

## Screenshots

_Placeholders, to be added._

| Landing | Doctor profile and slots | Checkout |
| --- | --- | --- |
| `docs/screenshots/landing.png` | `docs/screenshots/doctor.png` | `docs/screenshots/checkout.png` |

| Availability editor | Admin overview | Mobile dashboard |
| --- | --- | --- |
| `docs/screenshots/availability.png` | `docs/screenshots/admin.png` | `docs/screenshots/mobile.png` |

## Roadmap

Next up: a consultation room with video and Socket.io chat, a prescription builder with PDF export, notifications and deployment. Later: reviews and ratings, refunds, medical report uploads, Docker and CI. See [ROADMAP.md](ROADMAP.md).

## More docs

- [CLAUDE.md](CLAUDE.md): conventions for working on this codebase
- [DECISIONS.md](DECISIONS.md): choices and assumptions made while building it
