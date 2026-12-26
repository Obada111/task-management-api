# Task Management API

A simple REST API for managing tasks, built with Node.js, Express and TypeScript. Tasks are saved in a JSON file, so no database is needed.

> This is the `feature/redis` branch. Tasks are still saved in `data/tasks.json` (like `main`),
> and **Redis is used as a cache** in front of the file. See [Redis Cache](#redis-cache).
> Other technologies live in their own branches. See [Project Branches](#project-branches).

## Project Branches

Each technology is built in its own branch. The branches are **not merged** into `main`, so `main` always stays the file-based version.

| Branch | Storage / technology | What it adds | Docs |
| --- | --- | --- | --- |
| `main` | JSON file (`data/tasks.json`) | The original API: CRUD, filter, search, sort, pagination, stats | This README |
| `feature/redis` | JSON file + **Redis cache** | Caches `GET` responses in Redis with a TTL and clears the cache on every change | README of that branch |
| `feature/database` | **MySQL + TypeORM** | Tasks in a MySQL table, migrations, a small web page (Handlebars) | README of that branch |
| `feat/auth-and-user-tasks` | MySQL + TypeORM + **JWT** | Register / login, every user sees only their own tasks | README of that branch |
| `feature/mongodb` | **MongoDB + Mongoose** | Tasks and users in MongoDB, JWT auth, aggregation for stats, web page | README of that branch |

Switch to a branch and install its packages (every branch has its own `package.json`):

```bash
git fetch
git switch feature/redis      # or feature/mongodb, feature/database, feat/auth-and-user-tasks
npm install
```

Go back to the original version with `git switch main` and run `npm install` again.

## Features

- Create, read, update and delete tasks
- Change only the status of a task
- Filter tasks by status and priority
- Search tasks by title or description
- Sort tasks and use pagination
- Task statistics (count by status and priority)
- Input validation with simple `if` checks
- Error handling for unknown routes and server errors

## Technologies

- Node.js
- Express
- TypeScript
- Redis + [`redis`](https://www.npmjs.com/package/redis) (node-redis) client, for caching
- uuid (for task ids)
- dotenv (for the PORT setting)
- nodemon and ts-node (for development)

## Project Structure

```
Task-managment-api/
├── data/
│   └── tasks.json
├── tests/
│   ├── api.test.js
│   ├── helpers.js
│   ├── redis-cache.test.js
│   └── redis-down.test.js
├── src/
│   ├── config/
│   │   └── redis.ts
│   ├── controllers/
│   │   └── task.controller.ts
│   ├── middlewares/
│   │   ├── error.middleware.ts
│   │   └── validate.middleware.ts
│   ├── routes/
│   │   └── task.routes.ts
│   ├── services/
│   │   ├── cache.service.ts
│   │   └── task.service.ts
│   ├── types/
│   │   └── task.types.ts
│   ├── utils/
│   │   └── file.utils.ts
│   ├── app.ts
│   └── server.ts
├── package.json
└── tsconfig.json
```

| Folder | Job |
| --- | --- |
| `routes` | Connects each URL to a controller function |
| `middlewares` | Validates input and handles errors |
| `controllers` | Receives the request and sends the response |
| `services` | Contains the task logic (filter, sort, create, update, delete) and the cache helpers |
| `config` | Creates the Redis client |
| `utils` | Reads and writes the `tasks.json` file |
| `types` | TypeScript types for tasks |

## Getting Started

### 1. Clone the project

```bash
git clone <your-repository-url>
cd Task-managment-api
```

### 2. Install the packages

```bash
npm install
```

### 3. Create the data file

The file `data/tasks.json` must exist. If it is missing, create it with this content:

```json
[]
```

### 4. Create the `.env` file (optional)

Copy `.env.example` to `.env`:

```
PORT=3000
NODE_ENV=development
REDIS_URL=redis://127.0.0.1:6379
CACHE_TTL_SECONDS=60
```

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port of the API |
| `NODE_ENV` | (none) | With `development`, every cache HIT / MISS / CLEAR is printed in the console |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Where Redis runs. With a password: `redis://:password@host:6379` |
| `CACHE_TTL_SECONDS` | `60` | How many seconds a cached answer lives |

### 5. Start Redis

The API also works **without** Redis (it then reads the file every time), but to use the cache Redis must run. Pick one way:

- **Docker** (any system):

  ```bash
  docker run -d --name task-redis -p 6379:6379 redis:7
  ```

  Stop it with `docker stop task-redis`, start it again with `docker start task-redis`.
- **Linux / WSL**: `sudo apt install redis-server`, then `sudo service redis-server start`.
- **macOS**: `brew install redis`, then `brew services start redis`.
- **Windows without Docker or WSL**: Redis has no official Windows build. Use [Memurai](https://www.memurai.com/) (a Redis-compatible server for Windows) or run Redis inside WSL.

Check that Redis answers:

```bash
redis-cli ping
# PONG
```

### 6. Run the project

```bash
npm run dev
```

You should see:

```
Server running on port 3000
Redis connected, cache is on
```

If Redis is not running you see `Redis is not available (...). The API works without cache.` and the API still works.

### Other commands

```bash
npm run typecheck
```

Checks the TypeScript code for errors without running it.

```bash
npm test
```

Builds the project and runs the tests in `tests/`. The tests use a temporary copy of the data file, so your `data/tasks.json` is not changed.

- `api.test.js`: the API itself (CRUD, validation, pagination, parallel writes)
- `redis-down.test.js`: the API still works when Redis is not running
- `redis-cache.test.js`: cache hit / miss, TTL expiry and invalidation. **It needs a running Redis**; without Redis these tests are shown as *skipped*.

### How the file is saved safely

- Create, update and delete run **one after another** (a small queue in `src/utils/file.utils.ts`), so two requests at the same time can not overwrite each other.
- The file is written to `tasks.json.tmp` first and then renamed, so `tasks.json` is never left half written.

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Check that the server is running |
| GET | `/api/tasks` | Get all tasks (with filter, search, sort, pagination) |
| GET | `/api/tasks/stats` | Get task statistics |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/status` | Update only the status |
| DELETE | `/api/tasks/:id` | Delete a task |

### Task fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `title` | string | Yes (on create) | 1 to 120 characters |
| `description` | string | No | Maximum 1000 characters |
| `status` | string | No | `pending`, `in-progress` or `completed` (default `pending`) |
| `priority` | string | No | `low`, `medium` or `high` (default `medium`) |
| `dueDate` | string | No | Format `YYYY-MM-DD`, for example `2026-12-31` (send `null` on update to remove it) |

The server also adds `id`, `createdAt` and `updatedAt` automatically.

### Query parameters for `GET /api/tasks`

| Parameter | Description | Example |
| --- | --- | --- |
| `status` | Filter by status | `?status=pending` |
| `priority` | Filter by priority | `?priority=high` |
| `search` | Search in title and description | `?search=express` |
| `sortBy` | `createdAt`, `dueDate`, `priority` or `title` (default `createdAt`) | `?sortBy=priority` |
| `order` | `asc` or `desc` (default `desc`) | `?order=asc` |
| `page` | Page number (default 1, values below 1 become 1) | `?page=2` |
| `limit` | Tasks per page (default 10, maximum 100) | `?limit=5` |

You can combine them:

```
GET /api/tasks?status=pending&sortBy=priority&order=asc&page=1&limit=5
```

## Redis Cache

### Why a cache?

Reading and filtering the whole `tasks.json` file on every `GET` is slow when the file is big. Redis keeps answers in memory, so the same `GET` can be answered without touching the file.

### Pattern: cache-aside

```
GET request
   │
   ▼
Is the answer in Redis? ── yes (HIT) ──► send it
   │ no (MISS)
   ▼
read tasks.json, filter, sort, paginate
   │
   ▼
save the answer in Redis with a TTL ──► send it
```

```
POST / PUT / PATCH / DELETE
   │
   ▼
write tasks.json ──► delete all "tasks:*" keys in Redis ──► send the answer
```

### What is cached

| Endpoint | Redis key | Example |
| --- | --- | --- |
| `GET /api/tasks` | `tasks:list:<query as JSON>` | `tasks:list:{"status":"pending","priority":null,"search":null,"sortBy":"createdAt","order":"desc","page":1,"limit":10}` |
| `GET /api/tasks/:id` | `tasks:id:<id>` | `tasks:id:7acfaae2-ea93-481a-befd-f999de9085de` |
| `GET /api/tasks/stats` | `tasks:stats` | `tasks:stats` |

- Every key starts with `tasks:`, so all task keys can be found together.
- The value is the JSON answer, saved with `SET key value EX <CACHE_TTL_SECONDS>`.
- A wrong id (404) is **not** cached.

### How old data is avoided

1. **Invalidation**: after every create, update, status change and delete, the app deletes all `tasks:*` keys (with `SCAN` + `DEL`; `SCAN` does not block Redis like `KEYS` does). The next `GET` reads the file again.
2. **TTL**: every key is deleted by Redis after `CACHE_TTL_SECONDS`, even if something went wrong.
3. **Reconnect**: when Redis connects (or comes back after being down), the app first deletes all `tasks:*` keys, because tasks may have changed while Redis was down.

### When Redis is down

- The server starts anyway; Redis connects in the background and tries again every few seconds.
- Every cache function first checks `redisClient.isReady`. If Redis is not ready, it returns at once and the API reads the file.
- `disableOfflineQueue: true` makes Redis commands fail at once instead of waiting, so a request never hangs.
- `GET /health` shows `"cache": "redis connected"` or `"cache": "redis not connected"`.

### Check the cache yourself

Start Redis and the API with `NODE_ENV=development`, then:

```bash
curl http://localhost:3000/api/tasks/stats   # console: [cache] MISS tasks:stats
curl http://localhost:3000/api/tasks/stats   # console: [cache] HIT  tasks:stats
```

Look inside Redis:

```bash
redis-cli --scan --pattern "tasks:*"   # all cached keys
redis-cli TTL tasks:stats              # seconds left, for example 57
redis-cli GET tasks:stats              # the cached JSON
```

**TTL expiry**: wait `CACHE_TTL_SECONDS`, then `redis-cli EXISTS tasks:stats` returns `0`, and the next `GET` prints `MISS` again.

**Invalidation**: create a task, then check again:

```bash
curl -X POST http://localhost:3000/api/tasks -H "Content-Type: application/json" -d '{"title":"New task"}'
# console: [cache] CLEAR tasks:*
redis-cli --scan --pattern "tasks:*"   # empty
```

**Redis down**: stop Redis (`docker stop task-redis`). The API keeps answering, `/health` shows `redis not connected`. Start Redis again and it reconnects by itself.

### Limits of this cache

- It is built for **one** server process. With many servers each one still clears the shared Redis, so this part works, but the file storage itself is not made for many servers.
- A `GET` that started reading the file just before a write can still save the old answer after the write cleared the cache. The TTL makes sure this old answer lives at most `CACHE_TTL_SECONDS`. Keep the TTL short.
- Every write clears **all** task keys. That is simple and safe, but a real big app would clear only the keys that changed.

## Examples

### Create a task

```
POST /api/tasks
Content-Type: application/json

{
  "title": "Learn Express",
  "description": "Finish the routing chapter",
  "priority": "high",
  "dueDate": "2026-12-31"
}
```

Response (status 201):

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

### Update only the status

```
PATCH /api/tasks/ba7ac546-194a-4220-8ac1-254580d242b4/status
Content-Type: application/json

{
  "status": "completed"
}
```

### Get statistics

```
GET /api/tasks/stats
```

```json
{
  "success": true,
  "data": {
    "total": 2,
    "byStatus": { "pending": 1, "in-progress": 0, "completed": 1 },
    "byPriority": { "low": 1, "medium": 0, "high": 1 }
  }
}
```

### Test with PowerShell

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/tasks -ContentType "application/json" -Body '{"title":"Learn Express","priority":"high"}'
```

### Test with curl

```bash
curl -X POST http://localhost:3000/api/tasks -H "Content-Type: application/json" -d '{"title":"Learn Express","priority":"high"}'
```

## Response Format

Every response has a `success` field.

Success:

```json
{
  "success": true,
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Title is required"
}
```

| Status code | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Task created |
| 400 | Invalid input or invalid JSON body |
| 404 | Task or route not found |
| 500 | Server error |

## Validation Rules

- `POST /api/tasks`: `title` is required
- `PUT /api/tasks/:id`: send at least one field
- `PATCH /api/tasks/:id/status`: `status` is required
- `title` must be a non-empty text with a maximum of 120 characters
- `description` must be a text with a maximum of 1000 characters
- `status` must be `pending`, `in-progress` or `completed`
- `priority` must be `low`, `medium` or `high`
- `dueDate` must be a real date in the format `YYYY-MM-DD`

## Author

Obada Joba
