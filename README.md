# TaskFlow

TaskFlow is a full-stack MERN task management application that helps individual users organize, track, and complete their tasks. Users can create an account, sign in securely, and manage a private task list with priorities, statuses, descriptions, due dates, search, and filters.

## Problem Statement

Managing personal tasks across scattered notes and spreadsheets makes it easy to lose track of deadlines and progress. TaskFlow provides a focused web application where each user has a secure account and a private workspace to create, update, filter, and complete tasks. Every task is scoped to the authenticated user so one account cannot view or modify another user's tasks.

## Features

- User registration and login with email and password
- Password hashing with bcrypt before storage
- JWT-based authentication with protected API routes
- Per-user task isolation on every task operation
- Create, view, update, and delete tasks
- Task fields: title, description, priority (`Low`, `Medium`, `High`), status (`Pending`, `In Progress`, `Completed`), and optional due date
- Search tasks by title or description
- Filter tasks by status and priority
- Status summary counts and completion progress
- Overdue task indicator
- Responsive dashboard UI with a task form modal
- Client-side route protection and automatic redirect on expired/invalid sessions
- Automated backend integration tests and frontend component/page tests

## Technologies Used

### Backend

- Node.js
- Express.js 5
- MongoDB Atlas with Mongoose
- JSON Web Tokens (`jsonwebtoken`)
- `bcryptjs` for password hashing
- `dotenv` for environment configuration
- `cors`
- Node.js built-in test runner (`node:test`) with native `fetch`

### Frontend

- React 19
- Vite
- React Router
- Axios
- Lucide React icons
- CSS
- Vitest, jsdom, and Testing Library for tests
- ESLint for linting

## Project Architecture

TaskFlow is split into a `client` React single-page application and a `server` Express REST API.

```text
TaskFlow/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── TaskCard.jsx
│   │   │   ├── TaskCard.test.jsx
│   │   │   ├── TaskForm.jsx
│   │   │   └── TaskForm.test.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Dashboard.test.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Login.test.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Register.test.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── test/
│   │   │   └── setup.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── taskRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

### Request Flow

1. The React client calls the Express API through the Axios instance in `client/src/services/api.js`.
2. The Axios request interceptor attaches `Authorization: Bearer <token>` from `localStorage` when a token exists.
3. Express validates JSON and routes requests to `/api/auth` or `/api/tasks`.
4. Auth controllers hash passwords on registration, verify passwords on login, and sign JWTs with the payload `{ userId }`.
5. `authMiddleware` verifies the JWT and sets `req.user = { id: decoded.userId }`.
6. Task controllers query Mongoose using both the task ID and `req.user.id`, ensuring users can only access their own tasks.
7. React Router protects the dashboard route and redirects unauthenticated users to `/login`.

### Data Models

- **User**: `name`, `email` (unique, normalized lowercase), `password` (bcrypt hash), `createdAt`
- **Task**: `title`, `description`, `priority`, `status`, `dueDate`, `user` (ObjectId reference to `User`), `createdAt`, `updatedAt`

## Installation and Setup

### Prerequisites

- Node.js 20.19+ recommended (verified during development on Node.js 24)
- npm
- A MongoDB Atlas cluster and database user, or another reachable MongoDB connection string
- Git

### 1. Clone the repository

```bash
git clone <repository-url>
cd TaskFlow
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Create the backend environment file

Create `server/.env` from `server/.env.example` and fill in your own values:

```bash
cd server
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Then edit `server/.env` using the placeholders described below.

### 4. Install frontend dependencies

```bash
cd ../client
npm install
```

## Environment Variables

Never commit `.env` files or real credentials. Use placeholders only in documentation and examples.

### Backend (`server/.env`)

| Variable | Required | Description | Placeholder example |
| --- | --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB Atlas connection string (or other MongoDB URI) | `mongodb+srv://<username>:<password>@<cluster-host>/<database-name>?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Long random secret used to sign and verify JWTs | `<long-random-secret>` |
| `PORT` | No | Express server port (defaults to `5000`) | `5000` |

### Frontend (`client/.env`, optional)

| Variable | Required | Description | Placeholder example |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | Base URL for the backend API. Defaults to `http://localhost:5000/api` | `http://localhost:5000/api` |

The repository `.gitignore` excludes `.env` and `.env.*` files while allowing `.env.example`.

## Running the Application

### Start the backend

