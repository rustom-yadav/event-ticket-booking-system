# Test Report

Automated test, lint, formatting, and build verification results for the **Event Ticket Booking System** monorepo (**33 test files, 140 tests passing**).

## Summary

| Check                     | Command                                                | Result                             |
| ------------------------- | ------------------------------------------------------ | ---------------------------------- |
| Backend test suite        | `pnpm --filter backend exec vitest run --maxWorkers=1` | **20 test files, 74 tests passed** |
| Frontend test suite       | `pnpm --filter frontend test`                          | **13 test files, 66 tests passed** |
| ESLint                    | `pnpm lint`                                            | Passed (0 errors)                  |
| Prettier format check     | `pnpm format:check`                                    | Passed                             |
| Backend TypeScript build  | `pnpm --filter backend build`                          | Passed (`tsc`)                     |
| Frontend production build | `pnpm --filter frontend build`                         | Passed (`vite build`)              |

> **Note on Windows backend runs**: Backend integration tests start real MongoDB processes via `mongodb-memory-server`. Running Vitest sequentially (`--maxWorkers=1`, duration `72.24s`) prevents parallel `mongod` startups from exceeding `mongodb-memory-server`'s 10-second instance startup timeout on Windows.

---

## Backend Test Suite (20 files, 74 tests)

All backend tests run against `mongodb-memory-server` with Express and Supertest (`backend/vitest.config.ts`).

| Test File                                   | Tests | Status | Scope                                                          |
| ------------------------------------------- | ----- | ------ | -------------------------------------------------------------- |
| `backend/test/runner.test.ts`               | 1     | Passed | Test runner smoke check                                        |
| `backend/test/unknown-route.test.ts`        | 1     | Passed | JSON `404` handling                                            |
| `backend/test/register.test.ts`             | 7     | Passed | Registration validation, bcrypt hashing, unique email `409`    |
| `backend/test/login.test.ts`                | 3     | Passed | JWT issuance (`userId`, `role`) and invalid credential `401`   |
| `backend/test/seed-admin.test.ts`           | 2     | Passed | Admin seeding and idempotency on duplicate email               |
| `backend/test/require-auth.test.ts`         | 3     | Passed | Bearer token enforcement (`401`)                               |
| `backend/test/create-event.test.ts`         | 9     | Passed | Admin event creation, normalization, validation, `403` guard   |
| `backend/test/event-code.test.ts`           | 3     | Passed | Case-insensitive unique `eventCode` on create and update       |
| `backend/test/get-event.test.ts`            | 3     | Passed | Single-event lookup, auth guard, and `404`                     |
| `backend/test/update-event.test.ts`         | 8     | Passed | Detail updates preserving `seatsAvailable`, role/validation    |
| `backend/test/delete-event.test.ts`         | 3     | Passed | Admin deletion, `403` non-admin guard, `404` unknown id        |
| `backend/test/list-events.test.ts`          | 3     | Passed | Upcoming-only events sorted soonest first, auth check          |
| `backend/test/search-events.test.ts`        | 6     | Passed | Name, venue, category, price range, and UTC date range filters |
| `backend/test/book-tickets.test.ts`         | 1     | Passed | Booking creation, price calculation, atomic seat decrement     |
| `backend/test/book-ticket-count.test.ts`    | 5     | Passed | Whole-number validation, oversell prevention, `404` handling   |
| `backend/test/book-past-event.test.ts`      | 2     | Passed | Rejecting bookings at or after event start time                |
| `backend/test/add-seats.test.ts`            | 6     | Passed | Atomic seat increment, admin guard, validation, `404`          |
| `backend/test/list-bookings.test.ts`        | 3     | Passed | User-scoped booking list, newest first, deleted event (`null`) |
| `backend/test/cancel-booking.test.ts`       | 1     | Passed | Owner cancellation returning seats atomically                  |
| `backend/test/cancel-booking-rules.test.ts` | 4     | Passed | Ownership `403`, past-event, double-cancel, and `404` rules    |

---

## Frontend Test Suite (13 files, 66 tests)

All frontend tests run in `jsdom` with Vitest and React Testing Library, mocking `fetch` (`frontend/vite.config.ts`).

| Test File                               | Tests | Status | Scope                                                            |
| --------------------------------------- | ----- | ------ | ---------------------------------------------------------------- |
| `frontend/test/runner.test.ts`          | 1     | Passed | Vitest / jsdom smoke check                                       |
| `frontend/test/login-page.test.tsx`     | 1     | Passed | App shell header and Sign in heading                             |
| `frontend/test/register-page.test.tsx`  | 6     | Passed | Registration validation, `POST /api/auth/register`, `409`        |
| `frontend/test/session.test.tsx`        | 7     | Passed | Login, `401` handling, route guards, base64url role decode       |
| `frontend/test/events-page.test.tsx`    | 6     | Passed | Loading state, UTC `<time>`, formatting, empty/error states      |
| `frontend/test/search-events.test.tsx`  | 6     | Passed | Filter fields, UTC day query params, clear reset, errors         |
| `frontend/test/book-tickets.test.tsx`   | 8     | Passed | Disabled states (`Already started` / `Sold out`), booking flow   |
| `frontend/test/bookings-page.test.tsx`  | 6     | Passed | Bookings fetch, null event fallback, loading/empty/error UI      |
| `frontend/test/cancel-booking.test.tsx` | 4     | Passed | Future confirmed cancel action, status update, error handling    |
| `frontend/test/create-event.test.tsx`   | 5     | Passed | Admin-only `/admin/events/new`, UTC submission, `409` handling   |
| `frontend/test/update-event.test.tsx`   | 5     | Passed | Load stored record, read-only seats, `PUT` without seats, errors |
| `frontend/test/delete-event.test.tsx`   | 5     | Passed | Inline delete confirmation (`Delete` / `Keep`), `204` removal    |
| `frontend/test/add-seats.test.tsx`      | 6     | Passed | Admin-only `Add seats` form, validation, in-place seat update    |
