# Testing

## Automated (Jest + Supertest) – `cd server && npm test`
Uses an in-memory MongoDB by default. To use a local MongoDB instead, set `TEST_MONGO_URI` to a **throwaway** database (it is dropped before and after the run), e.g. `TEST_MONGO_URI=mongodb://127.0.0.1:27017/hirehub_test npm test`.

Result of the run performed while this project was generated (real local MongoDB server, 15/15 passing):

| Area | Case | Result |
|---|---|---|
| Auth | register, password hidden, duplicate email -> 409 | pass |
| Auth | weak password / invalid email -> 400 | pass |
| Auth | self-registering as admin rejected | pass |
| Auth | login ok, wrong password 401, missing/garbage token 401, /me ok | pass |
| RBAC | candidate cannot create job (403), recruiter can (201) | pass |
| Validation | missing job fields -> 400 | pass |
| Jobs | search, skill filter, employment type filter, pagination | pass |
| Jobs | invalid ObjectId 400, unknown id 404 | pass |
| Applications | apply once, duplicate 409 | pass |
| Applications | 4 concurrent duplicate submissions -> exactly one created | pass |
| RBAC | other recruiter / candidate cannot list applicants (403) | pass |
| Applications | status update by owner; invalid status 400; other recruiter 403 | pass |
| Applications | candidate sees updated status | pass |
| Jobs | only owner edits/deletes; closed job rejects applications and is hidden publicly; delete cascades | pass |
| Admin | non-admin 403, admin stats 200 | pass |

Also exercised manually against a running server with curl: seed scripts, PDF resume upload, rejected `.exe` upload (400), authorised resume download (200), recruiter dashboard.

## Not yet done (do these yourself and record real results)
- Postman run of the endpoints in the README table (suggested order: register → login → create job → list/search → apply → duplicate apply → status update → invalid token → invalid id).
- Browser walkthrough of the React UI for each role on desktop and mobile widths. The frontend compiled with `vite build`, but the UI has **not** been clicked through in a browser here.
