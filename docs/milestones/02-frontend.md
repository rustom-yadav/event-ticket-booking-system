# Frontend milestone

Build the SPA in `frontend/`. Start this milestone only after every task in [01-backend.md](01-backend.md) is done. The task loop is in [AGENTS.md](../../AGENTS.md). Commits and test order are in [conventions.md](../conventions.md).

The active task is the first one whose status is `open`. Start it only when the developer tells you to. Do that task and nothing after it.

Each behavior below is its own test. From task 02 on, a task's tests go in one `test(frontend)` commit, then the code that makes them pass goes in one `feat(frontend)` commit, then a `refactor(frontend)` commit only if the green code needs it. Task 01 installs the test runner first, so a behavior test is not the first commit. Every commit waits for the developer's review.

The API already exists. Do not add backend routes to make a screen easier. If a screen needs data this file does not name, stop and ask the developer.

## Decisions

Use these choices. Do not swap them for another library or another UI kit.

- Vite, React, TypeScript strict, React Router, and Tailwind CSS. No component library.
- Vitest, React Testing Library, and jsdom. Query by role, label, or text. Tests mock `fetch`. They do not call the running API.
- One `api` module owns the requests. Pages do not call `fetch` themselves.
- `VITE_API_URL` defaults to `http://localhost:4000`. Commit `.env.example` with that value. Keep `.env` uncommitted.
- The client sends `Authorization: Bearer <token>` only when a token is stored. A failure body is `{ "message": "..." }`.
- Login stores the token in `localStorage` under `token`. The UI reads `role` from the middle segment and does not verify the signature. That segment is base64url. Before decoding, replace `-` with `+` and `_` with `/`, then add `=` until the length is a multiple of 4. A stored value that still cannot be read is removed, and the user is treated as logged out. That removal does not call the API.
- `POST /api/auth/login` returning `401` stays on `/login`, shows `Invalid email or password`, and stores no token. This `401` does not redirect.
- Register does not return a token. After a successful register, go to `/login` and show `Account created. Sign in.` Register errors stay on `/register` and show the message.
- A `401` from any other request means the stored token was rejected. Remove the token and go to `/login`. Do not also show that error on the page being left.
- Any other failed request stays on the current page and shows the server message.
- Log out removes the token and goes to `/login`. It does not call the API.
- The edit page loads `GET /api/events/:id` and fills the form from that response. It does not read the event from router state. Seats are text from that response, not an input. Update does not send `seatsAvailable`.
- Show prices with two decimal places and no currency symbol.
- Put each event time in a `<time dateTime="...">` element whose value is the UTC ISO string. The visible text may be formatted for the user. Tests assert `dateTime`, not that visible text. Date fields are UTC days, as in [conventions.md](../conventions.md).
- Use semantic HTML: `header`, `nav`, `main`, `form`, `label`, and `button`. Every input has a label. Failures sit in an element with `role="alert"`.
- Do not add pages or actions that this file does not list.

Scripts, run with `pnpm --filter frontend <script>`:

- `dev` — Vite
- `build` — production build
- `preview` — serve the build
- `test` — Vitest once

### Look

One look for every screen. Build it in the shell, then reuse it.

- Page background `#0f1419`, card surface `#1a2332`, text `#f4f1ea`, muted text `#a8b0bd`.
- Primary action `#e8a838` with dark text. Danger `#e15b64`. Confirmed status `#3dbe8a`.
- Headings use Fraunces. Body text uses Outfit. Load both with Fontsource.
- Cards have padding, a clear title, and muted supporting lines. Primary and danger buttons are easy to tell apart.
- Below `640px` the page is one column and the nav wraps. From `768px` up, event cards sit in a grid.
- The layout stays usable at `360px` width and at `1280px` width.

### Routes

| Path | Who | Screen |
| --- | --- | --- |
| `/login` | Public | Sign in |
| `/register` | Public | Create account |
| `/` | Logged in | Upcoming events, search, and book |
| `/bookings` | Logged in | My bookings |
| `/admin/events/new` | Admin | New event |
| `/admin/events/:id/edit` | Admin | Update event |

A logged-out visit to a private route goes to `/login`. A normal user who opens an admin route goes to `/`.

