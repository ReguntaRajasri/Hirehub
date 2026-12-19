<img width="1016" height="679" alt="Screenshot 2026-12-19 121152" src="https://github.com/user-attachments/assets/c963b1e2-f23d-42d1-9d10-ced9bf4063a3" /><img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/ac60c0af-b359-4a0e-ae6c-809fbc362959" /><img width="1011" height="686" alt="Screenshot 2026-12-19 121001" src="https://github.com/user-attachments/assets/2049ad00-e795-4158-8d5b-0a4a97442b75" /><img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/6b9b3d36-81f3-4ce2-97e5-c246c6a7e719" /><img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/196957cd-c26a-4ba7-8283-7906da3d27fa" /># HireHub

HireHub is a MERN job portal that connects job seekers and recruiters in one place. Job seekers struggle to find relevant openings and to see where their applications stand, and recruiters lack a single place to publish jobs and manage applicants. HireHub lets candidates search and apply for jobs and track their status, lets recruiters post jobs and move applicants through a hiring pipeline, and gives an admin oversight of users and postings.

Built for the Frigga Cloud Labs Software Developer Intern technical assessment.

## Features and Functionality

**Candidate**
- Register and log in (passwords hashed with bcrypt, JWT authentication)
- Browse jobs, search by title, company, location or skills
- Filter by employment type, experience level and salary; sort and paginate
- View job details and apply with a cover letter and an optional resume (PDF/DOC/DOCX, max 2 MB)
- Duplicate applications are prevented
- "My applications" page with a status tracker (Applied → Screening → Interview → Selected / Rejected)
- Profile management and a dashboard with summary cards

**Recruiter**
- Create, edit, close, reopen and delete jobs (delete asks for confirmation)
- See own jobs with applicant counts
- View applicants, their details and resumes
- Update application status
- Dashboard with recruitment activity

**Admin**
- View users and activate or deactivate accounts
- View all job postings and mark them open, closed or removed
- Platform statistics
- Admin accounts are created only through the seed script, never through public registration

## Technologies used

- **Frontend:** React 18, Vite, React Router, Axios
- **Backend:** Node.js, Express 4, express-validator, multer, helmet, cors, express-rate-limit, express-mongo-sanitize
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT, bcryptjs (pure-JavaScript bcrypt, same algorithm and hashes, no native build step, so it avoids install problems on Windows)
- **Tests:** Jest and Supertest

## Architecture

The React app calls a REST API with the JWT in the `Authorization` header. Express routes pass requests through middleware to controllers, which use Mongoose models to read and write MongoDB

https://drive.google.com/file/d/1JcPyOFPEhwun4CaCiVY_yfPn3BA_MGii/view?usp=drivesdk (architecture diagram of system)

```

**Request flow:** route → (auth → authorize → validators → validate) → controller → model → response. Errors thrown anywhere, including async code, reach `middleware/error.js`, which returns consistent JSON: `{ success: false, message, errors? }`.

**Authentication vs authorization:** `protect` verifies the JWT and loads the user (who are you?). `authorize('recruiter')` checks the role (what may you do?). Ownership checks, for example a recruiter can only touch their own jobs, happen in controllers.

**Frontend:** `AuthContext` holds the session (token in localStorage, restored through `/auth/me`). `ProtectedRoute` guards routes by role. `services/` wraps Axios with a token interceptor and auto-logout on 401. `useFetch` provides loading, error and empty states.

### Database design

```
User        (name, email*unique, password(hash, select:false), role, phone, profile{...}, isActive, timestamps)
Job         (title, company, description, location, salary{min,max,currency}, requiredSkills[],
             employmentType, experienceLevel, recruiterId -> User, status: open|closed|removed, timestamps)
Application (candidateId -> User, jobId -> Job, resume{originalName,fileName,mimeType,size}, phone,
             coverLetter, status, statusHistory[], appliedAt, timestamps)
             unique compound index { candidateId, jobId }
