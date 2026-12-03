# Task Management API

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.23.5-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-mysql2-4479A1?logo=mysql&logoColor=white)
![TypeORM](https://img.shields.io/badge/TypeORM-1.x-FE0803)

A Task Management application built with Node.js, Express 5, TypeScript, MySQL, TypeORM, and Handlebars. It provides a JSON REST API under `/api/tasks` and a server-rendered web interface under `/tasks`.

The application now includes JWT-based authentication, dedicated Handlebars login and registration pages, and per-user task isolation: every task belongs to the authenticated user across both the REST API and the web UI.

---

## Features

- Full CRUD operations for tasks via both the REST API and the Handlebars web UI.
- Dedicated `PATCH` endpoint for updating only a task's status (`pending`, `in-progress`, `completed`).
- Filtering by `status` and `priority`, plus case-insensitive `search` across `title` and `description`.
- Sorting by `createdAt`, `dueDate` (with `NULL` due dates always placed last), `priority`, or `title` in `asc` or `desc` order.
- Pagination support (`page` and `limit`, capped at `100` items per page).
- Task summary statistics grouped by status and priority (`GET /api/tasks/stats`).
- Persistent MySQL storage managed with TypeORM entities and versioned migrations (`synchronize: false`).
- Server-rendered HTML views with Express Handlebars and responsive custom CSS, including status badges.
- Shared input validation rules across API and web forms, plus centralized JSON and HTML error handling.
- JWT authentication with `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`.
- Authentication works with an `HttpOnly` session cookie or an `Authorization: Bearer <token>` header.
- Dedicated Handlebars login (`/login`) and registration (`/register`) pages with matching client-side hints and validation.
- Per-user task ownership: every create, list, read, update, delete, and statistics query is scoped to the authenticated `userId`.
- Foreign, missing, and legacy unowned tasks return `404` for Web and API requests instead of leaking another user's data.
- Security hardening with strict email/password validation, `helmet` headers and CSP, `express-rate-limit`, `Cache-Control: no-store`, and startup validation of `JWT_SECRET`.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| Runtime | Node.js (`>= 22.23.5`) |
| Web Framework | Express 5 |
| Language | TypeScript (`strict: true`) |
| Database & Driver | MySQL & `mysql2` |
| ORM & Migrations | TypeORM & `reflect-metadata` |
| Views & Styling | Express Handlebars 9, Handlebars, custom CSS |
| Authentication | `jsonwebtoken` (HS256), `bcrypt`, `HttpOnly` cookies |
| Security | `helmet`, `express-rate-limit`, strict input validation |
| Configuration & Dev | `dotenv`, `nodemon`, `ts-node` |

---

## Project Structure

```text
task-management-api/
├── public/
│   └── css/
│       └── styles.css
├── src/
│   ├── controllers/
│   │   ├── task.controller.ts
│   │   └── task.web.controller.ts
│   ├── entities/
│   │   └── Task.ts
│   ├── middlewares/
│   │   ├── error.middleware.ts
│   │   └── validate.middleware.ts
│   ├── migrations/
│   │   ├── 1794754007655-CreateTasksTable.ts
│   │   └── 1796129504228-ChangeDueDateToDate.ts
│   ├── routes/
│   │   ├── task.routes.ts
│   │   └── web.routes.ts
│   ├── services/
│   │   └── task.service.ts
│   ├── types/
│   │   └── task.types.ts
│   ├── views/
│   │   ├── error.hbs
│   │   ├── layouts/
│   │   │   └── main.hbs
│   │   ├── partials/
│   │   │   └── navbar.hbs
│   │   └── tasks/
│   │       ├── edit.hbs
│   │       ├── index.hbs
│   │       ├── new.hbs
│   │       └── show.hbs
│   ├── app.ts
│   ├── data-source.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

| Path | Responsibility |
| --- | --- |
| `public/css/styles.css` | Custom responsive stylesheet served via `express.static`. |
| `src/app.ts` | Express setup, security headers, body limits, Handlebars engine, routes, and error middleware. |
| `src/server.ts` | Initializes `AppDataSource` and starts the HTTP server. |
| `src/data-source.ts` | TypeORM `DataSource` configuration for MySQL. |
| `src/entities/Task.ts` | `TaskEntity` mapped to the `tasks` table. |
| `src/migrations/` | TypeORM schema migrations. |
| `src/routes/` | Route definitions for `/api/tasks` and `/tasks`. |
| `src/controllers/` | Request parsing, validation checks, and HTTP/view responses. |
| `src/services/task.service.ts` | Task queries, pagination, sorting, filtering, and DTO mapping. |
| `src/middlewares/` | Request body/UUID validation and 404/error handling. |
| `src/types/task.types.ts` | Shared TypeScript interfaces, status/priority constants, and query types. |
| `src/views/` | Handlebars layout, navbar partial, task pages, and error page. |

### Authentication & Security Files

The authentication and hardening work adds these files without removing any of the task-management files above:

```text
public/
└── js/
    ├── login.js
    ├── register.js
    └── tasks.js
src/
├── config/
│   └── jwt.ts
├── controllers/
│   ├── auth.controller.ts
│   └── auth.web.controller.ts
├── entities/
│   └── User.ts
├── middlewares/
│   ├── auth.middleware.ts
│   └── rate-limit.middleware.ts
├── migrations/
│   └── 1797000000000-CreateUsersAndAddUserIdToTasks.ts
├── routes/
│   └── auth.routes.ts
├── services/
│   └── auth.service.ts
├── validation/
│   └── auth.validation.ts
└── views/
    └── auth/
        ├── login.hbs
        └── register.hbs
```

| Path | Responsibility |
| --- | --- |
| `public/js/login.js` | Login form submission, client-side validation, `429` handling, and redirect. |
| `public/js/register.js` | Registration form submission, email/password checks, automatic sign-in, and `429` handling. |
| `public/js/tasks.js` | Client-side behavior for the task pages. |
| `src/config/jwt.ts` | JWT secret/expiry resolution and production fail-fast validation. |
| `src/controllers/auth.controller.ts` | JSON register, login, logout, and current-user handlers. |
| `src/controllers/auth.web.controller.ts` | Login/register page rendering and web logout. |
| `src/entities/User.ts` | `UserEntity` mapped to the `users` table. |
| `src/middlewares/auth.middleware.ts` | Cookie/Bearer token parsing, JWT verification, account-existence checks, and auth guards. |
| `src/middlewares/rate-limit.middleware.ts` | Login, registration, and task API rate limiters. |
| `src/migrations/1797000000000-CreateUsersAndAddUserIdToTasks.ts` | Creates `users` and adds the owner foreign key to `tasks`. |
| `src/routes/auth.routes.ts` | `/api/auth` route definitions and auth rate limits. |
| `src/services/auth.service.ts` | Registration, bcrypt hashing, login verification, and JWT signing. |
| `src/validation/auth.validation.ts` | Shared email and password validation rules. |
| `src/views/auth/` | Handlebars login and registration pages. |

---

## Prerequisites

- **Node.js** `>= 22.23.5` (required by `express-handlebars` 9) and **npm**
- **MySQL** server running locally or remotely

---

## Installation

1. Clone the repository and move into the project directory:

   ```bash
   git clone https://github.com/Obada111/task-management-api.git
   cd task-management-api
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

---

## Environment Variables

Copy `.env.example` to `.env` and update the values for your local environment:

```env
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=task_management
JWT_SECRET=replace-with-at-least-32-random-characters
JWT_EXPIRES_IN=7d
```

`.env` and `.env.*` are excluded from Git by `.gitignore`; `.env.example` contains placeholder defaults only.

| Variable | Required | Default in Code | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | — | Node environment label. |
| `PORT` | No | `3000` | Port the HTTP server listens on. |
| `DB_HOST` | No | `localhost` | MySQL host. |
| `DB_PORT` | No | `3306` | MySQL port. |
| `DB_USER` | No | `root` | MySQL username (also checks `DB_USERNAME`). |
| `DB_PASSWORD` | No | `""` | MySQL password. |
| `DB_NAME` | No | `task_management` | MySQL database name (also checks `DB_DATABASE`). |
| `JWT_SECRET` | **Yes in production** | Development fallback only | Secret used to sign and verify HS256 JWTs. Production rejects a missing secret, a value shorter than 32 characters, or the `.env.example` placeholder. |
| `JWT_EXPIRES_IN` | No | `7d` | JWT lifetime accepted by `jsonwebtoken` (for example `7d`, `12h`). |
| `RATE_LIMIT_LOGIN_MAX` | No | `10` | Failed login attempts allowed per IP per 15-minute window. Successful logins refund their attempt. |
| `RATE_LIMIT_REGISTER_MAX` | No | `5` | Registration attempts allowed per IP per hour. |
| `RATE_LIMIT_TASKS_MAX` | No | `120` | Requests allowed to `/api/tasks` per IP per minute. |

> In production, set `NODE_ENV=production` and a strong, unique `JWT_SECRET` of at least 32 characters. Startup fails fast before the database connects if the secret is missing, too short, or still set to the example placeholder. The secret is never logged.

---

## Database Setup & Migrations

1. Create the MySQL database if it does not already exist:

   ```sql
   CREATE DATABASE IF NOT EXISTS task_management;
   ```

2. Check migration status:

   ```bash
   npm run typeorm -- migration:show -d src/data-source.ts
   ```

3. Run pending migrations to create and update the `tasks` table:

   ```bash
   npm run typeorm -- migration:run -d src/data-source.ts
   ```

   The authentication migration also creates the `users` table and adds a nullable `tasks.userId` foreign key (`ON DELETE CASCADE`). Existing task rows keep `userId = NULL` and are hidden from every user until they are assigned to an account. Schema synchronization remains disabled (`synchronize: false`).

To revert the most recent migration if needed:

```bash
npm run typeorm -- migration:revert -d src/data-source.ts
```

> `AppDataSource` uses `synchronize: false` and `dateStrings: ["DATE"]` so `dueDate` is stored as a MySQL `DATE` (`YYYY-MM-DD`) without timezone shifts.

---

## Running the Project

### Development

```bash
npm run dev
```

Expected console output:

```text
Database connected
Server running on port 3000
```

- Web interface: `http://localhost:3000/` (redirects to `/tasks`)
- REST API: `http://localhost:3000/api/tasks`
- Health check: `http://localhost:3000/health`
- Login page: `http://localhost:3000/login`
- Registration page: `http://localhost:3000/register`

When signed out, `/` and protected `/tasks` routes redirect to `/login`. JSON requests under `/api/tasks` without a valid cookie or Bearer token return `401`.

### Production Build

```bash
npm run build
npm start
```

`npm run build` compiles TypeScript into `dist/` and runs `postbuild` to copy `src/views` to `dist/views`. Run `npm start` from the project root so Express serves `public/`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the dev server with `nodemon` and `ts-node`. |
| `npm run typecheck` | Runs `tsc --noEmit` to check TypeScript types. |
| `npm run build` | Compiles TypeScript to `dist/` and copies views. |
| `npm start` | Runs the compiled app (`node dist/server.js`). |
| `npm run typeorm` | Runs the TypeORM CLI via `typeorm-ts-node-commonjs`. |

---

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Redirects to `/tasks`. |
| `GET` | `/health` | Returns server health status. |
| `GET` | `/api/tasks` | Lists tasks with filtering, search, sorting, and pagination. |
| `GET` | `/api/tasks/stats` | Returns total count and counts grouped by status and priority. |
| `GET` | `/api/tasks/:id` | Returns a single task by UUID. |
| `POST` | `/api/tasks` | Creates a new task. |
| `PUT` | `/api/tasks/:id` | Updates one or more fields of an existing task. |
| `PATCH` | `/api/tasks/:id/status` | Updates only the `status` field of a task. |
| `DELETE` | `/api/tasks/:id` | Deletes a task by UUID. |

`GET /` redirects to `/login` when signed out and to `/tasks` when authenticated.

### Authentication Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Creates an account from `{ "name", "email", "password" }` and returns `201`. |
| `POST` | `/api/auth/login` | Verifies credentials, sets the `HttpOnly` auth cookie, and returns a Bearer token. |
| `POST` | `/api/auth/logout` | Clears the auth cookie. Tokens remain valid until expiry. |
| `GET` | `/api/auth/me` | Returns the authenticated user for a valid cookie or Bearer token. |

All `/api/tasks` endpoints require authentication. Send either the login cookie or `Authorization: Bearer <token>`. Queries are always scoped to the authenticated user, so another user's task is indistinguishable from a missing task (`404`).

### Query Parameters for `GET /api/tasks`

| Parameter | Allowed Values / Rules | Default |
| --- | --- | --- |
| `status` | `pending`, `in-progress`, `completed` | — |
| `priority` | `low`, `medium`, `high` | — |
| `search` | String up to `100` characters (matches `title` or `description`) | — |
| `sortBy` | `createdAt`, `dueDate`, `priority`, `title` | `createdAt` |
| `order` | `asc`, `desc` | `desc` |
| `page` | Positive integer (`>= 1`) | `1` |
| `limit` | Integer from `1` to `100` | `10` |

### Web Interface Routes (`/tasks`)

| Method | URL | Description |
| --- | --- | --- |
| `GET` | `/tasks` | Paginated task list (10 tasks per page). |
| `GET` | `/tasks/new` | Create task form. |
| `POST` | `/tasks` | Validates and creates a task, then redirects (`303`) to `/tasks/:id`. |
| `GET` | `/tasks/:id` | Task details page. |
| `GET` | `/tasks/:id/edit` | Pre-filled edit task form. |
| `POST` | `/tasks/:id/edit` | Validates and updates a task, then redirects (`303`) to `/tasks/:id`. |
| `POST` | `/tasks/:id/delete` | Deletes a task and redirects (`303`) to `/tasks`. |

### Authentication & Account Routes

| Method | URL | Description |
| --- | --- | --- |
| `GET` | `/login` | Sign-in page. Redirects authenticated users to `/tasks`. |
| `GET` | `/register` | Account-creation page. Redirects authenticated users to `/tasks`. |
| `POST` | `/logout` | Clears the session cookie and redirects (`303`) to `/login`. |

All `/tasks` routes require a valid session cookie. Signed-out requests are redirected to `/login`, and Web task mutations use only the authenticated user's `userId`.

---

## Example Requests and Responses

### Register an Account

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "SecurePass123!"
}
```

**Response (`201 Created`):**

```json
{
  "message": "User registered successfully",
  "user": {
    "id": "2f9a6c4e-8d19-4e8e-a7f3-4f1c3f7d8a21",
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "createdAt": "2026-12-03T12:00:00.000Z",
    "updatedAt": "2026-12-03T12:00:00.000Z"
  }
}
```

### Sign In

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "ada@example.com",
  "password": "SecurePass123!"
}
```

