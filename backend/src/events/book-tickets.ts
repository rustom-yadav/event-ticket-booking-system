import mongoose from 'mongoose';
import { Booking } from '../bookings/booking.model.js';
import {
  toBookingResponse,
  type BookingResponse,
} from '../bookings/booking-response.js';
import { Event } from './event.model.js';

export type BookTicketsResult =
  | { ok: true; booking: BookingResponse }
  | { ok: false; status: 400 | 404; message: string };

export async function bookTickets(
  userId: string,
  eventId: string,
  body: unknown,
): Promise<BookTicketsResult> {
  const tickets =
    typeof body === 'object' && body !== null && 'tickets' in body
      ? body.tickets
      : undefined;
  if (
    typeof tickets !== 'number' ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    return {
      ok: false,
      status: 400,
      message: 'Tickets must be a whole number of at least 1',
    };
  }

  if (!mongoose.isValidObjectId(eventId)) {
    return { ok: false, status: 404, message: 'Event not found' };
  }

  const event = await Event.findById(eventId);
  if (event === null) {
    return { ok: false, status: 404, message: 'Event not found' };
  }
  if (event.dateTime.getTime() <= Date.now()) {
    return {
      ok: false,
      status: 400,
      message: 'This event has already started',
    };
  }

  const updated = await Event.findOneAndUpdate(
    { _id: eventId, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' },
  );
  if (updated === null) {
    return { ok: false, status: 400, message: 'Not enough seats available' };
  }

  const booking = await Booking.create({
    userId,
    eventId: event._id,
    tickets,
    totalPrice: event.ticketPrice * tickets,
    bookedAt: new Date(),
    status: 'confirmed',
  });

  return { ok: true, booking: toBookingResponse(booking, event) };
}
