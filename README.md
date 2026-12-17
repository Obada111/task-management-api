# Task Management API

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.23.5-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)

A Task Management application built with Node.js, Express 5, TypeScript, MongoDB, Mongoose, and Handlebars. It provides JWT-authenticated JSON APIs and a protected server-rendered web interface.

---

## Features

- Full CRUD operations for tasks via both the REST API and the Handlebars web UI.
- User registration and login with bcrypt password hashing and JWT authentication.
- User-specific tasks: each authenticated user can only list, view, update, and delete their own tasks.
- JWT authentication using either a bearer token or the original HTTP-only `taskManagerToken` cookie.
- Public login and registration pages, protected task pages, and API/browser logout flows.
- Dedicated `PATCH` endpoint for updating only a task's status (`pending`, `in-progress`, `completed`).
- Filtering by `status` and `priority`, plus case-insensitive `search` across `title` and `description`.
- Sorting by `createdAt`, `dueDate` (with missing due dates always placed last), `priority`, or `title` in `asc` or `desc` order.
- Pagination support (`page` and `limit`, capped at `100` items per page).
- Task summary statistics grouped by status and priority (`GET /api/tasks/stats`).
- Per-user TTL caching for task lists and statistics, with only that user's cache invalidated after task changes.
- Persistent MongoDB storage managed with Mongoose schemas and models.
- Server-rendered HTML views with Express Handlebars and responsive custom CSS, including status badges.
- Shared input validation rules across API and web forms, plus centralized JSON and HTML error handling.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| Runtime | Node.js (`>= 22.23.5`) |
| Web Framework | Express 5 |
| Language | TypeScript (`strict: true`) |
| Database & ODM | MongoDB & Mongoose |
| Authentication | bcrypt password hashing, JWT (`jsonwebtoken`) |
| Request protection | `helmet`, `express-rate-limit` |
| Views & Styling | Express Handlebars 9, Handlebars, custom CSS |
| Configuration & Dev | `dotenv`, `nodemon`, `ts-node` |

---

## Project Structure

```text
task-management-api/
├── .postman/
│   └── resources.yaml
├── public/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── login.js
│       ├── register.js
│       └── tasks.js
├── src/
│   ├── config/
│   │   └── jwt.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── auth.web.controller.ts
│   │   ├── task.controller.ts
│   │   └── task.web.controller.ts
│   ├── entities/
│   │   ├── Task.ts
│   │   └── User.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   └── validate.middleware.ts
│   ├── migrations/             # Historical MySQL migrations; not used by MongoDB
│   │   ├── 1794754007655-CreateTasksTable.ts
│   │   └── 1796129504228-ChangeDueDateToDate.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── task.routes.ts
│   │   └── web.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── task-cache.ts
│   │   └── task.service.ts
│   ├── types/
│   │   └── task.types.ts
│   ├── validation/
│   │   └── auth.validation.ts
│   ├── views/
│   │   ├── auth/
│   │   │   ├── login.hbs
│   │   │   └── register.hbs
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
├── tests/
│   ├── api.integration.test.js
│   └── task-cache.test.js
├── postman/
│   └── globals/
│       └── workspace.globals.yaml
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
| `src/server.ts` | Connects to MongoDB and starts the HTTP server. |
| `src/data-source.ts` | Mongoose connection configuration. |
| `src/entities/Task.ts`, `src/entities/User.ts` | Mongoose schemas/models; UUIDs remain public IDs and MongoDB `_id` is internal. |
| `src/config/jwt.ts` | Original JWT secret validation and token expiration configuration. |
| `src/services/auth.service.ts` | User registration, password hashing/comparison, and JWT creation. |
| `src/middlewares/auth.middleware.ts` | Original bearer/cookie token validation and protected-route behavior, using Mongoose user lookups. |
| `src/services/task.service.ts` | Owner-scoped task queries, pagination, sorting, filtering, statistics, and response mapping. |
| `src/migrations/` | Historical MySQL migrations retained for reference; they are not run by the MongoDB app. |
| `src/routes/` | Route definitions for `/api/auth`, protected `/api/tasks`, and web routes. |
| `src/controllers/` | Authentication/task request parsing and HTTP/view responses. |
| `src/services/task-cache.ts` | In-memory TTL cache for task lists and statistics. |
| `src/middlewares/` | Authentication, rate limits, request validation, and error handling. |
| `src/types/task.types.ts` | Shared task and query types. |
| `src/views/` | Handlebars authentication/task pages, layout, navbar, and error page. |
| `tests/` | MongoDB-backed integration tests for API, caching, and page flows. |

---

## Prerequisites

- **Node.js** `>= 22.23.5` (required by `express-handlebars` 9) and **npm**
- **MongoDB** server running locally or remotely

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

3. Install MongoDB Community Server for your operating system using the [official installation guide](https://www.mongodb.com/docs/manual/installation/).
4. Start MongoDB. On Windows, if the installer registered MongoDB as a service, run PowerShell as Administrator and use:

   ```powershell
   Get-Service MongoDB
   Start-Service MongoDB
   ```

   If you installed MongoDB without a service, create a data directory and start `mongod` directly:

   ```powershell
   New-Item -ItemType Directory -Force C:\data\db
   mongod --dbpath C:\data\db
   ```

   On Linux installations that use systemd, start the service with `sudo systemctl start mongod`. Follow the linked MongoDB guide for platform-specific service setup.

5. Copy `.env.example` to `.env` and adjust the MongoDB URI if needed:

   ```powershell
   Copy-Item .env.example .env
   ```

   Generate a private signing secret locally with Node.js, then put its output in `.env` as `JWT_SECRET`:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Never commit `.env` or share its contents. `JWT_SECRET` must be at least 32 characters and must not be a placeholder when `NODE_ENV=production`.

---

## Environment Variables

Configure `.env` for your local environment:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/task_management
JWT_SECRET=replace-with-at-least-32-random-characters
JWT_EXPIRES_IN=7d
```

