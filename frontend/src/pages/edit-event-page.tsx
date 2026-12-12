import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getEvent, updateEvent } from '../api';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

const categories = ['concert', 'conference', 'sports', 'theatre'] as const;

function asUtcDateTime(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) {
    return '';
  }
  return `${match[1]}T${match[2]}:${match[3]}:00.000Z`;
}

function fieldValue(iso: string): string {
  return iso.slice(0, 16);
}

export function EditEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let ignore = false;

    getEvent(id)
      .then((event) => {
        if (ignore) {
          return;
        }
        setEventCode(event.eventCode);
        setName(event.name);
        setVenue(event.venue);
        setCategory(event.category);
        setDateTime(fieldValue(event.dateTime));
        setTicketPrice(String(event.ticketPrice));
        setSeats(String(event.seatsAvailable));
        setReady(true);
      })
      .catch((caught: unknown) => {
        if (!ignore) {
          setError(caught instanceof Error ? caught.message : 'Request failed');
        }
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const utcDateTime = asUtcDateTime(dateTime);
    if (
      !eventCode.trim() ||
      !name.trim() ||
      !venue.trim() ||
      !category ||
      !utcDateTime ||
      !ticketPrice.trim()
    ) {
      setError(
        'Event code, name, venue, category, date and time, and ticket price are required',
      );
      return;
    }

    setError('');
    try {
      await updateEvent(id, {
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: utcDateTime,
        ticketPrice: Number(ticketPrice),
      });
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed');
    }
  }

  return (
    <section className="surface mx-auto grid w-full max-w-xl gap-4">
      <h1 className="font-heading text-3xl font-semibold">Edit event</h1>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {ready ? (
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
          <p>{seats}</p>
          <button className="btn btn-primary" type="submit">
            Save event
          </button>
        </form>
      ) : null}
    </section>
  );
}