**Response (`200 OK`):**

```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "2f9a6c4e-8d19-4e8e-a7f3-4f1c3f7d8a21",
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "createdAt": "2026-12-03T12:00:00.000Z",
    "updatedAt": "2026-12-03T12:00:00.000Z"
  }
}
```

The response also sets `taskManagerToken` as an `HttpOnly`, `SameSite=Lax` cookie. The cookie is `Secure` when `NODE_ENV=production`.

> All `/api/tasks` examples below require authentication. Send either the login cookie or `Authorization: Bearer <token>`. Each response contains only tasks owned by the authenticated account.

### Create a Task

```http
POST /api/tasks
Content-Type: application/json
```

```json
{
  "title": "Learn TypeORM",
  "description": "Practice MySQL queries and migrations",
  "priority": "high",
  "dueDate": "2026-12-31"
}
```

**Response (`201 Created`):**

```json
{
  "success": true,
  "data": {
    "id": "7acfaae2-ea93-481a-befd-f999de9085de",
    "title": "Learn TypeORM",
    "description": "Practice MySQL queries and migrations",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-12-31",
    "createdAt": "2026-12-01T12:00:00.000Z",
    "updatedAt": "2026-12-01T12:00:00.000Z"
  }
}
```

### List Tasks

```http
GET /api/tasks?status=pending&sortBy=dueDate&order=asc&page=1&limit=10
```

