# CuraLink: working notes

Online doctor consultation platform (MERN, JavaScript ES modules). Monorepo with npm workspaces: `client/` (React + Vite) and `server/` (Express + Mongoose). See README.md for the product overview.

## Run, seed, test

```bash
npm install          # once, at the root (installs both workspaces)
npm run dev          # API on :5000 (node --watch) + Vite on :5173 (proxies /api and /uploads)
npm test             # server tests: Jest + Supertest + in-memory MongoDB
npm run build        # client production build
npm run seed         # wipe + seed the DB in MONGODB_URI (in-memory dev DB auto-seeds on start)
```

- No `.env` is needed. Without `MONGODB_URI` the server starts mongodb-memory-server and seeds it.
- Demo logins: `admin@curalink.dev`, `doctor1..10@curalink.dev` (9 and 10 are pending), `patient1..4@curalink.dev`, all `Password@123`.
- Tests force the in-memory DB in `server/tests/setupEnv.js`, so they can never wipe a real database.

## Folder structure

```
server/src/
  config/       env.js (all config + defaults), db.js, constants.js (SPECIALTIES, statuses, fees, IST)
  models/       User, PatientProfile, DoctorProfile, Appointment (+ index.js barrel)
  controllers/  one file per area; thin, call services
  routes/       one router per area, mounted in app.js under /api
  middleware/   auth.js (auth, requireRole, requireApprovedDoctor), validate.js, errorHandler.js, upload.js
  services/     slots, payment, storage, email, doctor, jobs (hold-expiry interval)
  validators/   zod schemas per area + common.js
  utils/        AppError, time (IST helpers), tokens (JWT + cookie), helpers
  app.js        builds the Express app (imported by tests); server.js starts it
server/seed/seed.js   exports seedDatabase(); runnable directly
server/tests/         *.test.js + helpers.js (useTestDb, createUser, createDoctor, loginAs)

client/src/
  api/          client.js (axios, token, interceptors), queryClient.js, one hooks file per area
  components/   ui/ (shared primitives, import from 'components/ui/index.js'), Navbar, Footer, Logo
  context/      AuthContext (user, ready, login, register, logout, refreshUser)
  features/     components tied to a domain (auth, doctors, booking, patient, doctor, admin)
  layouts/      PublicLayout, DashboardLayout
  lib/          constants.js (mirrors server lists), utils.js (format, dates, slot preview), useDebounce
  pages/        public/, patient/, doctor/, admin/ (lazy-loaded in App.jsx)
  routes/       guards.jsx (ProtectedRoute, RoleRoute, ApprovedDoctorRoute, GuestRoute)
```

## Conventions

**General**
- JavaScript ES modules only. No TypeScript, no Redux, no extra services. Keep it explainable.
- Comments explain *why* when logic is non-obvious; don't narrate obvious code.
- Times are Asia/Kolkata. Dates are `"YYYY-MM-DD"` strings and times `"HH:mm"` strings; `startAt` is the absolute Date. Use `server/src/utils/time.js` and `client/src/lib/utils.js`, never `new Date('YYYY-MM-DD')` maths in local time.
- Money is whole rupees (INR). Razorpay amounts are paise (`* 100`) only at the payment boundary.
- Keep `SPECIALTIES` in `server/src/config/constants.js` and `client/src/lib/constants.js` in sync.

**Server**
- Express 5: async handlers can throw; errors reach `errorHandler`. Throw `AppError` (or helpers `badRequest`, `notFound`, `conflict`…) with an HTTP status.
- Response shape: `{ success: true, data, message? }`, paginated adds `total, page, pages` (use `paginated()`). Errors: `{ success: false, message, errors? }`.
- Validate every body/query/params with zod through `validate({ body, query, params })`. Parsed values replace `req.body` / `req.query` / `req.params`.
- Protect routes with `auth`, then `requireRole(...)`. Doctor practice routes also need `requireApprovedDoctor`.
- Never trust the client for ownership: always filter by `req.user._id`.
- The double-booking guarantee is the unique partial index on Appointment. Don't add a "check then insert" path around it; insert and map `E11000` to 409.
- External integrations go through `services/` behind env switches (`PAYMENT_MODE`, `STORAGE`, SMTP). Every integration needs a local fallback.
- After changing a backend feature, start the server and hit the endpoint (curl or a script) before moving on, and add or extend a test in `server/tests/`.

**Client**
- Server state goes through TanStack Query hooks in `src/api/*.js`. Invalidate the right keys in mutations (`['me', ...]` for the current user's data, `['admin', ...]`, `['doctors']`).
- The access token lives only in memory (`setAccessToken`); never persist it. Use the `api` instance so the refresh interceptor applies.
- Forms: react-hook-form + zod (`zodResolver`). Show errors under fields; show API errors with `toast.error(getErrorMessage(err))`.
- Every data view needs a loading skeleton, an empty state and an error state.
- Styling: Tailwind with the `primary` (teal) palette, `rounded-xl`/`rounded-2xl`, `shadow-soft`, slate neutrals. Reuse `components/ui` before writing new primitives. Grid tracks that hold wide content use `minmax(0,1fr)`.
- Route guards live in `routes/guards.jsx`. Only same-site paths are accepted as `?redirect=` targets.

## Git

- Conventional commits (`feat(scope): …`, `fix: …`, `test: …`, `docs: …`, `chore: …`), one per milestone.
- Never commit `.env` files or `server/uploads/*`.
- Push only if an `origin` remote exists.

## Where things are going

See ROADMAP.md (Day 2: consultation room with video and chat, prescriptions, notifications, deployment). Record new assumptions in DECISIONS.md.
