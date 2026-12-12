import { type FormEvent, useEffect, useRef, useState } from 'react';
import { listEvents, searchEvents, type TicketEvent } from '../api';
import { readSession } from '../session';
import { EventCard } from './event-card';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

const categories = [
  ['concert', 'Concert'],
  ['conference', 'Conference'],
  ['sports', 'Sports'],
  ['theatre', 'Theatre'],
] as const;

type Filters = {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
};

const emptyFilters: Filters = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

function messageFrom(caught: unknown): string {
  return caught instanceof Error ? caught.message : 'Request failed';
}

export function EventsPage() {
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const requestSeq = useRef(0);
  const isAdmin = readSession()?.role === 'admin';

  function runLoad(next: () => Promise<TicketEvent[]>) {
    const id = ++requestSeq.current;
    setError('');

    return next()
      .then((loaded) => {
        if (id === requestSeq.current) {
          setEvents(loaded);
        }
        return loaded;
      })
      .catch((caught: unknown) => {
        if (id === requestSeq.current) {
          setError(messageFrom(caught));
        }
        throw caught;
      });
  }

  useEffect(() => {
    void runLoad(() => listEvents()).catch(() => {});
    return () => {
      requestSeq.current += 1;
    };
  }, []);

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runLoad(() =>
      searchEvents({
        name: filters.name.trim(),
        venue: filters.venue.trim(),
        category: filters.category,
        from: filters.from ? `${filters.from}T00:00:00.000Z` : '',
        to: filters.to ? `${filters.to}T23:59:59.999Z` : '',
        minPrice: filters.minPrice.trim(),
        maxPrice: filters.maxPrice.trim(),
      }),
    ).catch(() => {});
  }

  function onClear() {
    setFilters(emptyFilters);
    void runLoad(() => listEvents()).catch(() => {});
  }

  function setFilter(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="grid gap-6">
      <h1 className="font-heading text-3xl font-semibold">Events</h1>
      <form
        className="surface grid grid-cols-1 gap-4 sm:grid-cols-2"
        onSubmit={onSearch}
      >
        <label className="grid gap-2 text-sm font-medium">
          Name
          <input
            className={controlClass}
            value={filters.name}
            onChange={(event) => setFilter('name', event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Venue
          <input
            className={controlClass}
            value={filters.venue}
            onChange={(event) => setFilter('venue', event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Category
          <select
            className={controlClass}
            value={filters.category}
            onChange={(event) => setFilter('category', event.target.value)}
          >
            <option value="">Any</option>
            {categories.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          From
          <input
            className={controlClass}
            type="date"
            value={filters.from}
            onChange={(event) => setFilter('from', event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          To
          <input
            className={controlClass}
            type="date"
            value={filters.to}
            onChange={(event) => setFilter('to', event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Minimum price
          <input
            className={controlClass}
            inputMode="decimal"
            value={filters.minPrice}
            onChange={(event) => setFilter('minPrice', event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Maximum price
          <input
            className={controlClass}
            inputMode="decimal"
            value={filters.maxPrice}
            onChange={(event) => setFilter('maxPrice', event.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button className="btn btn-primary" type="submit">
            Search
          </button>
          <button
            className="btn border border-white/20 text-ink"
            type="button"
            onClick={onClear}
          >
            Clear
          </button>
        </div>
      </form>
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
            <EventCard
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onRefresh={() => runLoad(() => listEvents())}
              onUpdated={(updated) => {
                setEvents(
                  (current) =>
                    current?.map((item) =>
                      item.id === updated.id ? updated : item,
                    ) ?? current,
                );
              }}
              onDeleted={(id) => {
                setEvents(
                  (current) =>
                    current?.filter((item) => item.id !== id) ?? current,
                );
              }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
