# TaskFlow Client

React + Vite frontend for TaskFlow.

See the [root README](../README.md) for the project overview, architecture, environment variables, API documentation, and backend setup.

## Local Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` by default. Ensure the backend is running at `http://localhost:5000` or set `VITE_API_URL` in an optional `client/.env` file:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

## Scripts

- `npm run dev` — start the Vite development server
- `npm test` — run Vitest tests
- `npm run lint` — run ESLint
- `npm run build` — create a production build
- `npm run preview` — preview the production build