`.env` and `.env.*` are excluded from Git by `.gitignore`; `.env.example` contains placeholder values only.

| Variable | Required | Default in Code | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | — | Node environment label. |
| `PORT` | No | `3000` | Port the HTTP server listens on. |
| `MONGODB_URI` | No | `mongodb://127.0.0.1:27017/task_management` | MongoDB connection URI. |
| `JWT_SECRET` | No in development; required in production | Development fallback only | Signing secret. In production, set a private random value at least 32 characters long. |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token lifetime; preserves the original 7-day default. |
| `RATE_LIMIT_LOGIN_MAX` | No | `10` | Failed login attempts allowed per 15-minute window. |
| `RATE_LIMIT_REGISTER_MAX` | No | `5` | Registration attempts allowed per hour. |
| `RATE_LIMIT_TASKS_MAX` | No | `120` | Authenticated task API requests allowed per minute. |

---

## Database Setup and DBeaver

The application connects to MongoDB database `task_management` on the default port `27017`. MongoDB creates the database and `users`/`tasks` collections when the application first writes documents. The old MySQL migration files remain in `src/migrations/` for reference and are not executed.

### Schemas and relationship

Mongoose models are defined in `src/entities/User.ts` and `src/entities/Task.ts`. MongoDB assigns each document an internal `_id` of type `ObjectId`; the application separately generates a UUID in `id` and continues to use that UUID in API URLs and responses.

The `User` schema stores a UUID, name, normalized unique email, bcrypt password hash, and Mongoose timestamps. The password field is excluded from normal queries. The `Task` schema stores its own UUID, `userId`, title, description, status, priority, optional due date, and timestamps. `userId` contains the owning user's public UUID as a string; it is indexed and checked in task queries. This is a logical relationship, not a Mongoose `ObjectId` reference: there is no `.populate()` or MongoDB foreign-key constraint.

Example documents (IDs and dates are illustrative):

```json
{
  "_id": { "$oid": "675000000000000000000001" },
  "id": "ad25ac1c-c128-46c8-ae0c-1fb6faed9ef0",
  "name": "Obada",
  "email": "obada@example.com",
  "password": "<bcrypt hash; omitted from normal queries>",
  "createdAt": { "$date": "2026-12-01T12:00:00.000Z" },
  "updatedAt": { "$date": "2026-12-01T12:00:00.000Z" }
}
```

```json
{
  "_id": { "$oid": "675000000000000000000002" },
  "id": "7acfaae2-ea93-481a-befd-f999de9085de",
  "userId": "ad25ac1c-c128-46c8-ae0c-1fb6faed9ef0",
  "title": "Learn Mongoose",
  "description": "Practice MongoDB queries and models",
  "status": "pending",
  "priority": "high",
  "dueDate": { "$date": "2026-12-31T00:00:00.000Z" },
  "createdAt": { "$date": "2026-12-01T12:00:00.000Z" },
  "updatedAt": { "$date": "2026-12-01T12:00:00.000Z" }
}
```

