# Task Management API

A task management application built with Node.js, Express 5, TypeScript, and Handlebars. It provides a REST API under `/api/tasks` and a server-rendered web interface under `/tasks`. Tasks are persisted in a local JSON file.

## Features

- Create, read, update, and delete tasks through the REST API and the web interface.
- Update only the status of a task.
- Filter tasks by status and priority.
- Search tasks by title or description.
- Sort tasks by creation date, due date, priority, or title.
- Paginate task results.
- View task statistics grouped by status and priority.
- Server-rendered pages using Express Handlebars.
- Shared service layer and validation rules for the API and web interface.
- Separate API routes and web routes.
- JSON responses for the API and HTML error pages for the web interface.
- Persistent storage in `data/tasks.json`.

## Technologies Used

- Node.js (22.23.5 or newer is required by Express Handlebars 9)
- Express 5
- TypeScript
- Express Handlebars 9 and Handlebars
- Custom CSS (served via `express.static`, no external CSS frameworks)
- UUID for task IDs
- dotenv for environment configuration
- nodemon and ts-node for development
- JSON file storage

## Project Structure

```text
task-management-api/
├── data/
│   └── tasks.json
├── public/
│   └── css/
│       └── styles.css
├── src/
│   ├── controllers/
│   │   ├── task.controller.ts
│   │   └── task.web.controller.ts
│   ├── middlewares/
│   │   ├── error.middleware.ts
│   │   └── validate.middleware.ts
│   ├── routes/
│   │   ├── task.routes.ts
│   │   └── web.routes.ts
│   ├── services/
│   │   └── task.service.ts
│   ├── types/
│   │   └── task.types.ts
│   ├── utils/
│   │   └── file.utils.ts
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
│   └── server.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

| Directory / File | Description |
| --- | --- |
| `data/tasks.json` | Stores all tasks. |
| `public/css/styles.css` | Stylesheet for the Handlebars web interface. |
| `src/routes` | Defines the API and web routes. |
| `src/controllers` | Handles API requests and web page requests. |
| `src/services` | Contains the task business logic. |
| `src/middlewares` | Validates input and handles errors. |
| `src/types` | Contains the TypeScript types and interfaces. |
| `src/utils` | Reads and writes the JSON data file. |
| `src/views` | Contains the Handlebars layout, partials, and pages. |
| `src/app.ts` | Configures Express, Handlebars, routes, and middleware. |
| `src/server.ts` | Starts the HTTP server. |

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

### 3. Prepare the data file

Tasks are stored in `data/tasks.json`. The file must exist. If it is missing, create it with the following content:

```json
[]
```

### 4. Configure the environment (optional)

Create a `.env` file in the project root if you want to change the default port:

```env
PORT=3000
NODE_ENV=development
```

If `PORT` is not set, the server uses port `3000`.

### 5. Start the development server

```bash
npm run dev
```

You should see:

```text
Server running on port 3000
```

## Environment Variables

The `.env` file is ignored by Git. The tracked `.env.example` file contains placeholders only.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | Port used by the HTTP server. |
| `NODE_ENV` | No | `development` (example value) | Environment label. The current application does not branch on this value. |

The current application does not read database environment variables. Any `DB_*` variables left in a local `.env` from an earlier experiment are ignored.

## Database Configuration and Migrations

The current implementation does not use MySQL, TypeORM, or any other database system. Tasks are read from and written to `data/tasks.json` by `src/utils/file.utils.ts`.

There are no entities, database connections, or migrations to run. To reset the stored tasks, replace the contents of `data/tasks.json` with:

```json
[]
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

`npm run build` compiles the TypeScript files into `dist/`. The `postbuild` script then copies `src/views` to `dist/views`, so the compiled application can render the Handlebars pages. Run `npm start` from the project root so the application can locate `data/tasks.json` and `public/`.

### Type checking

```bash
npm run typecheck
```

This checks the TypeScript code without generating output.

### Tests

No automated test suite is currently configured in `package.json`.

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the development server with nodemon and ts-node. |
| `npm run build` | Compiles TypeScript and copies the views to `dist/`. |
| `npm start` | Runs the compiled application from `dist/server.js`. |
| `npm run typecheck` | Checks TypeScript types without generating output. |

## API Endpoints

Base URL:

```text
http://localhost:3000
```

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the server is running. |
| GET | `/api/tasks` | Returns all tasks. Supports filtering, search, sorting, and pagination. |
| GET | `/api/tasks/stats` | Returns task statistics by status and priority. |
| GET | `/api/tasks/:id` | Returns one task by ID. |
| POST | `/api/tasks` | Creates a task. |
| PUT | `/api/tasks/:id` | Updates one or more task fields. |
| PATCH | `/api/tasks/:id/status` | Updates only the task status. |
| DELETE | `/api/tasks/:id` | Deletes a task. |

### Task fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string (UUID) | Generated automatically | Unique task identifier. |
| `title` | string | Yes on create | Task title, 1 to 120 characters. |
| `description` | string | No | Task description, up to 1000 characters. Defaults to an empty string. |
| `status` | string | No | `pending`, `in-progress`, or `completed`. Defaults to `pending`. |
| `priority` | string | No | `low`, `medium`, or `high`. Defaults to `medium`. |
| `dueDate` | string | No | Due date in `YYYY-MM-DD` format. Send `null` on update to remove it. |
| `createdAt` | string | Generated automatically | Task creation timestamp. |
| `updatedAt` | string | Updated automatically | Last modification timestamp. |

### Query parameters for `GET /api/tasks`

