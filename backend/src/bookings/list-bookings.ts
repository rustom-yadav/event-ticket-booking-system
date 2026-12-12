import { Event } from '../events/event.model.js';
import { toBookingResponse, type BookingResponse } from './booking-response.js';
import { Booking } from './booking.model.js';

export async function listMyBookings(
  userId: string,
): Promise<BookingResponse[]> {
  const bookings = await Booking.find({ userId }).sort({ bookedAt: -1 });
  const events = await Event.find({
    _id: { $in: bookings.map((booking) => booking.eventId) },
  });
  const eventsById = new Map(events.map((event) => [String(event._id), event]));

  return bookings.map((booking) =>
    toBookingResponse(booking, eventsById.get(String(booking.eventId)) ?? null),
  );
}