The schemas enable Mongoose timestamps (`createdAt` and `updatedAt`). The task service performs owner-scoped document queries and uses MongoDB aggregation pipelines for grouped statistics and priority/date ordering. Request validation remains in the existing middleware and controllers; schema constraints provide an additional persistence-level guard.

`src/migrations/1794754007655-CreateTasksTable.ts` is retained as a historical MySQL/TypeORM migration. Despite its filename, its current contents create the `users` table and add a `userId` foreign key to the MySQL `tasks` table. It is not run by the MongoDB application.

For DBeaver editions that include its MongoDB driver, use these connection settings:

| Setting | Value |
| --- | --- |
| Database type | MongoDB |
| Connect by | Host |
| Host | `127.0.0.1` |
| Port | `27017` |
| Database | `task_management` |
| Authentication | None, unless authentication is enabled on your MongoDB server |

The URI is `mongodb://127.0.0.1:27017/task_management`. In DBeaver, connect and refresh the navigator, then expand `task_management` and the `users` or `tasks` collections to inspect documents. Task documents contain MongoDB's internal `_id`, the public UUID `id`, the owning user's UUID in `userId`, task fields, and timestamps. User documents contain their UUID `id`, name, normalized email, and timestamps; the password hash is not selected by normal queries. Created, updated, and deleted API records are stored in these collections.

