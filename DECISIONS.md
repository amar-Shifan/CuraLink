# Decisions and assumptions

Choices made while building Day 1 where the brief left room for interpretation.

## Architecture and tooling

- **npm workspaces** for the monorepo, so a single `npm install` at the root installs both apps; `concurrently` runs both dev servers.
- **Express 5** instead of 4: async errors reach the error handler without wrapping every controller. Because `req.query` is a getter in Express 5, `validate()` overrides it with `Object.defineProperty`.
- **Tailwind CSS 3** (stable config-file setup) with `primary` aliased to Tailwind's teal palette.
- **Vite dev proxy** for `/api` and `/uploads`, so the browser talks to one origin in development and the refresh cookie needs no cross-site settings. `VITE_API_URL` covers separate deployments.
- **Pages are lazy-loaded** (`React.lazy`) so recharts only ships with the admin overview.
- **Extra packages** beyond the brief: `nodemailer` (SMTP), `cloudinary` (uploads), `clsx` (class names), `@hookform/resolvers` (zod with react-hook-form), `cross-env` (test script on Windows).
- **Razorpay** is called through its REST API with `fetch` instead of the SDK: one endpoint (create order) plus an HMAC check is easier to read and explain.
- **mongodb-memory-server** is a regular server dependency (not a dev one) because the dev server uses it when no `MONGODB_URI` is set. The first run downloads a ~600 MB MongoDB binary.

## Auth

- **Logout revokes all sessions.** Refresh tokens are stateless JWTs; revocation works by incrementing `tokenVersion`, so logging out on one device logs out every device. Per-session tokens with reuse detection are on the roadmap.
- **Rotation** means a new refresh cookie (new `jti`) on every refresh. Older refresh tokens remain valid until they expire or `tokenVersion` changes; that is the trade-off of not storing sessions.
- The **auth middleware loads the user on every request** so blocks and logouts apply immediately rather than after the 15-minute access token expires.
- The refresh cookie is scoped to `path=/api/auth`, `SameSite=lax` in development and `none` + `Secure` in production (configurable).
- Auth rate limit: 100 requests per 15 minutes per IP on `/api/auth/*`, disabled in tests.
- Passwords need 8+ characters with a letter and a number. The seeded password `Password@123` meets it.
- **Doctor registration** asks for specialty and license number up front (both are required on the profile); other fields get defaults (fee ₹500, English) and can be edited later.
- Admin accounts can only come from the seed; `register` rejects `role: admin`.

## Doctors and availability

- **`:id` for doctors is the doctor's User id** everywhere (public pages, slots, admin actions, appointments), so one id identifies a doctor across the system.
- A day can have **several time ranges** (e.g. morning and evening), since the seed and real clinics need split shifts. A trailing partial slot is dropped (09:00–09:50 with 20-minute slots gives 09:00 and 09:20).
- **Pending/rejected doctors** can edit their profile and upload documents, but availability, appointments and stats need approval (enforced by `requireApprovedDoctor` on the server and `ApprovedDoctorRoute` on the client).
- A **rejected doctor who saves their profile goes back to `pending`** so they can resubmit.
- Admins can also **revoke** an approved doctor (reject with a reason) from the Approved tab.
- **Blocked doctors are hidden** from search and their profile returns 404.
- Document uploads are capped at 10 per doctor. Files get random names, and the display name comes from the form or the original file name.
- Ratings are seeded values; collecting reviews is a roadmap item.

## Booking and payments

- **The booking window is today plus the next 13 days** (14 dates). Slots that already started are not offered.
- **Fee and platform fee:** the patient pays the doctor's consultation fee; `platformFee` is 10% of it (rounded to the rupee) and the doctor's earnings are `fee - platformFee`.
- **A failed payment keeps the hold.** The patient can retry until the 10-minute hold expires; afterwards the slot is released and the checkout page offers to pick another slot.
- A **pending (unpaid) booking can be cancelled at any time** to release the slot. Confirmed bookings can be cancelled only more than 2 hours before the start. No refunds yet (TODO for the roadmap).
- If creating the payment order fails, the just-created hold is marked `expired` so the slot isn't blocked.
- **Mock payments** trust the client's `{ success: true }` only while `PAYMENT_MODE=mock`. Razorpay payments require a valid HMAC signature and a matching order id.
- **Completing appointments:** a doctor can mark a confirmed appointment as completed once its start time has passed (`PATCH /doctors/me/appointments/:id/complete`). There is no automatic completion.
- The patient list hides `expired` holds. "Upcoming" means `pending_payment` or `confirmed` with a start time in the future; everything else is "Past".
- Added `GET /appointments/:id` (patient's own) so the checkout and success pages survive a page refresh, and `GET /doctors/me/stats` for the doctor overview.

## Admin stats

- **Revenue** counts `confirmed` and `completed` appointments only (cancelled ones would be refunded).
- **Bookings per day** counts appointments by creation date (IST) over the last 14 days, excluding unpaid holds that expired.

## Seed data

- `npm run seed` wipes the database. Without `MONGODB_URI` it seeds a temporary in-memory DB and says so; the dev server auto-seeds its own in-memory DB on every start (`AUTO_SEED=false` turns that off).
- The seed creates 17 appointments (a little more than "about 15") across the last and next 7 days, including one later today when the doctor's hours allow, so the dashboards aren't empty.
- Seeded doctors share a small sample PDF (`/uploads/sample-license.pdf`) as their license document.

## Client UX

- Search filters live in the URL query string (shareable, back button works); the search box is debounced.
- The login page has one-click buttons that fill the demo accounts.
- After registering, doctors land on "Profile & documents" to upload their license.
- The application status screen re-checks the status when opened, so approval shows up without logging out.
- Times are always shown in IST, with a note in the dashboard header.
