# Backend milestone

Build the API in `backend/`. The task loop is in [AGENTS.md](../../AGENTS.md). Commits and test order are in [conventions.md](../conventions.md).

The active task is the first one whose status is `open`. Start it only when the developer tells you to. Do that task and nothing after it.

Each behavior below is its own test. A task's tests go in one `test(backend)` commit, then the code that makes them pass goes in one `feat(backend)` commit, then a `refactor(backend)` commit only if the green code needs it. Every commit waits for the developer's review.

## Decisions

Use these choices. Do not swap them for another library or another response shape.

- TypeScript strict, Express, Mongoose, Zod, Vitest, Supertest, bcrypt, and jsonwebtoken.
- The app connects to MongoDB with `MONGODB_URI`. Tests start `mongodb-memory-server`, which runs a real MongoDB process, and point that URI at it. Clear users, events, and bookings before each test.
- `src/app.ts` exports the Express app and does not listen. `src/server.ts` connects and listens.
- Config comes from the environment. Commit `.env.example`. Keep `.env` uncommitted.
- JSON errors are `{ "message": "..." }`. No stack trace in the response.
- JSON ids are strings named `id`.
- A protected route requires `Authorization: Bearer <token>`. A missing or invalid token is `401` with `"Authentication required"`.
- A normal user's role is `user`. An admin's role is `admin`. An admin-only route returns `403` with `"Admin access required"` for a valid non-admin token.
- Passwords are hashed with bcrypt. Responses never include a password or a hash.
- The JWT payload is `userId` and `role`. Secret and expiry come from `JWT_SECRET` and `JWT_EXPIRES_IN`.
- Dates in JSON are ISO 8601 strings. Tests that depend on the current time freeze the clock.
- A failed write leaves stored documents unchanged.
- Do not add routes, fields, or features that this file does not list.

`.env.example`:

```
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/event-tickets
JWT_SECRET=replace-me
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-now
```

Scripts, run with `pnpm --filter backend <script>`:

- `dev` — watch `src/server.ts`
- `build` — compile TypeScript
- `start` — run the compiled server
- `test` — Vitest once
- `seed` — create the admin described in task 04

### Auth

| Method and path | Who | Success |
| --- | --- | --- |
| `POST /api/auth/register` | Public | `201` |
| `POST /api/auth/login` | Public | `200` `{ "token": "..." }` |

Register body is `{ "name", "email", "password" }`. The response is `{ "id", "name", "email", "role" }` and the role is `user`.

### Events

| Method and path | Who | Success |
| --- | --- | --- |
| `POST /api/events` | Admin | `201` the event |
| `GET /api/events` | Any logged-in user | `200` upcoming events, soonest first |
| `GET /api/events/search` | Any logged-in user | `200` matches, soonest first |
| `PUT /api/events/:id` | Admin | `200` the event |
| `DELETE /api/events/:id` | Admin | `204` empty body |
| `POST /api/events/:id/book` | Any logged-in user | `201` the booking |
| `POST /api/events/:id/add-seats` | Admin | `200` the event |

An event is `{ "id", "eventCode", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable" }`.

Category is one of `concert`, `conference`, `sports`, `theatre`. `eventCode`, `name`, and `venue` are non-empty strings. `dateTime` is a real date. `ticketPrice` is a number greater than or equal to 0. `seatsAvailable` is a whole number greater than or equal to 0.

Create and update send those fields except `id`. Event codes are unique. A duplicate on create or update is `409` with `"Event code already exists"`, and the update writes nothing.

Search query names are `name`, `venue`, `category`, `from`, `to`, `minPrice`, and `maxPrice`. `name` and `venue` match a case-insensitive part of the field. `category` is exact. `from` and `to` are inclusive. `minPrice` and `maxPrice` are inclusive. With no `from` or `to`, search returns upcoming events only. A provided date bound can include a past event.

Unknown event id is `404` with `"Event not found"`.

### Bookings

