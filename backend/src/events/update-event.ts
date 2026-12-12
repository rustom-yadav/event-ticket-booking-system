export type EventUpdate = {
  eventCode: string;
  name: unknown;
  venue: unknown;
  category: unknown;
  dateTime: Date;
  ticketPrice: unknown;
};

export type UpdateEventResult =
  { ok: true; value: EventUpdate } | { ok: false; message: string };

function record(body: unknown): Record<string, unknown> | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  return body as Record<string, unknown>;
}

export function readUpdateEvent(body: unknown): UpdateEventResult {
  const input = record(body);
  if (input === undefined || typeof input.eventCode !== 'string') {
    return { ok: false, message: 'eventCode is required' };
  }
  const eventCode = input.eventCode.trim().toUpperCase();
  if (eventCode === '') {
    return { ok: false, message: 'eventCode is invalid' };
  }

  return {
    ok: true,
    value: {
      eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(String(input.dateTime)),
      ticketPrice: input.ticketPrice,
    },
  };
}
