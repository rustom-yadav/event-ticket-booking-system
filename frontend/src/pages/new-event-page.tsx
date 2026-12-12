import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createEvent } from '../api';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

const categories = ['concert', 'conference', 'sports', 'theatre'] as const;

const requiredMessage =
  'Event code, name, venue, category, date and time, ticket price, and seats are required';

function asUtcDateTime(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) {
    return '';
  }
  return `${match[1]}T${match[2]}:${match[3]}:00.000Z`;
}

export function NewEventPage() {
  const navigate = useNavigate();
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const utcDateTime = asUtcDateTime(dateTime);
    if (
      !eventCode.trim() ||
      !name.trim() ||
      !venue.trim() ||
      !category ||
      !utcDateTime ||
      !ticketPrice.trim() ||
      !seatsAvailable.trim()
    ) {
      setError(requiredMessage);
      return;
    }

    setError('');
    try {
      await createEvent({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: utcDateTime,
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable),
      });
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed');
    }
  }

  return (
    <section className="surface mx-auto grid w-full max-w-xl gap-4">
      <h1 className="font-heading text-3xl font-semibold">New event</h1>
      <form className="grid gap-4" noValidate onSubmit={onSubmit}>
        <label className="grid gap-2 text-sm font-medium">
          Event code
          <input
            className={controlClass}
            value={eventCode}
            onChange={(input) => setEventCode(input.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Name
          <input
            className={controlClass}
            value={name}
            onChange={(input) => setName(input.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Venue
          <input
            className={controlClass}
            value={venue}
            onChange={(input) => setVenue(input.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Category
          <select
            className={controlClass}
            value={category}
            onChange={(input) => setCategory(input.target.value)}
          >
            <option value="">Choose</option>
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Date and time
          <input
            className={controlClass}
            type="datetime-local"
            value={dateTime}
            onChange={(input) => setDateTime(input.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Ticket price
          <input
            className={controlClass}
            inputMode="decimal"
            value={ticketPrice}
            onChange={(input) => setTicketPrice(input.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Seats available
          <input
            className={controlClass}
            inputMode="numeric"
            value={seatsAvailable}
            onChange={(input) => setSeatsAvailable(input.target.value)}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <button className="btn btn-primary" type="submit">
          Create event
        </button>
      </form>
    </section>
  );
}