| Method and path | Who | Success |
| --- | --- | --- |
| `GET /api/bookings/me` | Any logged-in user | `200` that user's bookings, newest first |
| `POST /api/bookings/:id/cancel` | The user who made it | `200` the booking |

Book body is `{ "tickets": number }`. Add-seats body is `{ "seats": number }`.

A booking is `{ "id", "userId", "eventId", "tickets", "totalPrice", "bookedAt", "status", "event" }`. `totalPrice` is the event's `ticketPrice` at booking time multiplied by `tickets`, and it stays that number if the event price later changes. `status` is `confirmed` or `cancelled`. `event` is `{ "id", "name", "venue", "dateTime" }`, or `null` when that event was deleted.

`tickets` must be a whole number of at least 1, or `400` with `"Tickets must be a whole number of at least 1"`. More tickets than `seatsAvailable` is `400` with `"Not enough seats available"`. A past event is `400` with `"This event has already started"`. A success decreases `seatsAvailable` by `tickets`. Decrease seats only when the stored count is still enough, so two overlapping requests cannot make it negative.

Add-seats adds a whole number of at least 1. Anything else is `400` with `"Seats must be a whole number of at least 1"`.

Cancel is allowed only before the event starts. The same past-event message applies. Another user's booking is `403` with `"You can only cancel your own booking"`. A second cancel is `400` with `"This booking is already cancelled"`. A success sets `cancelled` and adds `tickets` back to `seatsAvailable`. A failed cancel does not change the booking or the seats. Unknown booking id is `404` with `"Booking not found"`.

Deleting an event does not delete its bookings.

## Tasks

### 01 — Backend shell

Status: open

Write one failing test: an unknown route returns `404` and `{ "message": "Not found" }`.

Then add the package scripts, Vitest, Supertest, the app/server split, environment config, the Mongo connection, CORS for `CLIENT_ORIGIN`, and that error body. `.env.example` matches the block above.

### 02 — Register

Status: open

Write these failing tests:

- A valid body returns `201` and `{ "id", "name", "email", "role": "user" }`, with no password field. The stored password is a bcrypt hash.
- A missing name, email, or password returns `400` with `"Name, email, and password are required"` and stores nothing.
- A password shorter than 8 characters returns `400` with `"Password must be at least 8 characters"` and stores nothing.
- An invalid email returns `400` with `"Email is invalid"` and stores nothing.
- A second register with the same email returns `409` with `"Email is already registered"` and does not create another user.

Then implement register.

### 03 — Login

Status: open

Write these failing tests:

- A registered user's email and password return `200` and a token whose payload has that `userId` and `role`.
- A wrong password, or an email that is not registered, returns `401` with `"Invalid email or password"`.

Then implement login.

### 04 — Seed an admin

Status: open

Write these failing tests against the seed function:

- It creates a user with `ADMIN_EMAIL`, a bcrypt hash of `ADMIN_PASSWORD`, and role `admin`.
- Running it again does not create a second user.

Then implement `seed`. The script reads those two environment variables.

### 05 — Require a token

Status: open

Write these failing tests:

- `GET /api/events` with no header returns `401` and `"Authentication required"`.
- The same request with a malformed token, or a token signed with the wrong secret, returns that same status and message.

Then add the auth middleware and mount it on `/api/events` and `/api/bookings`. Do not implement the event list yet. A valid token may still get `404` until a later task adds the route.

### 06 — Create an event

Status: open

Write these failing tests:

- An admin can create an event and gets `201` with the event fields, including a string `id`.
- A normal user gets `403` and `"Admin access required"`. The database stays empty of events.
- A missing field, an unknown category, a bad date, a negative price, or a seats value that is not a whole number of at least 0 returns `400`. The message names the bad field. Nothing is stored.

Then implement create. This task does not cover a duplicate event code.

### 07 — Keep event codes unique

Status: open

Write these failing tests:

- Creating a second event with an existing code returns `409` and `"Event code already exists"`. The first event is unchanged and no second event is stored.
- Updating an event to another event's code returns that same status and message. The event being updated is unchanged.
- Updating an event to keep its own code succeeds.