**Response (`200 OK`):**

```json
{
  "success": true,
  "data": [
    {
      "id": "7acfaae2-ea93-481a-befd-f999de9085de",
      "title": "Learn TypeORM",
      "description": "Practice MySQL queries and migrations",
      "status": "pending",
      "priority": "high",
      "dueDate": "2026-12-31",
      "createdAt": "2026-12-01T12:00:00.000Z",
      "updatedAt": "2026-12-01T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

### Update Task Status

```http
PATCH /api/tasks/7acfaae2-ea93-481a-befd-f999de9085de/status
Content-Type: application/json
```

```json
{
  "status": "completed"
}
```

### Task Statistics

```http
GET /api/tasks/stats
```

**Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "total": 1,
    "byStatus": {
      "pending": 0,
      "in-progress": 0,
      "completed": 1
    },
    "byPriority": {
      "low": 0,
      "medium": 0,
      "high": 1
    }
  }
}
```

---

## Validation & Error Handling

### Authentication Validation

- `email`: required, trimmed/lowercased, max `255` characters, and must contain a valid local part plus a dotted domain with a valid top-level domain.
- `password`: required, at least `8` characters, and at most `72` UTF-8 bytes. The byte limit prevents silent bcrypt truncation for long or multibyte passwords.
- Invalid registration/login input returns `400 Bad Request` with a clear JSON message.
- Duplicate registration currently returns `409 Conflict` with `Email is already registered`.
- Missing, invalid, expired, or deleted-account tokens return `401 Unauthorized`.
- Rate-limited requests return `429 Too Many Requests` with `Retry-After` and `RateLimit` headers.

