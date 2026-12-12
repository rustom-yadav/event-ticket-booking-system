const categories = ['concert', 'conference', 'sports', 'theatre'] as const;

export type EventUpdate = {
  eventCode: string;
  name: string;
  venue: string;
  category: (typeof categories)[number];
  dateTime: Date;
  ticketPrice: number;
};

export type UpdateEventResult =
  { ok: true; value: EventUpdate } | { ok: false; message: string };

function record(body: unknown): Record<string, unknown> | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  return body as Record<string, unknown>;
}

function requiredText(
  value: unknown,
  field: string,
): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof value !== 'string' || value === '') {
    return { ok: false, message: `${field} is required` };
  }
  return { ok: true, value };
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

  const name = requiredText(input.name, 'name');
  if (!name.ok) {
    return name;
  }
  const venue = requiredText(input.venue, 'venue');
  if (!venue.ok) {
    return venue;
  }

  if (typeof input.category !== 'string' || input.category === '') {
    return { ok: false, message: 'category is required' };
  }
  if (!categories.includes(input.category as (typeof categories)[number])) {
    return { ok: false, message: 'category is invalid' };
  }

  if (input.dateTime === undefined || input.dateTime === '') {
    return { ok: false, message: 'dateTime is required' };
  }
  if (
    typeof input.dateTime !== 'string' ||
    Number.isNaN(Date.parse(input.dateTime))
  ) {
    return { ok: false, message: 'dateTime is invalid' };
  }

  if (input.ticketPrice === undefined) {
    return { ok: false, message: 'ticketPrice is required' };
  }
  if (
    typeof input.ticketPrice !== 'number' ||
    !Number.isFinite(input.ticketPrice) ||
    input.ticketPrice < 0
  ) {
    return { ok: false, message: 'ticketPrice is invalid' };
  }

  return {
    ok: true,
    value: {
      eventCode,
      name: name.value,
      venue: venue.value,
      category: input.category as (typeof categories)[number],
      dateTime: new Date(input.dateTime),
      ticketPrice: input.ticketPrice,
    },
  };
}
