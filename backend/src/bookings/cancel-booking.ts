import mongoose from 'mongoose';
import { Event } from '../events/event.model.js';
import { toBookingResponse, type BookingResponse } from './booking-response.js';
import { Booking } from './booking.model.js';

export type CancelBookingResult =
  | { ok: true; booking: BookingResponse }
  | { ok: false; status: 400 | 403 | 404; message: string };

export async function cancelBooking(
  userId: string,
  bookingId: string,
): Promise<CancelBookingResult> {
  if (!mongoose.isValidObjectId(bookingId)) {
    return { ok: false, status: 404, message: 'Booking not found' };
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, userId, status: 'confirmed' },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' },
  );
  if (cancelled === null) {
    return { ok: false, status: 404, message: 'Booking not found' };
  }

  await Event.updateOne(
    { _id: cancelled.eventId },
    { $inc: { seatsAvailable: cancelled.tickets } },
  );
  const event = await Event.findById(cancelled.eventId);
  return { ok: true, booking: toBookingResponse(cancelled, event) };
}