### Input Validation

- Only `title`, `description`, `status`, `priority`, and `dueDate` are accepted on `POST` and `PUT`; unknown fields return `400 Bad Request`.
- `PATCH /api/tasks/:id/status` accepts only `status`.
- `title`: required on `POST`, non-empty after trimming, max `120` characters.
- `description`: optional string, max `1000` characters (defaults to `""`).
- `status`: `pending`, `in-progress`, or `completed` (defaults to `pending`).
- `priority`: `low`, `medium`, or `high` (defaults to `medium`).
- `dueDate`: optional valid calendar date in `YYYY-MM-DD` format, or `null` to clear it.
- `:id` route parameter must be a valid UUID (returns `400` JSON on API routes, `404` HTML page on `/tasks/*` routes).

### Error Responses

API routes return consistent JSON error objects without exposing stack traces:

```json
{
  "success": false,
  "message": "Invalid task ID"
}
```

- `400 Bad Request`: Validation error, invalid query parameter, invalid UUID, or malformed JSON payload.
- `401 Unauthorized`: Missing, invalid, or expired authentication token, or an account that no longer exists.
- `404 Not Found`: Task or route does not exist.
- `409 Conflict`: Email is already registered.
- `413 Payload Too Large`: Request body exceeds the `16kb` limit.
- `429 Too Many Requests`: Login, registration, or task API rate limit exceeded.
- `500 Internal Server Error`: Unexpected server error.

