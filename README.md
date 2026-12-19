# HireHub – MERN Job Portal

HireHub connects job seekers and recruiters in one place. Candidates search and filter jobs, apply with an optional resume and track each application's status. Recruiters post jobs, review applicants and move them through a hiring pipeline. A basic admin role oversees users and postings.

Built for the Frigga Cloud Labs Software Developer Intern technical assessment.

## Problem statement
Job seekers struggle to discover relevant openings and to see where their applications stand. Recruiters lack a single place to publish openings and manage applicants. HireHub provides both sides of that workflow.

## Features
**Candidate** – register/login (JWT), browse jobs, search by title/company/location/skills, filter by employment type, experience, salary, sort, pagination, job details, apply with cover letter + optional resume (PDF/DOC/DOCX, 2 MB), duplicate-application prevention, "My applications" with a status tracker (Applied → Screening → Interview → Selected / Rejected), profile management, dashboard summary cards.

**Recruiter** – create / edit / close / reopen / delete jobs (with confirmation), see own jobs with applicant counts, view applicants and their details/resumes, update application status, dashboard with recruitment activity.

**Admin** – view users, activate/deactivate accounts, view all job postings, mark postings open/closed/removed, platform statistics. Admin accounts are created only via the seed script (never via public registration).

## Tech stack
MongoDB + Mongoose · Express 4 · React 18 (Vite) · Node.js · JWT · bcryptjs · Axios · React Router · express-validator · multer · helmet · cors · express-rate-limit · express-mongo-sanitize · Jest + Supertest.

> `bcryptjs` is the pure-JavaScript bcrypt implementation (same algorithm and hashes as `bcrypt`, but no native build step, which avoids install problems on Windows).

## Architecture
```
HireHub/
├── client/                 React app (Vite)
│   └── src/ components/ pages/ layouts/ services/ hooks/ context/ routes/ utils/
├── server/                 Express API
│   ├── config/ models/ controllers/ routes/ middleware/ services/ utils/ scripts/ tests/
│   ├── app.js              middleware + route wiring (importable by tests)
│   └── server.js           DB connection + listen
├── screenshots/            (add your own screenshots here)
└── docs/                   testing notes and AI development log template
```
Request flow: `route → (auth → authorize → validators → validate) → controller → model → response`. Errors thrown anywhere (including async) reach `middleware/error.js`, which maps them to consistent JSON: `{ success:false, message, errors? }`.

**Authentication vs authorization.** `protect` verifies the JWT and loads the user (who are you?). `authorize('recruiter')` checks the role (what may you do?). Ownership checks (e.g. a recruiter can only touch their own jobs) happen in controllers.

Frontend: `AuthContext` holds the session (token in `localStorage`, restored through `/auth/me`), `ProtectedRoute` guards routes by role, `services/` wraps Axios (token interceptor, auto-logout on 401), `useFetch` provides loading/error/empty states.

## Database design
```
User (name, email*unique, password(hash, select:false), role, phone, profile{...}, isActive, timestamps)
Job  (title, company, description, location, salary{min,max,currency}, requiredSkills[], employmentType,
      experienceLevel, recruiterId -> User, status: open|closed|removed, timestamps)
Application (candidateId -> User, jobId -> Job, resume{originalName,fileName,mimeType,size}, phone,
      coverLetter, status, statusHistory[], appliedAt, timestamps)
      unique compound index { candidateId, jobId }
```
Relationships: one recruiter → many jobs; one job → many applications; one candidate → many applications. The compound unique index makes duplicate applications impossible even for concurrent requests (the API returns 409 either way). Deleting a job deletes its applications and resume files.

## API
All responses: `{ success, message?, data? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | /api/auth/register | public | role: candidate or recruiter |
| POST | /api/auth/login | public | returns user + token |
| GET | /api/auth/me | any user | |
| GET | /api/jobs | public | query: q, location, skills, employmentType (comma list), experienceLevel, minSalary, sort (newest/oldest/salary), page, limit |
| GET | /api/jobs/mine | recruiter | own jobs + applicantCount |
| GET | /api/jobs/:id | public (open jobs) | owner/admin can see closed/removed; candidates also get their application |
| POST | /api/jobs | recruiter | |
| PUT | /api/jobs/:id | owner / admin | may set status open/closed |
| DELETE | /api/jobs/:id | owner / admin | cascades applications |
| GET | /api/jobs/:id/applications | owner / admin | ?status= filter |
| POST | /api/applications | candidate | multipart: jobId, coverLetter, phone, resume |
| GET | /api/applications/my | candidate | |
| PATCH | /api/applications/:id/status | job owner / admin | body `{status}` |
| GET | /api/applications/:id/resume | candidate (own), job owner, admin | file download |
| GET/PUT | /api/users/profile | any user | |
| GET | /api/users/dashboard | any user | role-specific counts |
| GET | /api/admin/stats, /users, /jobs | admin | |
| PATCH | /api/admin/users/:id/active, /jobs/:id/status | admin | |

Status codes used: 200, 201, 400 (validation / bad ObjectId), 401, 403, 404, 409 (duplicate email/application), 500, 503 (database unavailable).

## Installation
Prerequisites: Node 18+, MongoDB (local or Atlas).

```bash
# backend
cd server
cp .env.example .env        # edit MONGO_URI and set a long random JWT_SECRET
npm install
npm run seed                # creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed:demo           # optional: demo recruiter, candidate and 3 jobs
npm run dev                 # http://localhost:5000

# frontend (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```
Demo accounts (only after `seed:demo`): `recruiter@hirehub.demo` and `candidate@hirehub.demo`, password = `DEMO_PASSWORD` from your `.env`.

### Environment variables (server)
`PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (allowed CORS origin(s), comma separated), `ADMIN_*` and `DEMO_PASSWORD` (seed only). Never commit `.env`.

## Testing
See [docs/TESTING.md](docs/TESTING.md). Automated: `cd server && npm test` (Jest + Supertest, 15 tests).

## Security notes
bcrypt password hashing; JWT with role claim (role re-checked from DB on each request); password never serialised; helmet; CORS allow-list; rate limit on auth routes; NoSQL-injection sanitising; input validation with express-validator; resumes stored under random names, type/size restricted and served only through an authorised endpoint; login errors do not reveal whether an email exists.

## Known limitations
- JWT stored in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger).
- Resumes are stored on the server's local disk (use S3 or similar in production).
- Job search uses case-insensitive regex, which does not use indexes; for large data use a MongoDB text/Atlas Search index.
- No email notifications, password reset, refresh tokens or admin UI for deleting users.
- Frontend has no automated tests.
- Screenshots are not included; add your own to `screenshots/`.

## AI development experience
Code0 usage must be documented honestly. Fill in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md) with the real Code0 sessions you run while reviewing and extending this project, then summarise them here.
