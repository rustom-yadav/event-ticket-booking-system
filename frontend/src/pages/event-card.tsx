import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { addSeats, bookTickets, deleteEvent, type TicketEvent } from '../api';
import { formatUtc } from '../format-utc';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

function messageFrom(caught: unknown): string {
  return caught instanceof Error ? caught.message : 'Request failed';
}

function parseWholeNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const count = Number(trimmed);
  return Number.isInteger(count) && count >= 1 ? count : null;
}

function AdminCardActions({
  eventId,
  confirmingDelete,
  onStartDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  eventId: string;
  confirmingDelete: boolean;
  onStartDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  return (
    <span className="flex flex-wrap items-center gap-3">
      <Link
        className="text-sm text-primary"
        to={`/admin/events/${eventId}/edit`}
      >
        Edit
      </Link>
      {confirmingDelete ? (
        <span className="flex flex-wrap items-center gap-2">
          <span>Delete this event?</span>
          <button
            className="btn btn-danger"
            type="button"
            onClick={onConfirmDelete}
          >
            Delete
          </button>
          <button
            className="btn border border-white/20 text-ink"
            type="button"
            onClick={onCancelDelete}
          >
            Keep
          </button>
        </span>
      ) : (
        <button
          className="text-sm text-danger"
          type="button"
          onClick={onStartDelete}
        >
          Delete
        </button>
      )}
    </span>
  );
}

export function EventCard({
  event,
  onRefresh,
  onUpdated,
  onDeleted,
  isAdmin = false,
}: {
  event: TicketEvent;
  onRefresh: () => Promise<unknown>;
  onUpdated: (event: TicketEvent) => void;
  onDeleted: (id: string) => void;
  isAdmin?: boolean;
}) {
  const [tickets, setTickets] = useState('1');
  const [seatsToAdd, setSeatsToAdd] = useState('');
  const [error, setError] = useState('');
  const [booked, setBooked] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const started = new Date(event.dateTime).getTime() <= Date.now();
  const soldOut = event.seatsAvailable === 0;

  async function onSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const count = parseWholeNumber(tickets);
    if (count === null) {
      setError('Tickets must be a whole number of at least 1');
      return;
    }
    if (count > event.seatsAvailable) {
      setError('Not enough seats available');
      return;
    }

    setError('');
    try {
      await bookTickets(event.id, count);
      await onRefresh();
      setBooked(true);
    } catch (caught) {
      setError(messageFrom(caught));
    }
  }

  async function onConfirmDelete() {
    setError('');
    try {
      await deleteEvent(event.id);
      onDeleted(event.id);
    } catch (caught) {
      setError(messageFrom(caught));
    }
  }

  async function onAddSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const count = parseWholeNumber(seatsToAdd);
    if (count === null) {
      setError('Seats must be a whole number of at least 1');
      return;
    }

    setError('');
    try {
      const updated = await addSeats(event.id, count);
      onUpdated(updated);
      setSeatsToAdd('');
    } catch (caught) {
      setError(messageFrom(caught));
    }
  }

  return (
    <article className="surface grid gap-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-heading text-2xl font-semibold">{event.name}</h2>
        {isAdmin ? (
          <AdminCardActions
            eventId={event.id}
            confirmingDelete={confirmingDelete}
            onStartDelete={() => setConfirmingDelete(true)}
            onCancelDelete={() => setConfirmingDelete(false)}
            onConfirmDelete={() => {
              void onConfirmDelete();
            }}
          />
        ) : null}
      </div>
      <p className="text-muted">{event.venue}</p>
      <p className="text-muted">{event.category}</p>
      <p>{event.ticketPrice.toFixed(2)}</p>
      <p>{event.seatsAvailable}</p>
      <time dateTime={event.dateTime}>{formatUtc(event.dateTime)}</time>
      {booked ? <p className="text-sm text-confirmed">Booked</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {started ? (
        <button
          className="btn border border-white/20 text-ink"
          type="button"
          disabled
        >
          Already started
        </button>
      ) : null}
      {!started && soldOut ? (
        <button
          className="btn border border-white/20 text-ink"
          type="button"
          disabled
        >
          Sold out
        </button>
      ) : null}
      {!started && !soldOut ? (
        <form className="mt-2 grid gap-3" onSubmit={onSubmit}>
          <label className="grid gap-2 text-sm font-medium">
            Tickets
            <input
              className={controlClass}
              inputMode="numeric"
              value={tickets}
              onChange={(input) => setTickets(input.target.value)}
            />
          </label>
          <button className="btn btn-primary" type="submit">
            Book
          </button>
        </form>
      ) : null}
      {isAdmin ? (
        <form
          className="mt-2 grid gap-3 border-t border-white/10 pt-3"
          onSubmit={onAddSeats}
        >
          <label className="grid gap-2 text-sm font-medium">
            Add seats
            <input
              className={controlClass}
              inputMode="numeric"
              value={seatsToAdd}
              onChange={(input) => setSeatsToAdd(input.target.value)}
            />
          </label>
          <button className="btn border border-white/20 text-ink" type="submit">
            Add seats
          </button>
        </form>
      ) : null}
    </article>
  );
}