| Parameter | Description | Example |
| --- | --- | --- |
| `status` | Filter by status. | `?status=pending` |
| `priority` | Filter by priority. | `?priority=high` |
| `search` | Search in the title and description. | `?search=express` |
| `sortBy` | Sort by `createdAt`, `dueDate`, `priority`, or `title`. Defaults to `createdAt`. | `?sortBy=priority` |
| `order` | Sort order: `asc` or `desc`. Defaults to `desc`. | `?order=asc` |
| `page` | Page number. Defaults to `1`. | `?page=2` |
| `limit` | Number of tasks per page. Defaults to `10`. | `?limit=5` |

Query parameters can be combined:

```text
GET /api/tasks?status=pending&priority=high&sortBy=priority&order=asc&page=1&limit=5
```

### Example requests

#### Create a task

```http
POST /api/tasks
Content-Type: application/json
```

```json
{
  "title": "Learn Express",
  "description": "Finish the routing chapter",
  "priority": "high",
  "dueDate": "2026-12-31"
}
```

Response with status `201`:

```json
{
  "success": true,
  "data": {
    "id": "ba7ac546-194a-4220-8ac1-254580d242b4",
    "title": "Learn Express",
    "description": "Finish the routing chapter",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-12-31",
    "createdAt": "2026-11-11T18:57:05.680Z",
    "updatedAt": "2026-11-11T18:57:05.680Z"
  }
}
```

#### Update only the status

```http
PATCH /api/tasks/ba7ac546-194a-4220-8ac1-254580d242b4/status
Content-Type: application/json
```

```json
{
  "status": "completed"
}
```

#### Get task statistics

```http
GET /api/tasks/stats
```

```json
{
  "success": true,
  "data": {
    "total": 2,
    "byStatus": {
      "pending": 1,
      "in-progress": 0,
      "completed": 1
    },
    "byPriority": {
      "low": 1,
      "medium": 0,
      "high": 1
    }
  }
}
```

### API response format

Successful responses contain a `success` field and usually a `data` field:

```json
{
  "success": true,
  "data": {}
}
```

Error responses contain a `success` field and a `message`:

```json
{
  "success": false,
  "message": "Title is required"
}
```

### HTTP status codes

| Status code | Meaning |
| --- | --- |
| 200 | Request successful. |
| 201 | Task created. |
| 400 | Invalid input or validation error. |
| 404 | Task or route not found. |
| 500 | Internal server error. |

## Web Interface and Available Pages

The web interface is server-rendered with Express Handlebars and is available under `/tasks`.

| Method | URL | Description |
| --- | --- | --- |
| GET | `/tasks` | Lists tasks with links to view, edit, and delete each task. Results are paginated at 10 tasks per page. |
| GET | `/tasks/new` | Shows the create task form. |
| POST | `/tasks` | Creates a task and redirects to its details page. |
| GET | `/tasks/:id` | Shows all information for one task. |
| GET | `/tasks/:id/edit` | Shows the edit form pre-filled with the task data. |
| POST | `/tasks/:id/edit` | Updates the task and redirects to its details page. |
| POST | `/tasks/:id/delete` | Deletes the task and redirects to the task list. |

### Handlebars structure

- `src/views/layouts/main.hbs` is the main layout. It contains the HTML document, includes the navbar partial, and renders each page with `{{{body}}}`.
- `src/views/partials/navbar.hbs` contains the navigation links shared by all pages.
- `src/views/tasks/index.hbs`, `new.hbs`, `show.hbs`, and `edit.hbs` are the task pages.
- `src/views/error.hbs` is used for browser-facing 404 and 500 errors.
- The `eq` helper is registered in `src/app.ts`. It is used by the forms to mark the correct status and priority `<option>` as selected.
- The templates use Handlebars expressions, `{{#if}}`, `{{else}}`, `{{#each}}`, and a partial.
- User-provided values are rendered with escaped expressions such as `{{title}}`. The layout uses `{{{body}}}` only for trusted rendered template content.

### Form handling

- HTML forms submit `application/x-www-form-urlencoded` data, which is parsed by `express.urlencoded()`.
- HTML forms support only `GET` and `POST`, so the edit and delete actions use `POST` routes. No method-override package is required.
- After a successful create, update, or delete, the controller redirects with status `303` to prevent duplicate submissions.
- If form validation fails, the form is rendered again with status `400` and the validation error message. The submitted values are kept so the user does not need to retype them.
- If a task does not exist, the web interface renders the error page with status `404`.
- The web interface is styled with custom responsive CSS (`public/css/styles.css`) without external CSS or JavaScript frameworks.

## Error Handling and Validation

### Shared validation

The validation rules live in `getTaskValidationError()` in `src/middlewares/validate.middleware.ts`. The JSON API uses this function through the `validateTask` middleware, and the web controller calls the same function directly. This keeps the validation rules in one place.

The rules are:

- `POST /api/tasks`: `title` is required.
- `PUT /api/tasks/:id`: at least one field must be provided.
- `PATCH /api/tasks/:id/status`: `status` is required.
- `title` must be a non-empty string with a maximum of 120 characters.
- `description` must be a string with a maximum of 1000 characters.
- `status` must be `pending`, `in-progress`, or `completed`.
- `priority` must be `low`, `medium`, or `high`.
- `dueDate` must be a valid date in `YYYY-MM-DD` format, or `null` on update to remove it.

### API errors

- Validation errors return status `400` with a JSON error message.
- A missing task returns status `404` with a JSON error message.
- An unknown API route returns status `404` with a JSON error message.
- Server errors return status `500` with a JSON error message.

### Web errors

- Validation errors return status `400` and re-render the form with an error message.
- A missing task returns status `404` and renders the error page.
- An unknown route under `/tasks` returns status `404` and renders the error page.
- Server errors return status `500` and render the error page.

## Author

**Obada Joba**

GitHub: [@Obada111](https://github.com/Obada111)

## License

ISC
