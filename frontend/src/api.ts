import { clearToken, readSession } from './session';

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';

let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export type TicketEvent = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
};

type ErrorBody = {
  message?: string;
  token?: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function postJson(path: string, body: unknown): Promise<Response> {
  return fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function errorMessage(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => ({}))) as ErrorBody;
  return payload.message || 'Request failed';
}

export async function registerAccount(body: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const response = await postJson('/api/auth/register', body);
  if (response.ok) {
    return;
  }

  throw new ApiError(response.status, await errorMessage(response));
}

export async function loginAccount(body: {
  email: string;
  password: string;
}): Promise<string> {
  const response = await postJson('/api/auth/login', body);
  if (response.status === 401) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const payload = (await response.json().catch(() => ({}))) as ErrorBody;
  if (!response.ok || !payload.token) {
    throw new ApiError(response.status, payload.message || 'Request failed');
  }

  return payload.token;
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const session = readSession();
  const headers: Record<string, string> = {};
  if (session) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string>) },
  });

  if (response.status === 401) {
    clearToken();
    onUnauthorized();
    return new Promise(() => {});
  }

  if (!response.ok) {
    throw new ApiError(response.status, await errorMessage(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function bookTickets(
  eventId: string,
  tickets: number,
): Promise<unknown> {
  return request(`/api/events/${eventId}/book`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tickets }),
  });
}

export function addSeats(eventId: string, seats: number): Promise<TicketEvent> {
  return request<TicketEvent>(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seats }),
  });
}

export type NewEvent = {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
};

export type EventUpdate = {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
};

export function deleteEvent(id: string): Promise<void> {
  return request<void>(`/api/events/${id}`, { method: 'DELETE' });
}

export function getEvent(id: string): Promise<TicketEvent> {
  return request<TicketEvent>(`/api/events/${id}`);
}

export function updateEvent(
  id: string,
  body: EventUpdate,
): Promise<TicketEvent> {
  return request<TicketEvent>(`/api/events/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function createEvent(body: NewEvent): Promise<TicketEvent> {
  return request<TicketEvent>('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function listEvents(): Promise<TicketEvent[]> {
  return request<TicketEvent[]>('/api/events');
}

export type Booking = {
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

export function listBookings(): Promise<Booking[]> {
  return request<Booking[]>('/api/bookings/me');
}

export function cancelBooking(id: string): Promise<Booking> {
  return request<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST' });
}

export type EventFilters = {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
};

export function searchEvents(filters: EventFilters): Promise<TicketEvent[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }

  const query = params.toString();
  return request<TicketEvent[]>(
    `/api/events/search${query ? `?${query}` : ''}`,
  );
}
