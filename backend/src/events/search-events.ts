type DateRange = { $gt?: Date; $gte?: Date; $lte?: Date };
type PriceRange = { $gte?: number; $lte?: number };

export type EventSearch = {
  name?: RegExp;
  venue?: RegExp;
  category?: string;
  ticketPrice?: PriceRange;
  dateTime?: DateRange;
};

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function number(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function searchFilter(
  query: Record<string, unknown>,
  now = new Date(),
): EventSearch {
  const filter: EventSearch = {};
  const name = text(query.name);
  const venue = text(query.venue);
  const category = text(query.category);
  if (name !== undefined) {
    filter.name = new RegExp(escapeRegex(name), 'i');
  }
  if (venue !== undefined) {
    filter.venue = new RegExp(escapeRegex(venue), 'i');
  }
  if (category !== undefined) {
    filter.category = category;
  }

  const minPrice = number(query.minPrice);
  const maxPrice = number(query.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    const ticketPrice: { $gte?: number; $lte?: number } = {};
    if (minPrice !== undefined) {
      ticketPrice.$gte = minPrice;
    }
    if (maxPrice !== undefined) {
      ticketPrice.$lte = maxPrice;
    }
    filter.ticketPrice = ticketPrice;
  }

  const from = text(query.from);
  const to = text(query.to);
  if (from !== undefined || to !== undefined) {
    const dateTime: { $gte?: Date; $lte?: Date } = {};
    if (from !== undefined) {
      dateTime.$gte = new Date(from);
    }
    if (to !== undefined) {
      dateTime.$lte = new Date(to);
    }
    filter.dateTime = dateTime;
  } else {
    filter.dateTime = { $gt: now };
  }

  return filter;
}
