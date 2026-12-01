# Task Management API

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.23.5-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-mysql2-4479A1?logo=mysql&logoColor=white)
![TypeORM](https://img.shields.io/badge/TypeORM-1.x-FE0803)

A Task Management application built with Node.js, Express 5, TypeScript, MySQL, TypeORM, and Handlebars. It provides a JSON REST API under `/api/tasks` and a server-rendered web interface under `/tasks`.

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

---

## Example Requests and Responses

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
- `404 Not Found`: Task or route does not exist.
- `413 Payload Too Large`: Request body exceeds the `16kb` limit.
- `500 Internal Server Error`: Unexpected server error.

Requests under `/tasks` render `views/error.hbs` with the appropriate HTTP status code (`404`, `413`, or `500`).

---

## Author

**Obada Joba** — [@Obada111](https://github.com/Obada111)

## License

ISC
