# Frontend setup

This guide runs the React single-page application on your machine. Run every `pnpm` command from the repository root. pnpm runs the script inside `frontend/`, and Vite reads `frontend/.env`.

## Install

You need:

- Node.js 20 or newer (matching the root `engines` requirement).
- pnpm 12. This repo pins `pnpm@12.23.0`.
- The backend API running locally or reachable over HTTP. See [the backend setup guide](../backend/README.md) to start MongoDB and the API server first.

From the repository root:

```bash
pnpm install
```

## Create the env file

Copy the example file:

```powershell
Copy-Item frontend\.env.example frontend\.env
```

On macOS or Linux:

```bash
cp frontend/.env.example frontend/.env
```

Keep local overrides in `frontend/.env` only. That file stays out of git. `frontend/.env.example` is the committed sample.

| Variable       | Default / Example       | What to put                                                                                                  |
| -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL` | `http://localhost:4000` | Base URL of the backend Express API, with no trailing slash. If unset, the app uses `http://localhost:4000`. |

A standard local setup looks like this:

```env
VITE_API_URL=http://localhost:4000
```

Change `VITE_API_URL` only if the backend runs on another port or host, and restart Vite after editing `.env`.

## Run the app

Development server with hot reload:

```bash
pnpm --filter frontend dev
```

With Vite defaults, the app is served at `http://localhost:5173`. Make sure `CLIENT_ORIGIN` in `backend/.env` matches `http://localhost:5173` (no trailing slash).

Production build and local preview:

```bash
pnpm --filter frontend build
pnpm --filter frontend preview
```

`build` outputs the production bundle to `frontend/dist/`. `dist/` is not committed. `preview` serves that built bundle locally (by default on `http://localhost:4173`, so update `CLIENT_ORIGIN` in `backend/.env` if testing preview against the local backend).

## Screens and roles

- Public routes: `/login` (Sign in) and `/register` (Create account).
- Logged-in routes: `/` (upcoming events, search/filter, and ticket booking) and `/bookings` (my bookings and cancellation).
- Admin routes and controls: `/admin/events/new`, `/admin/events/:id/edit`, and `Edit`, `Delete`, and `Add seats` controls on event cards.

The app stores the JWT in `localStorage` under `token` and reads the `role` claim (`user` or `admin`) from the token payload. To sign in as an admin, use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` seeded in [the backend setup guide](../backend/README.md).

## Tests and checks

Frontend unit and component tests mock `fetch` and run in `jsdom`; they do not require a running backend or database.

```bash
pnpm --filter frontend test
```

From the repository root, run workspace checks across both packages:

```bash
pnpm lint
pnpm format:check
```

## If something fails

- Network or CORS errors on sign-in or event requests: verify the backend server is running at `VITE_API_URL` (`http://localhost:4000` by default) and that `CLIENT_ORIGIN` in `backend/.env` matches the exact origin in your browser address bar.
- Immediately sent back to `/login`: any non-login `401` response clears `token` from `localStorage` and redirects to `/login`. Sign in again, or check that the backend did not restart with a different `JWT_SECRET`.
- Admin actions (`New event`, `Edit`, `Delete`, `Add seats`) do not appear: you are signed in with role `user`. Sign out and sign in with the seeded admin account from `backend/.env`.
- Env changes did not take effect: stop and restart `pnpm --filter frontend dev` (or re-run `pnpm --filter frontend build`) after updating `frontend/.env`.