Task 01 adds only the header title `Event tickets`. Later tasks add their own links. Logged out, those links are `Sign in` and `Create account`. Logged in, they are `Events`, `My bookings`, and `Log out`. An admin also sees `New event`.

### Requests

These match [01-backend.md](01-backend.md).

| UI action | Request |
| --- | --- |
| Register | `POST /api/auth/register` |
| Sign in | `POST /api/auth/login` |
| Upcoming events | `GET /api/events` |
| Search | `GET /api/events/search` |
| Book | `POST /api/events/:id/book` with `{ "tickets" }` |
| My bookings | `GET /api/bookings/me` |
| Cancel | `POST /api/bookings/:id/cancel` |
| Create event | `POST /api/events` |
| Open edit form | `GET /api/events/:id` |
| Update event | `PUT /api/events/:id` |
| Delete event | `DELETE /api/events/:id` |
| Add seats | `POST /api/events/:id/add-seats` with `{ "seats" }` |

Search sends only the filters the user filled. `name`, `venue`, `category`, `from`, `to`, `minPrice`, and `maxPrice` use those query names. A chosen date is a UTC day: `from` is `YYYY-MM-DDT00:00:00.000Z` and `to` is `YYYY-MM-DDT23:59:59.999Z`.

Create sends `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, and `seatsAvailable`. Update sends those fields except `seatsAvailable`. Category options are `concert`, `conference`, `sports`, and `theatre`. `dateTime` from the form is sent as a UTC ISO string ending in `Z`. Do not parse the field as local time.

## Tasks

### 01 — App shell

Status: closed

This task has three commits, in this order. Do not write the Sign in test until the test command runs.

1. `chore(frontend)`: add Vite, React, TypeScript, React Router, Tailwind, Fontsource, Vitest, React Testing Library, and jsdom. Add the scripts and `.env.example`. The app renders an empty page. Add one passing test that only proves Vitest runs, and nothing about Sign in.
2. `test(frontend)`: add one failing test. `/login` shows the heading `Sign in` inside a page that has a header named `Event tickets`. It fails because that screen is missing. `pnpm --filter frontend test` must be able to run the file.
3. `feat(frontend)`: make that test pass. Add the header title, the page background, and the look above. Do not add navigation links in this task. Later tasks reuse the frame and add their own links.

### 02 — Register

Status: closed

Write these failing tests:

- The form has name, email, and password fields, and a `Create account` submit button.
- An empty submit shows `Name, email, and password are required` and does not call `fetch`.
- A password shorter than 8 characters shows `Password must be at least 8 characters` and does not call `fetch`.
- A valid submit sends `POST /api/auth/register` with the typed name, email, and password.
- A `201` response goes to `/login` and shows `Account created. Sign in.`
- A `409` shows `Email is already registered` and stays on the form.

Then implement the form. The client checks the empty and short-password cases. Any other rejection shows the server message.

### 03 — Sign in and session

Status: closed

Write these failing tests:

- A valid submit sends `POST /api/auth/login` with the typed email and password.
- A `200` token is stored, and the app goes to `/`.
- A `401` stays on `/login`, shows `Invalid email or password`, and stores no token. It does not redirect.
- With no token, `/` and `/bookings` go to `/login`.
- `Log out` removes the token and goes to `/login`.
- A stored token whose payload role is `user` keeps `Events` and `My bookings` available after refresh.
- A stored token whose payload segment contains both `-` and `_` still yields that role. Do not treat those characters as a broken token.

Then implement login, the auth state, protected routes, and logout. Read `role` from the payload after the base64url conversion above.

### 04 — Upcoming events

Status: closed

Write these failing tests:

- While `GET /api/events` is pending, the page shows `Loading events`.
- A returned event shows its name, venue, category, price with two decimals, seats, and a `<time>` element whose `dateTime` is the API value.
- Events render in the order the API returns.
- An empty list shows `No upcoming events`.
- A failure other than `401` shows the server message in an alert and stays on the page.
- A normal user does not see `New event`, `Edit`, `Delete`, or `Add seats`.

Then implement the home list. Do not add booking controls yet.

### 05 — Search and filters

Status: closed

Write these failing tests:

- The page has fields for name, venue, category, from, to, minimum price, and maximum price, plus `Search` and `Clear`.
- Submitting the filled fields calls `GET /api/events/search` with only those query names. An empty field is absent from the query.
- A chosen `from` date is sent as `YYYY-MM-DDT00:00:00.000Z`, and `to` as `YYYY-MM-DDT23:59:59.999Z`.
- The matching events replace the list.
- `Clear` calls `GET /api/events` again and empties the fields.
- A failure other than `401` shows the server message and stays on the page.

Then implement search on the home page.

### 06 — Book tickets

Status: closed

Write these failing tests, with the clock frozen:

- An event whose `dateTime` is now or earlier shows a disabled `Book` button labelled `Already started`. This wins even when `seatsAvailable` is `0`.
- An event that has not started, with `seatsAvailable` of `0`, shows a disabled `Book` button labelled `Sold out`.
- A future event with seats shows a ticket field defaulting to `1` and an enabled `Book` button.
- Booking sends `POST /api/events/:id/book` with the typed ticket count, then shows `Booked` and the new seat count from a refreshed list.
- `0` or a fraction shows `Tickets must be a whole number of at least 1` and does not call `fetch`.
- A count above the seats available shows `Not enough seats available` and does not call `fetch`.
- A failure other than `401` shows the server message and leaves the seat count as it was.

Then implement booking. The disabled button stays visible.

### 07 — My bookings

Status: closed

Write these failing tests:

- `/bookings` calls `GET /api/bookings/me`.
- A booking shows the event name, venue, event time, ticket count, total price with two decimals, booked time, and status.
- While the request is pending, the page shows `Loading bookings`.
- An empty list shows `No bookings yet`.
- A booking whose `event` is `null` shows `Event removed` and still shows the ticket count, total price, and status.
- A failure other than `401` shows the server message and stays on the page.

Then implement the page. Do not add cancel yet.

### 08 — Cancel a booking

Status: closed

Write these failing tests, with the clock frozen:

- A `confirmed` booking whose event is still in the future shows `Cancel`.
- Activating it calls `POST /api/bookings/:id/cancel`. A `200` response changes that row to `cancelled` and hides `Cancel`.
- A `cancelled` booking, a booking whose event has started, and a booking whose event is `null` do not show `Cancel`.
- A failure other than `401` shows the server message and leaves the status unchanged.

Then implement cancel.

### 09 — Create an event

Status: closed

Write these failing tests:

- An admin sees `New event`. A normal user does not, and a normal user who opens `/admin/events/new` goes to `/`.
- The form has event code, name, venue, category, date and time, ticket price, and seats available.
- A valid submit sends `POST /api/events` with those fields. `dateTime` is an ISO string. Category is one of the four options.
- A `201` response goes to `/` and the new event is in the list.
- An empty required field shows a clear message and does not call `fetch`.
- A `409` shows `Event code already exists` and stays on the form.

Then implement the form and the admin link.

### 10 — Update an event

Status: closed

Write these failing tests:

- An admin sees `Edit` on an event. A normal user does not, and a normal user who opens the edit route goes to `/`.
- Opening the edit route calls `GET /api/events/:id`. The form fills from that response, including the event's own code.
- Seats available is text from that response. The form has no seat input.
- A valid submit sends `PUT /api/events/:id` without `seatsAvailable`.
- A `200` response goes to `/` and shows the updated values.
- A `404` shows `Event not found`.
- A `409` shows `Event code already exists` and keeps the admin on the form.

Then implement update. Do not pass the event through router state.

### 11 — Delete an event

Status: closed

Write these failing tests:

- An admin sees `Delete` on an event. A normal user does not.
- Activating `Delete` asks `Delete this event?` and shows `Delete` and `Keep`.
- `Keep` sends no request and leaves the event in the list.
- The confirm `Delete` sends `DELETE /api/events/:id`. After `204`, the event is gone from the list.
- A failure other than `401` shows the server message and leaves the event in the list.

Then implement delete.

### 12 — Add seats

Status: closed

Write these failing tests:

- An admin sees an `Add seats` field and button on an event. A normal user does not.
- Sending `50` calls `POST /api/events/:id/add-seats` with `{ "seats": 50 }` and shows the returned seat count.
- `0`, a fraction, or an empty value shows `Seats must be a whole number of at least 1` and does not call `fetch`.
- A failure other than `401` shows the server message and leaves the seat count unchanged.

Then implement add seats on the event card.