```bash
cd server
npm run dev
```

Or run without file watching:

```bash
cd server
npm start
```

The API runs at `http://localhost:5000` by default. Verify it with:

```bash
curl http://localhost:5000/api/health
```

Expected response:

```json
{ "status": "ok", "message": "Server is running" }
```

### Start the frontend

Open a second terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173`. The backend CORS configuration currently allows `http://localhost:5173`; keep the frontend on that origin during local development or update the CORS origin in `server/server.js`.

### Production build preview

```bash
cd client
npm run build
npm run preview
```

This project does not include deployment configuration for hosting the client and server.

## Running Tests and Checks

### Backend tests

```bash
cd server
npm test
```

The backend test suite uses `server/.env` and MongoDB Atlas. It creates temporary users/tasks matching `taskflow.test.*` and removes them during teardown. A network connection to the configured database and valid `MONGO_URI` and `JWT_SECRET` values are required. Consider pointing tests at a dedicated test database.

### Frontend tests

```bash
cd client
npm test
```

Frontend tests use Vitest, jsdom, and Testing Library with mocked API service calls.

### Frontend lint

```bash
cd client
npm run lint
```

### Frontend production build

```bash
cd client
npm run build
```

## API Documentation

Base URL (local): `http://localhost:5000/api`

Protected routes require the header:

```http
Authorization: Bearer <jwt-token>
```

Error responses use JSON in the form:

```json
{ "message": "Error description" }
```

Task validation errors may also include an `errors` array.

### Health

#### `GET /api/health`

Returns server status.

- Success: `200 OK`

```json
{ "status": "ok", "message": "Server is running" }
```

### Authentication

#### `POST /api/auth/register`

Creates a new user account and returns a JWT.

Request body:

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "your-password"
}
```

Validation rules: `name` is a string between 2 and 50 characters; `email` must be a valid email address; `password` must be at least 6 characters.

- Success: `201 Created`

```json
{ "message": "User registered successfully", "token": "<jwt-token>" }
```

- Errors: `400` validation error, `409` email already exists, `500` server error

#### `POST /api/auth/login`

Authenticates an existing user and returns a JWT.

Request body:

```json
{
  "email": "jane@example.com",
  "password": "your-password"
}
```

- Success: `200 OK`

```json
{ "message": "Login successful", "token": "<jwt-token>" }
```

- Errors: `400` missing/invalid input, `401` invalid credentials, `500` server error

JWT tokens expire after 1 hour and contain the payload `{ "userId": "<user-id>" }`.

### Tasks

All task routes require a valid JWT. Tasks are always scoped to the authenticated user.

#### `GET /api/tasks`

Returns all tasks belonging to the authenticated user, sorted by newest first.

- Success: `200 OK` with an array of task objects
- Errors: `401` missing/invalid token, `500` server error

#### `POST /api/tasks`

Creates a task for the authenticated user.

Request body:

```json
{
  "title": "Finish project report",
  "description": "Prepare the quarterly summary",
  "priority": "High",
  "status": "Pending",
  "dueDate": "2026-12-31"
}
```

- `title` (required, non-empty string)
- `description` (optional string)
- `priority` (optional: `Low`, `Medium`, `High`; default `Medium`)
- `status` (optional: `Pending`, `In Progress`, `Completed`; default `Pending`)
- `dueDate` (optional valid date string or `null`)

- Success: `201 Created` with the created task
- Errors: `400` validation error, `401` unauthorized, `500` server error

#### `GET /api/tasks/:id`

Returns one task owned by the authenticated user.

- Success: `200 OK` with the task
- Errors: `401` unauthorized, `404` task not found or not owned by the user, `500` server error

#### `PUT /api/tasks/:id`

Updates one task owned by the authenticated user. All fields are optional, but provided fields must be valid.

Request body example:

```json
{
  "status": "Completed",
  "priority": "Low"
}
```

- Success: `200 OK` with the updated task
- Errors: `400` validation error, `401` unauthorized, `404` task not found or not owned by the user, `500` server error

#### `DELETE /api/tasks/:id`

Deletes one task owned by the authenticated user.

- Success: `200 OK`

```json
{ "message": "Task deleted successfully" }
```

- Errors: `401` unauthorized, `404` task not found or not owned by the user, `500` server error

### Unknown API routes

- `404 Not Found`: `{ "message": "Route not found" }`
- Malformed JSON body: `400 Bad Request`: `{ "message": "Invalid JSON body" }`

## Screenshots

### Login

![TaskFlow login page](screenshots/login.png)

### Register

![TaskFlow registration page](screenshots/register.png)

### Dashboard

![TaskFlow task dashboard](screenshots/dashboard.png)

### Create Task

![TaskFlow create task modal](screenshots/create-task.png)

### Task Status

![TaskFlow task status view](screenshots/task-status.png)

## Known Limitations

- JWTs are stored in `localStorage`, which is readable by JavaScript. For production hardening, consider secure `httpOnly` cookies and a Content Security Policy.
- There is no refresh-token flow, server-side token revocation, or server-side logout. Tokens expire after 1 hour, and logout clears the token on the client only.
- No password reset, email verification, or multi-factor authentication.
- No rate limiting, account lockout, or security-header middleware such as Helmet.
- CORS allows only `http://localhost:5173` in `server/server.js`; update this for any deployed frontend origin.
- The server does not fail fast at startup if `JWT_SECRET` is missing; authentication endpoints will fail until it is configured.
- Task management is individual; there is no team collaboration, sharing, pagination, sorting controls, or file attachments.
- Backend tests run against the configured MongoDB database rather than an isolated in-memory test database and require network access to Atlas.
- Frontend tests mock the API service; there is no automated browser E2E suite or CI pipeline configured.
- No deployment configuration, Docker setup, or hosting instructions are included.
- Unused template assets (`client/src/assets/hero.png`, `react.svg`, `vite.svg`, and `client/public/icons.svg`) can be removed before submission if not needed.