**DBeaver Community does not include MongoDB support.** The MongoDB driver is available in DBeaver Lite, Enterprise, and Ultimate editions ([official DBeaver documentation](https://dbeaver.com/docs/dbeaver/MongoDB/)). DBeaver connectivity has not been tested as part of this project. If you use Community, [MongoDB Compass](https://www.mongodb.com/products/tools/compass) is the free graphical alternative; connect with the URI above and browse the same database and collections.

Existing MySQL records are not automatically copied to MongoDB. Export/import them separately if you need to preserve current data.

---

## Running the Project

### Development

```bash
npm run dev
```

Expected console output:

```text
MongoDB connected
Server running on port 3000
```

- Web interface: `http://localhost:3000/` (redirects to `/login` until signed in)
- REST API: `http://localhost:3000/api/auth` and `http://localhost:3000/api/tasks`
- Health check: `http://localhost:3000/health`

### Production Build

```bash
npm run typecheck
npm run build
npm start
```

`npm run build` compiles TypeScript into `dist/` and runs `postbuild` to copy `src/views` to `dist/views`. Run `npm start` from the project root so Express serves `public/`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the dev server with `nodemon` and `ts-node`. |
| `npm run typecheck` | Runs `tsc --noEmit` to check TypeScript types. |
| `npm run build` | Compiles TypeScript into `dist/` and copies views. |
| `npm test` | Builds the project and runs MongoDB integration tests. |
| `npm start` | Runs the compiled app (`node dist/server.js`). |

---

## API Endpoints

Base URL: `http://localhost:3000`

The API authentication requirement applies to task endpoints: send either `Authorization: Bearer <token>` or the `taskManagerToken` cookie. Registration, login, and logout do not require a valid token. UUIDs in `:id` are the public task IDs, not MongoDB ObjectIds.

| Method and URL | Authentication | Purpose and example request | Successful response |
| --- | --- | --- | --- |
| `POST /api/auth/register` | No | Register with `{"name":"Obada","email":"obada@example.com","password":"at-least-8-characters"}`. | `201`; `{ "message": "User registered successfully", "user": { "id": "...", "name": "...", "email": "...", "createdAt": "...", "updatedAt": "..." } }` |
| `POST /api/auth/login` | No | Log in with `{"email":"obada@example.com","password":"at-least-8-characters"}`. | `200`; `{ "message": "Login successful", "token": "<JWT>", "user": { "id": "...", "name": "...", "email": "...", "createdAt": "...", "updatedAt": "..." } }`; also sets the HTTP-only cookie. |
| `POST /api/auth/logout` | No; clears a supplied cookie | Send a POST request, normally with the login cookie. | `200`; `{ "success": true, "message": "Logged out successfully" }`; clears the cookie. |
| `GET /api/auth/me` | Bearer token or cookie | Retrieve the current account; no request body. | `200`; `{ "success": true, "user": { "id": "...", "email": "...", "name": "..." } }`. |
| `GET /api/tasks` | Required | List owned tasks; example: `?status=pending&search=report&sortBy=dueDate&order=asc&page=1&limit=10`. | `200`; `{ "success": true, "data": [<task>], "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 } }`. |
| `GET /api/tasks/stats` | Required | Get counts for the current user's tasks; no request body. | `200`; `{ "success": true, "data": { "total": 1, "byStatus": { "pending": 1, "in-progress": 0, "completed": 0 }, "byPriority": { "low": 0, "medium": 0, "high": 1 } } }`. |
| `GET /api/tasks/:id` | Required | Fetch one owned task by UUID; no request body. | `200`; `{ "success": true, "data": <task> }`. |
| `POST /api/tasks` | Required | Create an owned task; example: `{"title":"Learn Mongoose","priority":"high","dueDate":"2026-12-31"}`. | `201`; `{ "success": true, "data": <task> }`. |
| `PUT /api/tasks/:id` | Required | Update one or more task fields; example: `{"title":"Updated title"}`. | `200`; `{ "success": true, "data": <task> }`. |
| `PATCH /api/tasks/:id/status` | Required | Change only the status; example: `{"status":"completed"}`. | `200`; `{ "success": true, "data": <task> }`. |
| `DELETE /api/tasks/:id` | Required | Delete an owned task; no request body. | `200`; `{ "success": true, "message": "Task deleted successfully" }`. |

Unauthenticated task API requests return `401`; an invalid task UUID returns `400`; a missing task or a task owned by another user returns `404`. Validation errors return `400`.

The application also provides `GET /` (redirects to `/login` or `/tasks`) and `GET /health` (returns a JSON health response). Neither endpoint requires authentication.

Task endpoints require either `Authorization: Bearer <token>` or the login cookie. A token contains the original `sub`, `email`, and `name` claims and uses HS256 with a seven-day default expiration.
Logout clears the browser cookie as in the original implementation. Because the JWT is stateless, an already-issued bearer token remains valid until it expires; use the browser cookie flow for sign-out.

### Authentication flow

1. `POST /api/auth/register` validates and normalizes the submitted account details, hashes the password with bcrypt (10 salt rounds), and stores a user. Registration itself does not issue a token.
2. `POST /api/auth/login` looks up the normalized email, explicitly selects the normally hidden password hash, and checks it with `bcrypt.compare`.
3. On success, the server signs an HS256 JWT with `{ sub: user.id, email, name }`. `sub` is the user's public UUID; expiration comes from `JWT_EXPIRES_IN` (default `7d`).
4. The response includes the token and public user data and sets the HTTP-only `taskManagerToken` cookie (`SameSite=Lax`; `Secure` in production). API clients may instead send the JWT as a bearer token.
5. Authentication middleware verifies the token's HS256 signature and expiration. Protected API and web middleware then look up that user UUID in MongoDB; task services scope every operation to that UUID.
6. Logout clears the cookie. It does not revoke a copied bearer token, which remains valid until expiry, matching the original stateless JWT behavior.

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

### Web Interface Routes

| Method and URL | Authentication | Purpose / example | Result |
| --- | --- | --- | --- |
| `GET /login` | Public | Render sign-in form; optional `next` query is restricted to task paths. | HTML page; signed-in users are redirected to `/tasks` or the safe `next` path. |
| `GET /register` | Public | Render registration form. | HTML page; signed-in users are redirected to `/tasks` or the safe `next` path. |
| `POST /logout` | No; clears a supplied cookie | Browser sign-out form submission. | Clears cookie and responds `303` redirect to `/login`. |
| `GET /tasks` | Required | List owned tasks; `GET /tasks?page=2`. | HTML page with 10 tasks per page. |
| `GET /tasks/new` | Required | Open the create-task form. | HTML form. |
| `POST /tasks` | Required | Submit form fields such as `title`, `status`, and `priority`. | Creates an owned task and responds `303` redirect to `/tasks/:id`. |
| `GET /tasks/:id` | Required | View a task by public UUID. | HTML details page; another user's task appears not found. |
| `GET /tasks/:id/edit` | Required | Open the edit form for an owned task. | Pre-filled HTML form. |
| `POST /tasks/:id/edit` | Required | Submit one task's edited form fields. | Updates the owned task and responds `303` redirect to `/tasks/:id`. |
| `POST /tasks/:id/delete` | Required | Submit the task deletion form. | Deletes the owned task and responds `303` redirect to `/tasks`. |

---

## Example Requests and Responses

### Register and Log In

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Obada",
  "email": "obada@example.com",
  "password": "a-password-with-at-least-8-characters"
}
```

Successful registration returns `201` and a public user profile. The password is hashed with bcrypt and is never returned. Login uses `POST /api/auth/login` with `email` and `password`; it returns a JWT and sets the HTTP-only `taskManagerToken` cookie. Task API calls may use that cookie or `Authorization: Bearer <token>`.

The login token is signed with HS256. Its payload contains the original `sub` (user UUID), `email`, and `name` claims, plus the standard JWT timestamps. `JWT_EXPIRES_IN` defaults to `7d`. The browser registration script signs in after a successful registration; the registration API itself does not issue a token.

### Create a Task

```http
POST /api/tasks
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "title": "Learn Mongoose",
  "description": "Practice MongoDB queries and models",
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
    "title": "Learn Mongoose",
    "description": "Practice MongoDB queries and models",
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
Authorization: Bearer <token>
```

**Response (`200 OK`):**

```json
{
  "success": true,
  "data": [
    {
      "id": "7acfaae2-ea93-481a-befd-f999de9085de",
      "title": "Learn Mongoose",
      "description": "Practice MongoDB queries and models",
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
Authorization: Bearer <token>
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
Authorization: Bearer <token>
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

## Caching

Task lists and statistics use a simple in-memory cache with a 30-second TTL. List keys include the owner UUID and all relevant query parameters; statistics are cached separately for each owner. Creating, updating, or deleting a task invalidates only that user's cached lists and statistics. The cache is process-local; it does not use Redis or synchronize between multiple application instances.

---

## Project Notes

- MongoDB starts with a new schema; existing MySQL records are not automatically migrated or imported.
- A task's `userId` is the user's UUID string, not an ObjectId reference. The application enforces ownership in its queries; MongoDB does not add a foreign-key constraint or cascade deletes.
- Public task URLs continue to use UUIDs. The internal MongoDB `_id` is not part of the API contract.
- Logout removes the browser cookie but does not revoke a bearer token already copied by a client.
- The TTL cache lives in process memory. For multiple app processes, each process has its own entries and expiry state.
- Historical MySQL migration files are retained for reference and excluded from the TypeScript build; the app starts by connecting with Mongoose instead of running SQL migrations.

## Validation & Error Handling

### Input Validation

- Only `title`, `description`, `status`, `priority`, and `dueDate` are accepted on `POST` and `PUT`; unknown fields return `400 Bad Request`.
- `PATCH /api/tasks/:id/status` accepts only `status`.
- `title`: required on `POST`, non-empty after trimming, max `120` characters.
- `description`: optional string, max `1000` characters (defaults to `""`).
- `status`: `pending`, `in-progress`, or `completed` (defaults to `pending`).
- `priority`: `low`, `medium`, or `high` (defaults to `medium`).
- `dueDate`: optional valid calendar date in `YYYY-MM-DD` format, or `null` to clear it.
- `:id` route parameter must be a valid UUID.
- Registration requires a name (up to 100 characters), valid email, and password between 8 and 72 UTF-8 bytes.
- Emails are normalized to lowercase. Passwords are stored as bcrypt hashes and are excluded from normal user queries.
- Task routes verify the JWT and constrain every task query by the user UUID in the JWT `sub` claim.

### Error Responses

API routes return consistent JSON error objects without exposing stack traces:

```json
{
  "success": false,
  "message": "Invalid task ID"
}
```

- `400 Bad Request`: Validation error, invalid query parameter, invalid UUID, or malformed JSON payload.
- `401 Unauthorized`: Missing/invalid login for a protected API route, or incorrect login credentials.
- `409 Conflict`: Registration email is already in use.
- `404 Not Found`: Task or route does not exist.
- `413 Payload Too Large`: Request body exceeds the `16kb` limit.
- `500 Internal Server Error`: Unexpected server error.

Requests under `/tasks` render `views/error.hbs` with the appropriate HTTP status code (`404`, `413`, or `500`).

---

## Author

**Obada Joba** — [@Obada111](https://github.com/Obada111)

## License

ISC
