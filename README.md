# QueueLess — University Queue Management System

QueueLess replaces physical lines at university offices with digital
appointments and queue tokens. Students book an appointment with a
department, staff approve it and issue a digital token, and the
student gets a **real-time update** (Socket.IO) when their turn is
called — no more standing outside the office guessing.

> **Live demo:** https://queueless-one-chi.vercel.app/
> The free backend sleeps after inactivity, so the first request
> can take 30–60 seconds to wake up.

## Features

**Students**
- Register with email OTP verification, then log in with
  password + OTP (two-factor)
- Browse departments and book appointments with purpose and time
- Digital queue token with live turn banner ("you are being
  called") pushed over Socket.IO
- Forgot-password reset via email OTP

**Staff**
- Pending requests for their own department only
- Approve (issues a per-department daily token) or reject
- Call next student, mark served/skipped, today queue + history
  + stats

**Admin**
- Dashboard with stats and charts
- User management: change roles, assign staff to departments,
  delete users (last-admin and self-role protections included)
- Department CRUD and appointment status override

**Security**
- bcrypt password + hashed OTPs (5-minute expiry, attempt limits,
  resend cooldown), rate limiting on all auth endpoints
- Role-based authorization re-checked against the database on
  every request; staff can only act on their department
- Parameterized SQL everywhere, strict CORS allow-list,
  security headers (CSP/HSTS), JWT pinned to HS256 in an
  HttpOnly cookie (never localStorage) with CSRF double-submit
  protection, authenticated Socket.IO with private per-user
  rooms and origin checks

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19, Vite, Redux Toolkit, React Router, Axios, Socket.IO client, Lucide icons |
| Backend  | Node.js, Express 5, Socket.IO, JWT, bcryptjs, express-rate-limit |
| Database | PostgreSQL (raw parameterized SQL, transactions + row locking for token issuing) |
| Email    | Gmail API over HTTPS (OAuth2 refresh token; no SMTP, works where SMTP is blocked) or MailerSend/SendGrid/Mailjet/Brevo API or Gmail App Password or Resend (verified domain) for OTP delivery |
| Tests    | Node built-in test runner (backend controllers + auth middleware) |

## Screenshots

<!-- Add screenshots to docs/screenshots/ and uncomment:
![Landing page](docs/screenshots/landing.png)
![Student dashboard](docs/screenshots/student-dashboard.png)
![Staff queue](docs/screenshots/staff-queue.png)
![Admin dashboard](docs/screenshots/admin-dashboard.png)
-->

| Landing | Student dashboard | Staff queue | Admin dashboard |
|---------|-------------------|-------------|-----------------|
| _coming soon_ | _coming soon_ | _coming soon_ | _coming soon_ |

## Demo Accounts

Demo accounts are created by the seed script from environment
variables (`DEMO_ADMIN_EMAIL`, `DEMO_STAFF_EMAIL`, …) — passwords
are never committed to this repo. On the live demo, ask the owner
for the current demo credentials, or register a student account
yourself.

> Note: register/login always require an email OTP, and the code
> is only ever sent by email — never shown on screen. To email
> every user without owning a domain, use the Gmail API over HTTPS:
enable the Gmail API in Google Cloud, create OAuth2 credentials,
obtain a refresh token with the `gmail.send` scope, then set
`GMAIL_CLIENT_ID` + `GMAIL_CLIENT_SECRET` + `GMAIL_REFRESH_TOKEN` +
`GMAIL_USER` on the backend (no SMTP, so it works on Railway).
Alternatively use MailerSend's free plan:
> verify a sender in MailerSend, then set
> `MAILERSEND_API_KEY` + `EMAIL_FROM` (that exact address) on the
> backend. Mailjet (`MAILJET_API_KEY` + `MAILJET_SECRET_KEY` +
> `EMAIL_FROM`, validated sender) and Brevo's free plan
> (`BREVO_API_KEY` + `EMAIL_FROM`, verified sender) also works. A Gmail App Password (`EMAIL_USER` +
> `EMAIL_APP_PASSWORD`) also works. Resend only sends to everyone
> from a verified domain; `onboarding@resend.dev` can only email
> the Resend account owner.

## Local Setup

Prerequisites: Node.js 18+ and PostgreSQL.

```bash
git clone https://github.com/Hasii-dev/QueueLess.git
cd QueueLess
```

**Backend**

```bash
cd backend
npm install
cp .env.example .env   # fill in DB + JWT_SECRET + email settings
npm run seed           # schema + departments + demo accounts (from env)
npm start              # http://localhost:5000
```

**Frontend**

```bash
cd frontend
npm install
cp .env.example .env   # defaults point at localhost:5000
npm run dev            # http://localhost:5173
```

**Tests**

```bash
cd backend && npm test
```

## Deployment (free tier)

| Piece    | Service | Notes |
|----------|---------|-------|
| Frontend | Vercel (Hobby) | Root directory `frontend`, env `VITE_API_URL` + `VITE_SOCKET_URL` pointing at the backend |
| Backend  | Render (Free web service) | Blueprint in [`render.yaml`](render.yaml); start command runs the idempotent seed, then the API |
| Database | Neon or Supabase (Free Postgres) | Connection string goes in `DATABASE_URL` (SSL handled automatically) |
| Email    | SendGrid (Free) | Verify one Single Sender email in SendGrid, then `SENDGRID_API_KEY` + `EMAIL_FROM=<verified sender>` (sends to everyone) |

Steps:

1. Create a free Neon/Supabase Postgres and copy its connection
   string.
2. On Render: **New → Blueprint**, connect this repo, and fill in
   `DATABASE_URL`, `SENDGRID_API_KEY` + `EMAIL_FROM`, `FRONTEND_URL` (your Vercel
   URL, comma-separate previews if needed) and the `DEMO_*`
   account variables. `JWT_SECRET` is generated automatically.
3. On Vercel: import this repo, set root directory to `frontend`,
   and add `VITE_API_URL=https://<your-render-app>.onrender.com/api`
   and `VITE_SOCKET_URL=https://<your-render-app>.onrender.com`.
4. Redeploy the backend once `FRONTEND_URL` matches the final
   Vercel domain, then log in with the demo admin account
   (password + email OTP).

## Project Structure

```
QueueLess/
├── backend/            Express API + Socket.IO
│   ├── config/         Database pool (DATABASE_URL or DB_*)
│   ├── controllers/    Auth, appointments, staff, admin, departments
│   ├── database/       schema.sql + idempotent seed.js
│   ├── middleware/     JWT auth + role authorization
│   ├── routes/         /api/auth, /api/appointments, /api/staff, /api/admin
│   ├── services/       Email (Gmail API/MailerSend/SendGrid/Mailjet/Brevo/Gmail SMTP/Resend) + Socket.IO emitter
│   └── tests/          Node test runner suites
├── frontend/           React + Vite SPA
│   └── src/            Pages, dashboards, components, Redux store
├── docs/screenshots/   README screenshots
└── render.yaml         Render Blueprint (free backend deploy)
```

## License

ISC

---

Built by Hasib Zahid.
