import { Link } from 'react-router-dom';
import { readSession } from '../session';

export function HomePage() {
  const isAdmin = readSession()?.role === 'admin';

  return (
    <section className="grid gap-6">
      <div className="surface grid gap-3 border border-white/10">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          {isAdmin ? 'Admin workspace' : 'Ticket portal'}
        </p>
        <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
          Welcome
        </h1>
        <p className="max-w-2xl text-muted">
          {isAdmin
            ? 'Publish new events, update event details and seat counts, or review upcoming listings and bookings.'
            : 'Discover upcoming concerts, conferences, sports, and theatre shows, book seats, and manage your reservations.'}
        </p>
      </div>

      <div
        className={
          isAdmin ? 'grid gap-4 md:grid-cols-3' : 'grid gap-4 md:grid-cols-2'
        }
      >
        {isAdmin ? (
          <article className="surface flex flex-col justify-between gap-4 border border-white/10">
            <div className="grid gap-2">
              <h2 className="font-heading text-2xl font-semibold">
                Create an event
              </h2>
              <p className="text-sm text-muted">
                Add a new event with its code, venue, category, UTC schedule,
                ticket price, and available seats.
              </p>
            </div>
            <Link className="btn btn-primary w-fit" to="/admin/events/new">
              Open event form
            </Link>
          </article>
        ) : null}

        <article className="surface flex flex-col justify-between gap-4 border border-white/10">
          <div className="grid gap-2">
            <h2 className="font-heading text-2xl font-semibold">
              Upcoming events
            </h2>
            <p className="text-sm text-muted">
              Browse the upcoming schedule, filter by venue, category, date, or
              price, and reserve tickets.
            </p>
          </div>
          <Link
            className={
              isAdmin
                ? 'btn w-fit border border-white/20 text-ink'
                : 'btn btn-primary w-fit'
            }
            to="/events"
          >
            Browse events
          </Link>
        </article>

        <article className="surface flex flex-col justify-between gap-4 border border-white/10">
          <div className="grid gap-2">
            <h2 className="font-heading text-2xl font-semibold">My bookings</h2>
            <p className="text-sm text-muted">
              Check your confirmed and cancelled bookings or cancel upcoming
              tickets before an event starts.
            </p>
          </div>
          <Link
            className="btn w-fit border border-white/20 text-ink"
            to="/bookings"
          >
            View bookings
          </Link>
        </article>
      </div>
    </section>
  );
}
