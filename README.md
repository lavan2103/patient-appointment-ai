# Patient Appointment AI

Full-stack demo app for managing patient appointments with a local, deterministic risk classifier.

This repository contains two top-level folders: `server/` (Express API) and `client/` (Vite + React frontend).

Local development

1) Clone the repo and create a `.env` file from `.env.example` in the project root:

```powershell
copy .env.example .env
```

2) Start the backend

```powershell
cd server
npm install
npm run dev
# Backend: http://localhost:4000
```

3) Start the frontend

```powershell
cd client
npm install
npm run dev
# Frontend: http://localhost:5173
```

Environment variables

- `PORT` — port the backend will listen on (default in `.env.example` is `4000`).
- `DB_PATH` — path to the SQLite file used for persistence (default `./data/appointments.sqlite`).

Security and repository notes

- Do NOT commit real secrets or credentials. `.env` is in `.gitignore`.
- The repository ignores `node_modules/`, build artifacts, and `data/` by default.

Testing

- API smoke tests: run `node server/tests/run_api_tests.js` from the project root.
- Accessibility (axe) test: run `node server/tests/run_a11y.js`.
- End-to-end (Playwright) tests: run `node server/tests/run_e2e.js`.

If you plan to deploy to GitHub, create a repository and push the project to the `main` branch. See contribution notes in this README.