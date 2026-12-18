# TeamFlow

TeamFlow is a project management workspace for teams. It combines project and member management, task planning on a Kanban board, activity history, and a user-specific dashboard.

## Features

- Account registration, login, logout, and profile name updates.
- Project creation, editing, archiving, and membership roles (`owner`, `admin`, and `member`).
- Project-scoped tasks with status, priority, due dates, and member assignments.
- Kanban task workflow and project activity history.
- Dashboard statistics, status and priority breakdowns, deadlines, project teams, and recent activity.
- Project-level authorization: members see only projects they own or have joined.

## Technology

- Frontend: React 18, Vite, Tailwind CSS.
- Backend: Node.js (20.19 or newer), Express 4, Mongoose 9.
- Database: MongoDB Community Server or MongoDB Atlas.
- Authentication: signed JWT in an HttpOnly cookie, with a CSRF token cookie for mutations.
- Tests: Jest, Testing Library, and Supertest; linting uses ESLint.

## Architecture and folder layout

The React client calls the versioned Express API through `client/src/api/http.js`. During development, Vite proxies `/api` to the API server. Express routes apply authentication and CSRF checks, controllers coordinate validated requests, services enforce access rules and serialize data, and Mongoose models define persistence and indexes.

```text
client/
  src/api/             Fetch utility and API tests
  src/components/      Shared UI, modal, task editor, Kanban board
  src/hooks/           Browser navigation hook
  src/pages/           Authentication, projects, board, dashboard
  src/styles/          Tailwind entry and global styles
server/
  src/config/          Environment and MongoDB connection
  src/controllers/     HTTP request handlers
  src/middleware/      Authentication, CSRF, rate limiting, errors
  src/models/          User, project, task, activity, auth-attempt schemas
  src/routes/          Versioned API route groups
  src/services/        Domain access, serialization, and activity logic
  src/validators/      Request input validation
  tests/               API and access-control integration tests
```

## Requirements and setup

- Node.js 20.19 or newer and npm 10 or newer.
- MongoDB Community Server or an accessible MongoDB Atlas deployment.

1. Start MongoDB locally or create an Atlas database and obtain its connection string.
2. Copy `server/.env.example` to `server/.env` and configure the values below. Replace the example JWT secret with a randomly generated secret of at least 32 characters.
3. Install dependencies:

   ```sh
   npm install --prefix server
   npm install --prefix client
   ```

4. Start the API in one terminal:

   ```sh
   npm --prefix server run dev
   ```

5. Start the web client in another terminal:

   ```sh
   npm --prefix client run dev
   ```

6. Open `http://localhost:5173`. The API health endpoint is `http://localhost:5000/api/v1/health`.

### Environment variables

| Variable | Purpose | Default/example |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode; production enables the Secure cookie flag. | `development` |
| `PORT` | Express listening port. | `5000` |
| `MONGODB_URI` | MongoDB connection string. | `mongodb://127.0.0.1:27017/teamflow` |
| `CLIENT_ORIGIN` | Exact browser origin permitted by CORS and mutation Origin checks. | `http://localhost:5173` |
| `JWT_SECRET` | Secret used to sign session tokens; minimum 32 characters. | Set a private random value. |
| `TRUSTED_PROXY_CIDRS` | Comma-separated proxy IPs/CIDRs trusted by Express. Leave empty unless deployed behind known proxies. | Empty |

Do not commit `.env` files, credentials, or production secrets. If using a reverse proxy, set `TRUSTED_PROXY_CIDRS` to the exact proxy addresses and prevent direct untrusted ingress; forwarded headers are not trusted by default.

## API overview

