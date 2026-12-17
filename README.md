# TeamFlow

TeamFlow is a MERN stack project management system built with React, Vite, Tailwind CSS, Express, and MongoDB.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- MongoDB Community Server or a MongoDB connection string

## Setup

1. Copy `server/.env.example` to `server/.env`, set `MONGODB_URI`, and replace `JWT_SECRET` with a random secret of at least 32 characters.
2. Install dependencies with `npm install --prefix server` and `npm install --prefix client`.
3. Start the API with `npm --prefix server run dev`.
4. In another terminal, start the web app with `npm --prefix client run dev`.
5. Open `http://localhost:5173`. The API health check is at `http://localhost:5000/api/v1/health`.

The Vite development server proxies `/api` requests to the local Express API. Never commit `.env` files or secrets.

## Authentication and project API

The API is rooted at `/api/v1`. Register with `POST /auth/register`, log in with `POST /auth/login`, fetch the current user with `GET /auth/me`, and log out with `POST /auth/logout`. Registration and login issue an HttpOnly `teamflow_token` cookie and a readable `teamflow_csrf` cookie. Send the latter's value in the `x-csrf-token` header for authenticated mutations; all state-changing requests must include an `Origin` matching `CLIENT_ORIGIN`.

Projects are available through `GET/POST /projects` and `GET/PATCH/DELETE /projects/:projectId`. `DELETE` archives the project. Owners and project admins can update projects and manage members; only the owner can archive. Members can read projects, while non-members receive a not-found response. Add an existing account with `POST /projects/:projectId/members` using its email and an optional `admin` or `member` role.

Authentication attempts are limited per client IP and time window in MongoDB. Proxy forwarding is not trusted by default. If TeamFlow runs behind a reverse proxy, set `TRUSTED_PROXY_CIDRS` to the exact proxy IPs/CIDRs and restrict direct ingress to those proxies; never trust forwarded headers from arbitrary clients.

Tasks are project-scoped: use `GET/POST /projects/:projectId/tasks`, `GET/PATCH/DELETE /tasks/:taskId`, and `PATCH /tasks/:taskId/status`. Tasks use `todo`, `in_progress`, `in_review`, and `done` statuses with `low`, `medium`, or `high` priority. Assignees must be the project owner or a current member. Project activity is available from `GET /projects/:projectId/activities`; it records project/member changes and task creation, updates, status changes, and deletion.

Domain changes and activity records are separate MongoDB writes because the assessment does not assume replica-set transaction support. If an activity write fails after a domain change is saved, the API returns `ACTIVITY_RECORDING_FAILED` with an explicit partial-success message; verify the current state before retrying.

## Checks

- `npm --prefix server run test`
- `npm --prefix server run lint`
- `npm --prefix client run test -- --runInBand`
- `npm --prefix client run lint`
- `npm --prefix client run build`

