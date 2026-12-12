export type BookingResponse = {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: string;
  event: {
    id: string;
    name: string;
    venue: string;
    dateTime: string;
  } | null;
};

export function toBookingResponse(
  booking: {
    _id: unknown;
    userId: string;
    eventId: unknown;
    tickets: number;
    totalPrice: number;
    bookedAt: Date;
    status: string;
  },
  event: {
    _id: unknown;
    name: string;
    venue: string;
    dateTime: Date;
  } | null,
): BookingResponse {
  return {
    id: String(booking._id),
    userId: booking.userId,
    eventId: String(booking.eventId),
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    event:
      event === null
        ? null
        : {
            id: String(event._id),
            name: event.name,
            venue: event.venue,
            dateTime: event.dateTime.toISOString(),
          },
  };
}