All endpoints are rooted at `/api/v1`. Authenticated responses use `{ "data": ... }`; failures use `{ "error": { "code": ..., "message": ... } }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API liveness response |
| `POST` | `/auth/register` | Create an account and session |
| `POST` | `/auth/login` | Start a session |
| `POST` | `/auth/logout` | Clear session cookies |
| `GET` | `/auth/me` | Return the current account |
| `PATCH` | `/users/me` | Update the current user's name |
| `GET` | `/dashboard` | Scoped statistics, tasks, projects, and activity |
| `GET`, `POST` | `/projects` | List accessible projects or create a project |
| `GET`, `PATCH`, `DELETE` | `/projects/:projectId` | Read, update, or archive a project |
| `POST` | `/projects/:projectId/members` | Add an existing account to a project |
| `PATCH`, `DELETE` | `/projects/:projectId/members/:userId` | Change a member role or remove that member |
| `GET`, `POST` | `/projects/:projectId/tasks` | List or create project tasks |
| `GET` | `/projects/:projectId/activities` | Read project activity history |
| `GET`, `PATCH`, `DELETE` | `/tasks/:taskId` | Read, update, or delete a task |
| `PATCH` | `/tasks/:taskId/status` | Move a task to another workflow status |

Project lists and task/activity lists support pagination. Task filters include status, priority, assignee, and due-date bounds. Task statuses are `todo`, `in_progress`, `in_review`, and `done`; priorities are `low`, `medium`, and `high`.

## Authentication and security

- The session is an HS256 JWT in the HttpOnly `teamflow_token` cookie. It expires after one hour and uses `SameSite=Lax`, path `/`, and `Secure` in production.
- A separate random `teamflow_csrf` cookie is returned to the browser. Authenticated mutations must echo it in `x-csrf-token`; mutations also require an exact `Origin` match with `CLIENT_ORIGIN`.
- CORS allows only the configured client origin and credentials. Helmet sets standard HTTP security headers. JSON request bodies are capped at 1 MiB.
- Passwords are hashed with bcryptjs using 12 rounds. Login and registration attempts are rate-limited per client IP in MongoDB. Forwarded IP headers are ignored unless trusted proxy CIDRs are explicitly configured.
- Every project, task, activity, and dashboard read is scoped to project ownership or current membership. Owners and admins manage projects and members; owners alone archive; task edits are limited to owners/admins, task creators, and assignees. Assignees must belong to the project.
- Password hashes are excluded from normal user queries and are never included in public user serializers. Unexpected server errors return a generic message.
- Domain updates and activity records are separate database writes to support standalone MongoDB. If an activity write fails after a domain update, the API returns `ACTIVITY_RECORDING_FAILED` and the client reports the partial success; inspect current state before retrying.

## Database schemas and indexes

- `User`: unique normalized email; password hash is `select: false`.
- `Project`: owner and members reference users; compound owner/status/updatedAt and member/status/updatedAt indexes support scoped, recently updated project lists.
- `Task`: project, assignee, and creator references; indexes support project/status, project/updatedAt, project/deadline, and assignee/status lookups.
- `Activity`: project, actor, optional task reference; project/createdAt index supports activity timelines.
- `AuthAttempt`: unique rate-limit key plus TTL index on `expiresAt` for cleanup.

Mongoose creates declared indexes when connecting unless automatic index creation is disabled by deployment configuration. For production database operations, plan index builds with your MongoDB deployment practices.

## Tests, lint, and build

Run the checks from the repository root:

```sh
npm --prefix server test
npm --prefix server run lint
npm --prefix client test -- --runInBand
npm --prefix client run lint
npm --prefix client run build
```

Backend integration tests use in-memory model doubles for authentication, project/task authorization, activity, and dashboard behavior. A local MongoDB 8.2.5 instance was also checked with an isolated temporary database: representative documents, references, password selection, and schema indexes were verified, and the temporary database was dropped. Configure your own `MONGODB_URI` to verify deployment credentials and settings.

Run `npm audit` separately in both `server/` and `client/` to check the installed dependency trees. Test and lint dependencies may have advisories that do not affect production bundles; review the package paths before applying major-version overrides.

## Screenshots and demo

Start MongoDB, the API, and the client using the setup steps above. Register an account, create a project, add members, create and assign tasks, move tasks across the Kanban columns, then review the dashboard and activity feed. Capture desktop and narrow/mobile viewport screenshots from the browser and save them under `docs/screenshots/` if you want to include them in project materials. No screenshots are committed by default.
