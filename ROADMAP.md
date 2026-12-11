# Roadmap

## Done (Day 1)

- Monorepo, auth with rotating refresh tokens, roles, blocking
- Patient and doctor profiles, doctor documents and admin approval
- Doctor search, weekly availability, slot generation in IST
- Atomic booking (unique partial index), 10-minute payment holds, mock and Razorpay payments
- Patient, doctor and admin dashboards
- Seed data, server tests, docs

## Day 2

### Consultation room
- Room page per confirmed appointment, opening 10 minutes before `startTime` and closing after `endTime`
- Video through a hosted SDK first (e.g. Jitsi or Daily), with tokens issued by the server so only the patient and doctor can join
- **Socket.io chat** in the room: authenticated socket handshake using the access token, one room per appointment, messages persisted in a `Message` collection, typing indicator and read receipts
- Doctor can mark the consultation completed from the room

### Prescription builder and PDF
- Doctor form: diagnosis, medicines (name, dose, frequency, duration), advice, follow-up date
- `Prescription` model linked to the appointment; editable until the doctor finalises it
- Server-side PDF generation (e.g. pdfkit) with the doctor's name, registration number and a "demo" watermark
- Patient can download prescriptions from past appointments

### Notifications
- `Notification` model and an in-app bell (unread count, mark as read)
- Real-time delivery over Socket.io
- Events: booking confirmed, cancellation, doctor approved/rejected, consultation starting soon, prescription ready
- Reminder emails 1 hour before the consultation

### Deployment
- MongoDB Atlas, API on Render/Railway, client on Vercel/Netlify
- `CLIENT_URL`, `VITE_API_URL`, `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true` for cross-site cookies
- Cloudinary storage and real SMTP (e.g. Resend or Brevo) in production
- Health check and basic uptime monitoring

## Later

- **Reviews and ratings:** patients rate completed consultations; update `ratingAvg` and `ratingCount` on `DoctorProfile` atomically; moderation in admin
- **Refunds:** refund on eligible cancellations through the Razorpay refunds API; a refund status on the appointment (see the TODO in `appointment.controller.js`)
- **Medical report uploads:** patients attach reports to their health profile or an appointment; access limited to the patient and the booked doctor
- **Own WebRTC:** replace the hosted video SDK with peer-to-peer WebRTC using Socket.io signalling plus a TURN server
- **AI symptom pre-check:** an optional questionnaire before booking that suggests a specialty (clearly labelled as not a diagnosis)
- **Docker:** Dockerfiles for client and server plus a `docker-compose.yml` with MongoDB
- **GitHub Actions CI:** install, test and build on every push and pull request
- **More tests:** client component tests (Vitest + Testing Library), end-to-end tests (Playwright) for booking and admin flows, more API edge cases
- Smaller items: per-session refresh tokens with reuse detection, password reset, email verification, doctor avatars, rescheduling, admin audit log