Requests under `/tasks` render `views/error.hbs` with the appropriate HTTP status code (`404`, `413`, or `500`). Unsupported form content types return a `400` error page instead of a server error, and signed-out task pages redirect to `/login`.

---

## Security

### Authentication and sessions

- JWTs are signed with `HS256` and expire after `7d` by default (`JWT_EXPIRES_IN`).
- The browser session uses the `taskManagerToken` cookie with `HttpOnly`, `SameSite=Lax`, `Path=/`, host-only scope, and browser-session lifetime.
- In production the cookie also sets `Secure`.
- API clients may use `Authorization: Bearer <token>` instead of the cookie.
- Every authenticated request verifies the algorithm, signature, and expiry, then confirms the account still exists in MySQL. A token for a deleted account returns `401` and stale cookies are cleared.
- Logout clears the browser cookie, but already-issued tokens remain valid until their expiry.

### Per-user authorization

- Every task service call requires `userId` from the authenticated session; client-supplied ownership fields are rejected.
- List, detail, edit, update, status, delete, search, and statistics queries are all owner-scoped.
- Another user's task, a missing task, and a legacy task with `userId = NULL` all return `404`, preventing ownership discovery.
- The Web UI uses the same ownership rules as the REST API.

### Rate limiting

| Scope | Default limit | Window |
| --- | --- | --- |
| `POST /api/auth/login` | 10 failed attempts per IP | 15 minutes |
| `POST /api/auth/register` | 5 attempts per IP | 1 hour |
| `/api/tasks` | 120 requests per IP | 1 minute |

Successful logins refund their login budget. Rate-limited responses are JSON `429` responses with `Retry-After` and IETF `RateLimit` headers. The optional `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_REGISTER_MAX`, and `RATE_LIMIT_TASKS_MAX` environment variables override the defaults.

### HTTP headers and caching

- `helmet` supplies a self-only Content Security Policy (`default-src`, `script-src`, `style-src`, `connect-src`, and related directives) plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, COOP, and CORP.
- `Permissions-Policy` disables camera, microphone, geolocation, payment, and USB access.
- HSTS is enabled in production only (`Strict-Transport-Security` with a six-month max age and `includeSubDomains`).
- Authentication responses, Web pages, and `/api/tasks` responses use `Cache-Control: no-store`; task API responses also send `Vary: Cookie, Authorization`.

### Deployment notes

- Set `NODE_ENV=production` and a strong, unique `JWT_SECRET` of at least 32 characters. Startup fails fast if the secret is missing, too short, or still the example placeholder.
- Serve the app over HTTPS. HSTS is intentionally not sent in development.
- The default rate limiter uses in-memory storage per process. Use a shared store for multi-instance deployments and configure `trust proxy` correctly when running behind a reverse proxy.
- Run the TypeORM migrations; `synchronize` remains `false`.
- CSRF tokens are not implemented yet; `SameSite=Lax` is the current cross-site request control. Password change/reset, email verification, and token revocation are also not implemented yet.

## Author

**Obada Joba** — [@Obada111](https://github.com/Obada111)

## License

ISC
