import { useEffect, useState } from 'react';
import { cancelBooking, listBookings, type Booking } from '../api';
import { formatUtc } from '../format-utc';

function canCancel(booking: Booking): boolean {
  if (booking.status !== 'confirmed' || booking.event === null) {
    return false;
  }

  return new Date(booking.event.dateTime).getTime() > Date.now();
}

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    listBookings()
      .then((loaded) => {
        if (!ignore) {
          setBookings(loaded);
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

  async function onCancel(booking: Booking) {
    setError('');
    try {
      await cancelBooking(booking.id);
      setBookings((current) =>
        current
          ? current.map((item) =>
              item.id === booking.id ? { ...item, status: 'cancelled' } : item,
            )
          : current,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed');
    }
  }

  return (
    <section className="grid gap-6">
      <h1 className="font-heading text-3xl font-semibold">My bookings</h1>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {!error && bookings === null ? (
        <p className="text-muted">Loading bookings</p>
      ) : null}
      {bookings && bookings.length === 0 ? (
        <p className="text-muted">No bookings yet</p>
      ) : null}
      {bookings && bookings.length > 0 ? (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <article key={booking.id} className="surface grid gap-2">
              <h2 className="font-heading text-2xl font-semibold">
                {booking.event ? booking.event.name : 'Event removed'}
              </h2>
              {booking.event ? (
                <p className="text-muted">{booking.event.venue}</p>
              ) : null}
              {booking.event ? (
                <time dateTime={booking.event.dateTime}>
                  {formatUtc(booking.event.dateTime)}
                </time>
              ) : null}
              <p>{booking.tickets}</p>
              <p>{booking.totalPrice.toFixed(2)}</p>
              <time dateTime={booking.bookedAt}>
                {formatUtc(booking.bookedAt)}
              </time>
              <p
                className={
                  booking.status === 'confirmed'
                    ? 'text-confirmed'
                    : 'text-muted'
                }
              >
                {booking.status}
              </p>
              {canCancel(booking) ? (
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => {
                    void onCancel(booking);
                  }}
                >
                  Cancel
                </button>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
