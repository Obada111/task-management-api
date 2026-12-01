# Task Management API

A task management application built with Node.js, Express 5, TypeScript, MySQL, TypeORM, and Handlebars. It provides a REST API under `/api/tasks` and a server-rendered web interface under `/tasks`.

## Features

- Create, read, update, and delete tasks through the REST API and the web interface.
- Update only the status of a task.
- Filter tasks by status and priority.
- Search tasks by title or description.
- Sort tasks by creation date, due date, priority, or title.
- Paginate task results (with `limit` capped at 100).
- View task statistics grouped by status and priority.
- Persistent storage in MySQL using TypeORM entities and migrations.
- Server-rendered pages using Express Handlebars and custom responsive CSS.
- Shared validation rules for the API and web interface.

## Technologies Used

- Node.js (22.23.5 or newer is required by Express Handlebars 9)
- Express 5
- TypeScript
- MySQL & `mysql2`
- TypeORM & `reflect-metadata`
- Express Handlebars 9 and Handlebars
- Custom CSS (served via `express.static`, no external CSS frameworks)
- dotenv for environment configuration
- nodemon and ts-node for development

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
│   │       ├── index.hbs
│   │       ├── new.hbs
│   │       ├── show.hbs
│   │       └── edit.hbs
│   ├── app.ts
│   ├── data-source.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

| Directory / File | Description |
| --- | --- |
| `public/css/styles.css` | Responsive stylesheet for the Handlebars web interface. |
| `src/data-source.ts` | TypeORM `DataSource` configuration for MySQL. |
| `src/entities/Task.ts` | TypeORM `TaskEntity` mapped to the `tasks` table. |
| `src/migrations` | TypeORM database migrations. |
| `src/routes` | Defines the API and web routes. |
| `src/controllers` | Handles API requests and web page requests. |
| `src/services` | Contains task business logic and TypeORM queries. |
| `src/middlewares` | Validates input and handles errors. |
| `src/types` | Contains TypeScript types and interfaces. |
| `src/views` | Contains the Handlebars layout, partials, and pages. |
| `src/app.ts` | Configures Express, Handlebars, static files, routes, and middleware. |
| `src/server.ts` | Initializes `AppDataSource` and starts the HTTP server. |

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Obada111/task-management-api.git
cd task-management-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your local MySQL credentials:

```env
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=task_management
```

`.env` is ignored by Git; `.env.example` contains placeholder values only.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | Environment label. |
| `PORT` | No | `3000` | Port used by the HTTP server. |
| `DB_HOST` | No | `localhost` | MySQL server host. |
| `DB_PORT` | No | `3306` | MySQL server port. |
| `DB_USER` | No | `root` | MySQL username. |
| `DB_PASSWORD` | No | `""` | MySQL password. |
| `DB_NAME` | No | `task_management` | MySQL database name. |

### 4. Create the MySQL database and run migrations

Create the database in MySQL (or DBeaver):

```sql
CREATE DATABASE IF NOT EXISTS task_management;
```

Run the TypeORM migrations to create the `tasks` table:

```bash
npm run typeorm -- migration:run -d src/data-source.ts
```

### 5. Start the development server

```bash
npm run dev
```

You should see:

```text
Database connected
Server running on port 3000
```

## Running the Project

### Development

```bash
npm run dev
```

The web interface is available at `http://localhost:3000/tasks`, and the API is available at `http://localhost:3000/api/tasks`.

### Production build

```bash
npm run build
npm start
```

`npm run build` compiles TypeScript into `dist/` and runs `postbuild` to copy `src/views` to `dist/views`. Run `npm start` from the project root so Express can serve `public/`.

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the development server with `nodemon` and `ts-node`. |
| `npm run build` | Compiles TypeScript and copies the views to `dist/`. |
| `npm start` | Runs the compiled application from `dist/server.js`. |
| `npm run typecheck` | Checks TypeScript types without generating output. |
| `npm run typeorm` | Runs the TypeORM CLI (`typeorm-ts-node-commonjs`). |

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Checks that the server is running. |
| `GET` | `/api/tasks` | Returns tasks with filtering, search, sorting, and pagination. |
| `GET` | `/api/tasks/stats` | Returns task counts grouped by status and priority. |
| `GET` | `/api/tasks/:id` | Returns one task by UUID. |
| `POST` | `/api/tasks` | Creates a new task. |
| `PUT` | `/api/tasks/:id` | Updates one or more task fields. |
| `PATCH` | `/api/tasks/:id/status` | Updates only the task status. |
| `DELETE` | `/api/tasks/:id` | Deletes a task. |

### Query parameters for `GET /api/tasks`

| Parameter | Description | Example |
| --- | --- | --- |
| `status` | Filter by `pending`, `in-progress`, or `completed`. | `?status=pending` |
| `priority` | Filter by `low`, `medium`, or `high`. | `?priority=high` |
| `search` | Case-insensitive search in title and description. | `?search=express` |
| `sortBy` | Sort by `createdAt`, `dueDate`, `priority`, or `title`. | `?sortBy=priority` |
| `order` | Sort order: `asc` or `desc` (default `desc`). | `?order=asc` |
| `page` | Page number (minimum `1`, default `1`). | `?page=2` |
| `limit` | Items per page (`1` to `100`, default `10`). | `?limit=5` |

### Example requests

#### Create a task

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

#### Update task status

```http
PATCH /api/tasks/<task-id>/status
Content-Type: application/json
```

```json
{
  "status": "completed"
}
```

## Web Interface

The server-rendered web interface is available under `/tasks`:

| Method | URL | Description |
| --- | --- | --- |
| `GET` | `/tasks` | Lists tasks (paginated at 10 per page). |
| `GET` | `/tasks/new` | Displays the create task form. |
| `POST` | `/tasks` | Creates a task and redirects to its details page. |
| `GET` | `/tasks/:id` | Displays task details. |
| `GET` | `/tasks/:id/edit` | Displays the pre-filled edit form. |
| `POST` | `/tasks/:id/edit` | Updates the task and redirects to its details page. |
| `POST` | `/tasks/:id/delete` | Deletes the task and redirects to `/tasks`. |

## Author

**Obada Joba**

GitHub: [@Obada111](https://github.com/Obada111)

## License

ISC
