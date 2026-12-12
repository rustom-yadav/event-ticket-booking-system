# Event Ticket Booking System

A full-stack Event Ticket Booking System built following Test-Driven Development (Red-Green-Refactor) in a `pnpm` monorepo. It combines a TypeScript/Express/MongoDB REST API (`backend/`) with a React/TypeScript/Tailwind CSS single-page application (`frontend/`).

## Project Overview

### What It Does

- **Authentication & Roles**: Users register and sign in with JWT authentication (`bcrypt` password hashes, `user` and `admin` roles, seeded admin account). Protected routes require a valid Bearer token; the client clears expired/rejected sessions on `401`.
- **Upcoming Events & Search**: Authenticated users browse upcoming events sorted soonest first (`GET /api/events`) and filter (`GET /api/events/search`) by `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), UTC date range (`from`, `to`), and price range (`minPrice`, `maxPrice`).
- **Booking & Concurrency Rules**:
  - `eventCode` is normalized (trimmed, uppercase) and enforced unique via a MongoDB unique index.
  - Bookings require a whole number of at least 1 ticket, reject events that have already started (`dateTime <= now`), and decrement `seatsAvailable` with one atomic conditional Mongoose update so concurrent bookings cannot oversell seats.
  - Each booking stores `totalPrice` (`ticketPrice * tickets` at booking time), `bookedAt`, and `status` (`confirmed` or `cancelled`).
- **My Bookings & Cancellation**: Users view their own bookings newest first (showing `Event removed` when an event has been deleted) and can cancel only their own confirmed future bookings, returning tickets atomically to `seatsAvailable`.
- **Admin Management**: Admins can create events, update details without altering `seatsAvailable`, delete events with confirmation, and atomically add seats (`POST /api/events/:id/add-seats`).

### Tech Stack

| Area     | Stack                                                                                                    |
| -------- | -------------------------------------------------------------------------------------------------------- |
| Backend  | Node.js (`>=20`), TypeScript, Express 5, Mongoose 9, MongoDB, Zod 4, bcrypt, jsonwebtoken, CORS          |
| Frontend | React 19, TypeScript (strict), Vite 8, React Router 7, Tailwind CSS 4, Fontsource (`Fraunces`, `Outfit`) |
| Testing  | Vitest 5, Supertest 7, `mongodb-memory-server` 12, React Testing Library 16, jsdom                       |
| Tooling  | `pnpm` workspaces (`pnpm@12.23.0`), ESLint 10, `typescript-eslint`, Prettier 3                           |

### Repository Layout

- `backend/` — Express API, Mongoose models, admin seed script, and integration tests ([setup guide](backend/README.md))
- `frontend/` — React SPA and component tests ([setup guide](frontend/README.md))
- `docs/` — Engineering conventions ([conventions.md](docs/conventions.md)) and milestone task breakdowns ([01-backend.md](docs/milestones/01-backend.md), [02-frontend.md](docs/milestones/02-frontend.md))
- `prompts/` — Unedited AI session transcripts (redacted only for credentials, personal details, and local paths)

---

## Local Setup

Detailed environment variables, Docker/Atlas MongoDB setup, scripts, and troubleshooting are documented in each package's README rather than duplicated here.

1. Install workspace dependencies from the repository root (`pnpm install`).
2. Follow the **[Backend setup guide](backend/README.md)** to start MongoDB, create `backend/.env`, seed the admin user, and start the API server.
3. Follow the **[Frontend setup guide](frontend/README.md)** to configure `frontend/.env` and start the React app.
4. Once MongoDB and both `.env` files are ready, you can run `pnpm start` from the root to execute `pnpm install`, `pnpm seed`, and `pnpm dev` in one command (or run `pnpm seed`, `pnpm dev`, `pnpm dev:backend`, and `pnpm dev:frontend` individually), and `pnpm lint` / `pnpm format:check` for workspace checks.

---

## Screenshots

> Live screenshots will be embedded here once MongoDB, the backend API, and the frontend dev server are started locally:
>
> - Sign in & registration screens
> - Upcoming events dashboard with search/filter controls and ticket booking
> - My Bookings page showing confirmed/cancelled bookings and cancellation
> - Admin views: New Event, Edit Event, Delete confirmation, and Add Seats

---

## Test Report

The full test suite results (33 test files, 140 tests passing across backend and frontend, plus lint, Prettier, and production builds) are recorded in **[TEST_REPORT.md](TEST_REPORT.md)**.

---

## My AI Usage

All AI session histories used during planning, implementation, and documentation are preserved in `prompts/` (redacted only for credentials, personal information, and local file paths).

### AI Tools Used

- **Cursor (`Grok Build` / `Cursor Grok`)** — used in Sessions 1, 2, and 3 for requirements analysis, project documentation, all of Milestone 1 (backend), and Milestone 2 Tasks 01–10 plus the start of Task 11.
- **Google Antigravity (`Gemini`)** — used in Session 4 after hitting the Cursor usage limit to complete Milestone 2 (Tasks 11–12), stabilize a test timing race, verify the full suite, save/redact Session 3 & 4 transcripts, and finish the setup/project documentation.

### How AI Was Used

1. **Planning & Specifications ([session-1-project-setup-and-documentation.cursor.jsonl](prompts/session-1-project-setup-and-documentation.cursor.jsonl))**:
   - Converted the assessment PDF into `AGENTS.md`, `docs/conventions.md`, and step-by-step TDD task specifications in [01-backend.md](docs/milestones/01-backend.md) and [02-frontend.md](docs/milestones/02-frontend.md) before writing application code.
2. **Backend TDD Implementation ([session-2-milestone-1-implementation.cursor.jsonl](prompts/session-2-milestone-1-implementation.cursor.jsonl))**:
   - Bootstrapped the TypeScript/Express/Vitest/Supertest workspace and root ESLint/Prettier setup.
   - Implemented Tasks 01–19 sequentially in Red-Green-Refactor commits (`test(backend)` -> `feat(backend)` -> `docs: close`), including atomic conditional Mongoose updates and unique indexes, and wrote [backend/README.md](backend/README.md).
3. **Frontend TDD Implementation ([session-3-milestone-2-implementation.cursor.md](prompts/session-3-milestone-2-implementation.cursor.md) & [session-4-milestone-2-implementation.antigravity.jsonl](prompts/session-4-milestone-2-implementation.antigravity.jsonl))**:
   - Cursor built the React/Vite/Tailwind shell and Tasks 01–10, plus Task 11's failing tests and draft delete changes.
   - Antigravity resumed at Task 11, completed Tasks 11–12 via Red-Green-Refactor commits, resolved a React Router transition race in `frontend/test/session.test.tsx`, ran full backend and frontend verification, saved the Session 3 & 4 transcripts in `prompts/`, and wrote [frontend/README.md](frontend/README.md) and this root `README.md`.

### Reflection on AI Impact

- **Upfront documentation prevented scope creep**: Defining exact API contracts, error messages, UTC time conventions, and milestone boundaries in Session 1 kept both AI tools aligned and avoided hallucinated routes or inconsistent shapes.
- **TDD + small commits kept quality high**: Writing failing tests first and separating `test`, `feat`, and `refactor` commits made every AI change easy to audit and verified critical rules (atomic seat updates, `401` redirects, and base64url JWT role decoding).
- **Clean cross-tool handoff, human verification still essential**: Because task statuses and commit conventions were explicitly recorded in git and `docs/`, switching from Cursor to Antigravity mid-milestone worked seamlessly. Running end-to-end checks still caught real-world details—Prettier formatting drift, Windows TLS proxy configuration for Git, parallel `mongodb-memory-server` contention, and a React Router transition race in `session.test.tsx`—confirming that AI accelerates delivery best when paired with disciplined verification.
