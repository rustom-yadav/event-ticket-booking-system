import mongoose from 'mongoose';
import { toEventResponse, type EventResponse } from './event-response.js';
import { Event } from './event.model.js';

export type AddSeatsResult =
  | { ok: true; event: EventResponse }
  | { ok: false; status: 400 | 404; message: string };

export async function addSeats(
  eventId: string,
  body: unknown,
): Promise<AddSeatsResult> {
  const seats =
    typeof body === 'object' && body !== null && 'seats' in body
      ? body.seats
      : undefined;
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    return {
      ok: false,
      status: 400,
      message: 'Seats must be a whole number of at least 1',
    };
  }
  if (!mongoose.isValidObjectId(eventId)) {
    return { ok: false, status: 404, message: 'Event not found' };
  }

  const event = await Event.findOneAndUpdate(
    { _id: eventId },
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after' },
  );
  if (event === null) {
    return { ok: false, status: 404, message: 'Event not found' };
  }
  return { ok: true, event: toEventResponse(event) };
}