```

One recruiter has many jobs, one job has many applications, and one candidate has many applications. The unique compound index makes duplicate applications impossible even for concurrent requests (the API returns 409 either way). Deleting a job deletes its applications and resume files.

## API Endpoints

All responses use `{ success, message?, data? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | public | role: candidate or recruiter |
| POST | `/api/auth/login` | public | returns user and token |
| GET | `/api/auth/me` | any user | |
| GET | `/api/jobs` | public | query: `q`, `location`, `skills`, `employmentType` (comma list), `experienceLevel`, `minSalary`, `sort` (newest/oldest/salary), `page`, `limit` |
| GET | `/api/jobs/mine` | recruiter | own jobs with `applicantCount` |
| GET | `/api/jobs/:id` | public (open jobs) | owner/admin can see closed/removed; candidates also get their application |
| POST | `/api/jobs` | recruiter | |
| PUT | `/api/jobs/:id` | owner / admin | may set status open/closed |
| DELETE | `/api/jobs/:id` | owner / admin | cascades applications |
| GET | `/api/jobs/:id/applications` | owner / admin | `?status=` filter |
| POST | `/api/applications` | candidate | multipart: `jobId`, `coverLetter`, `phone`, `resume` |
| GET | `/api/applications/my` | candidate | |
| PATCH | `/api/applications/:id/status` | job owner / admin | body `{ status }` |
| GET | `/api/applications/:id/resume` | candidate (own), job owner, admin | file download |
| GET / PUT | `/api/users/profile` | any user | |
| GET | `/api/users/dashboard` | any user | role-specific counts |
| GET | `/api/admin/stats`, `/users`, `/jobs` | admin | |
| PATCH | `/api/admin/users/:id/active`, `/jobs/:id/status` | admin | |

Status codes used: 200, 201, 400 (validation / bad ObjectId), 401, 403, 404, 409 (duplicate email or application), 500, 503 (database unavailable).

## Setup and Installation instructions

**Requirement:** Node.js 18 or newer and a MongoDB connection (local or Atlas).

### 1. Clone the project and open it
```bash
git clone https://github.com/ReguntaRajasri/Hirehub.git
cd Hirehub
```

### 2. Backend
```bash
cd server
npm install
cp .env.example .env
```
Create or edit `server/.env`:
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose_a_strong_password
DEMO_PASSWORD=choose_a_demo_password
```
`CLIENT_URL` is the allowed CORS origin (comma separated for several). `ADMIN_*` and `DEMO_PASSWORD` are used by the seed scripts only. Never commit `.env`.

Seed the database:
```bash
npm run seed        # creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed:demo   # optional: demo recruiter, candidate and 3 jobs
```

### 3. Frontend
```bash
cd ../client
npm install
cp .env.example .env
```
`client/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

## Run

Start the backend in one terminal:
```bash
cd server
npm run dev
```
It runs at http://localhost:5000.

Start the frontend in another:
```bash
cd client
npm run dev
```
Open http://localhost:5173.

**Demo accounts** (only after `seed:demo`): `recruiter@hirehub.demo` and `candidate@hirehub.demo`, password = `DEMO_PASSWORD` from your `.env`.

To run the tests:
```bash
cd server
npm test
```
There are 15 automated tests (Jest and Supertest). Manual and Postman testing notes are in [docs/TESTING.md](docs/TESTING.md).

## Security notes

- bcrypt password hashing, and the password is never serialised
- JWT with a role claim; the role is re-checked from the database on every request
- helmet, a CORS allow-list and rate limiting on auth routes
- NoSQL-injection sanitising and input validation with express-validator
- Resumes stored under random names, restricted by type and size, and served only through an authorised endpoint
- Login errors do not reveal whether an email exists

## Short Demonstration

https://drive.google.com/file/d/1hRjvncQIaJ_T_4mupQqLexelTsGtHETZ/view?usp=drivesdk (3 min)

Screenshots are in the `screenshots/` folder.

## AI development experience

I used the Code0 VS Code extension for parts of this project. The full log is in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md).

> Replace the entries below with your real Code0 sessions (3 to 5). For each one, say what you asked, what Code0 produced, what went wrong or needed fixing, and how you checked it yourself. Honest entries, including mistakes Code0 made, read better than a perfect story.

**Activity 1 – [title, e.g. Explaining the auth middleware]**
[What I asked Code0 for, what it generated, how I verified it (for example calling a protected endpoint with and without a token), and the outcome.]

**Activity 2 – [title, e.g. Reviewing Application model indexes]**
[Prompt, what Code0 suggested, what I checked independently, outcome.]

**Activity 3 – [title, e.g. Debugging a setup error]**
[The real error I hit, how Code0 helped, what I changed, outcome.]

**Activity 4 – [title, e.g. Extra test cases]**
[Prompt, tests generated, what failed or needed fixing, outcome.]

## Known limitations

- The JWT is stored in localStorage, which is simple but exposed to XSS; httpOnly cookies would be stronger.
- Resumes are stored on the server's local disk; use S3 or similar in production.
- Job search uses a case-insensitive regex, which does not use indexes; for large data use a MongoDB text or Atlas Search index.
- No email notifications, password reset, refresh tokens or admin UI for deleting users.
- The frontend has no automated tests; automated tests cover the API only.