## AI-Assisted Development Disclosure

This project was developed with AI-assisted coding support during different stages of development. AI assistance was used for initial project setup, implementation, debugging, testing, and documentation. All generated changes were reviewed and the application was tested before submission. The project owner is responsible for understanding and explaining the final implementation.

## Code0 Development Activities

The following early-stage development activities were completed using the Frigga Code0 VS Code extension. Code0 assisted with these initial setup and foundational tasks only; it did not complete the entire application. Later implementation, debugging, testing, integration, and documentation work was done separately and is not attributed to Code0 in this section.

### 1. Repository Inspection

- **Task performed:** Inspected the existing project structure and identified incomplete frontend and backend files.
- **How Code0 assisted:** Helped review the client/server layout and locate empty or incomplete files that needed work.
- **What I independently checked or verified:** I reviewed the identified files against the repository structure and confirmed which frontend and backend files were incomplete.
- **Outcome:** Established a clear view of the existing foundation and the incomplete files to address.

### 2. Frontend Setup

- **Task performed:** Created the initial TaskFlow welcome page and replaced the default Vite template styling.
- **How Code0 assisted:** Helped draft the initial welcome page content and update the default Vite template styles for TaskFlow.
- **What I independently checked or verified:** I reviewed the updated page and styles in the client source to confirm the TaskFlow content and styling replaced the default template presentation.
- **Outcome:** An initial TaskFlow welcome page and custom styling were in place as the starting point for the frontend.

### 3. Backend Configuration

- **Task performed:** Updated the server package scripts and created the `.env.example` configuration template.
- **How Code0 assisted:** Helped edit the server package scripts and create `.env.example` with placeholder environment variable entries.
- **What I independently checked or verified:** I reviewed the updated scripts and confirmed the example environment file contained placeholders rather than real credentials.
- **Outcome:** The backend had updated package scripts and a safe configuration template for local setup.

### 4. Database Models

- **Task performed:** Created the MongoDB User and Task models with schema validations.
- **How Code0 assisted:** Helped define the initial Mongoose schemas for users and tasks, including required fields, field constraints, and validation rules.
- **What I independently checked or verified:** I reviewed the model definitions to confirm the user and task fields, validations, and task-to-user reference matched the intended data structure.
- **Outcome:** Initial User and Task models were in place for the application's data layer.

### 5. Initial Authentication Implementation

- **Task performed:** Worked on the registration and login controllers and authentication routes.
- **How Code0 assisted:** Helped draft the initial registration and login controller logic and define the authentication route handlers.
- **What I independently checked or verified:** I reviewed the controller and route files to confirm the registration and login handlers were defined and connected to the auth routes.
- **Outcome:** Initial authentication controller and route structure was created as a foundation for later authentication work.