The update success can be the smallest legal body. The rest of update is task 08. On the duplicate path, write nothing.

### 08 — Update an event

Status: open

Write these failing tests:

- An admin can replace the event fields and gets `200` with the new values.
- A normal user gets `403` and `"Admin access required"`. The event is unchanged.
- An unknown id returns `404` and `"Event not found"`.
- Invalid fields return `400`, name the bad field, and leave the event unchanged.

Then implement update, still rejecting a duplicate code from task 07.

### 09 — Delete an event

Status: open

Write these failing tests:

- An admin gets `204` and the event is gone.
- A normal user gets `403`. The event remains.
- An unknown id returns `404` and `"Event not found"`.

Then implement delete. Leave existing bookings in place.

### 10 — List upcoming events

Status: open

Write these failing tests, with the clock frozen:

- A logged-in user gets `200` and only events whose `dateTime` is after now, soonest first.
- An event at the current time is absent.
- A request without a token still returns `401`.

Then implement the list.

### 11 — Search events

Status: open

Write these failing tests, with the clock frozen:

- `name` and `venue` match part of the text, ignoring case.
- `category` matches only that category.
- `minPrice` and `maxPrice` are inclusive.
- With no `from` or `to`, a past event is absent.
- `from` and `to` are inclusive and can return a past event inside that range.
- Results are soonest first.
- A request without a token returns `401`.

Then implement search. Register this path before any `/:id` route.

### 12 — Book tickets

Status: open

Write one failing test. Freeze the clock on a future event priced at a known amount.

- A logged-in user booking `{ "tickets": 2 }` gets `201` with that user, that event, `tickets` 2, `totalPrice` equal to the price times 2, a `bookedAt` time, status `confirmed`, and the event summary.
- That event's `seatsAvailable` is 2 lower.

Then implement the success path. Decrease seats only when the stored count is still at least `tickets`.

### 13 — Reject a bad ticket count

Status: open

Write these failing tests:

- `0`, a fraction, or a non-number returns `400` and `"Tickets must be a whole number of at least 1"`.
- More tickets than `seatsAvailable` returns `400` and `"Not enough seats available"`.
- An unknown event returns `404` and `"Event not found"`.

Each failure stores no booking and leaves `seatsAvailable` as it was.

### 14 — Reject a past event

Status: open

Write one failing test with the clock frozen after the event:

- Booking returns `400` and `"This event has already started"`.
- No booking is stored and `seatsAvailable` is unchanged.

Then implement that rule.

### 15 — Add seats

Status: open

Write these failing tests:

- An admin sending `{ "seats": 50 }` gets `200` and `seatsAvailable` is 50 higher.
- A normal user gets `403`. The count is unchanged.
- `0`, a fraction, or a missing number returns `400` and `"Seats must be a whole number of at least 1"`. The count is unchanged.
- An unknown event returns `404` and `"Event not found"`.

Then implement add-seats.

### 16 — List my bookings

Status: open

Write these failing tests:

- A user gets only their own bookings, newest first, with `totalPrice`, status, and the event summary.
- Another user's booking is absent.
- After the event is deleted, that booking remains and its `event` is `null`.
- A request without a token returns `401`.

Then implement the list.

### 17 — Cancel a booking

Status: open

Write one failing test with the clock frozen before the event:

- The owner gets `200`, status `cancelled`, and the event's `seatsAvailable` increases by that booking's `tickets`.

Then implement that success path.

### 18 — Reject an illegal cancel

Status: open

Write these failing tests:

- Another logged-in user gets `403` and `"You can only cancel your own booking"`.
- The owner, after the event has started, gets `400` and `"This event has already started"`.
- Cancelling an already cancelled booking gets `400` and `"This booking is already cancelled"`.
- An unknown id returns `404` and `"Booking not found"`.

Each failure leaves the booking status and `seatsAvailable` unchanged. A second cancel must not return the seats twice.

Then implement those rules.
