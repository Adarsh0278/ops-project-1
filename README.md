# Taskboard

A small full-stack todo app for practicing local development, Docker Compose and CI.

## Stack

- React and Vite for the browser interface
- Node.js and Express for the REST API
- PostgreSQL for persistent SQL storage
- Docker Compose for running the app and database
- GitHub Actions for building and testing

## Run with Docker

Install Docker Desktop and make sure it is running. From this directory, run

```powershell
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The API health endpoint is [http://localhost:3000/api/health](http://localhost:3000/api/health).

In another terminal, use `docker compose ps` to see service status and `docker compose logs -f` to follow logs. Press Ctrl+C to stop the foreground log or app command. Run `docker compose down` to remove the containers and network. The named database volume remains available for the next run.

## Run for development

Install Node.js 24 and Docker Desktop. Start only PostgreSQL, then install dependencies and launch the development servers.

```powershell
docker compose up -d db
npm.cmd ci
npm.cmd run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards API requests to the Node.js server on port 3001. Changes to React files and Node.js source reload during development.

The default database connection is `postgres://todo:todo_dev@127.0.0.1:5433/todo`. Compose publishes PostgreSQL on port 5433. To use a different local PostgreSQL instance, set `DATABASE_URL` in your terminal before starting the server. The server creates the `todos` table on startup.

To add example tasks to an empty database, run `npm.cmd run seed -w server` while the database is running. The seed command leaves existing tasks unchanged.

## Commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Run the frontend and API in development mode |
| `npm.cmd test` | Run API tests using an in-memory test repository |
| `npm.cmd run build` | Build the frontend into `client/dist` |
| `npm.cmd start` | Start the API and serve the built frontend if present |
| `docker compose up --build` | Build and run the containerized app and database |
| `docker compose ps` | Show container status |
| `docker compose logs -f` | Follow service logs |
| `docker compose down` | Stop and remove containers while keeping the database volume |

The API requires PostgreSQL when started normally. The automated tests use an in-memory repository and do not require Docker.

## API

| Method | Path | Action |
| --- | --- | --- |
| GET | `/api/health` | Check API and database availability |
| GET | `/api/todos` | List tasks |
| POST | `/api/todos` | Create a task with `{"title":"My task"}` |
| PATCH | `/api/todos/:id` | Update `title` or `completed` |
| DELETE | `/api/todos/:id` | Delete a task |

## Project layout

```text
client/             React interface and Vite configuration
server/src/         Express routes, PostgreSQL queries and startup
server/test/        API tests
Dockerfile          Multi-stage app build
compose.yaml        App and PostgreSQL services
.github/workflows/  CI build and test workflow
```

## Practice exercises

1. Change the page title and rebuild the app image.
2. Create a task, restart the containers and check that it persists.
3. Watch the app and database logs while creating tasks.
4. Add an API test and run `npm.cmd test`.
5. Push the repository to GitHub to run the build and test workflow.
