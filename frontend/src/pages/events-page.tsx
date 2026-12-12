import { useEffect, useState } from 'react';
import { listEvents, type TicketEvent } from '../api';
import { formatUtc } from '../format-utc';

export function EventsPage() {
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    listEvents()
      .then((loaded) => {
        if (!ignore) {
          setEvents(loaded);
        }
      })
      .catch((caught: unknown) => {
        if (!ignore) {
          setError(caught instanceof Error ? caught.message : 'Request failed');
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="grid gap-6">
      <h1 className="font-heading text-3xl font-semibold">Events</h1>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {!error && events === null ? (
        <p className="text-muted">Loading events</p>
      ) : null}
      {events && events.length === 0 ? (
        <p className="text-muted">No upcoming events</p>
      ) : null}
      {events && events.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <article key={event.id} className="surface grid gap-2">
              <h2 className="font-heading text-2xl font-semibold">
                {event.name}
              </h2>
              <p className="text-muted">{event.venue}</p>
              <p className="text-muted">{event.category}</p>
              <p>{event.ticketPrice.toFixed(2)}</p>
              <p>{event.seatsAvailable}</p>
              <time dateTime={event.dateTime}>{formatUtc(event.dateTime)}</time>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
