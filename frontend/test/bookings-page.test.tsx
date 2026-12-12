import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();

const booking = {
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'event-1',
  tickets: 2,
  totalPrice: 39.8,
  bookedAt: '2026-06-10T15:00:00.000Z',
  status: 'confirmed',
  event: {
    id: 'event-1',
    name: 'Jazz Night',
    venue: 'Town Hall',
    dateTime: '2026-07-01T18:00:00.000Z',
  },
};

function userToken() {
  const segment = btoa(JSON.stringify({ userId: 'user-1', role: 'user' }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  return `aaa.${segment}.bbb`;
}

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function CurrentPath() {
  const { pathname } = useLocation();
  return <h2>Path {pathname}</h2>;
}

function renderBookings() {
  localStorage.setItem('token', userToken());
  render(
    <MemoryRouter initialEntries={['/bookings']}>
      <CurrentPath />
      <App />
    </MemoryRouter>,
  );
}

describe('my bookings', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('calls GET /api/bookings/me', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    renderBookings();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:4000/api/bookings/me');
    expect(init.headers).toMatchObject({
      Authorization: `Bearer ${userToken()}`,
    });
  });

  it('shows the event, ticket count, total, booked time, and status', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [booking]));
    renderBookings();

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Town Hall')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('39.80')).toBeInTheDocument();
    expect(screen.getByText('confirmed')).toBeInTheDocument();
    const times = document.querySelectorAll('time');
    expect(times[0]).toHaveAttribute('dateTime', '2026-07-01T18:00:00.000Z');
    expect(times[1]).toHaveAttribute('dateTime', '2026-06-10T15:00:00.000Z');
  });

  it('shows Loading bookings while the request is pending', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderBookings();

    expect(screen.getByText('Loading bookings')).toBeInTheDocument();
  });

  it('shows No bookings yet when the list is empty', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    renderBookings();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });

  it('shows Event removed when the event is null and keeps the booking facts', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [{ ...booking, event: null }]),
    );
    renderBookings();

    expect(await screen.findByText('Event removed')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('39.80')).toBeInTheDocument();
    expect(screen.getByText('confirmed')).toBeInTheDocument();
  });

  it('shows a server message and stays on the page when loading fails', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, { message: 'Could not load bookings' }),
    );
    renderBookings();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load bookings',
    );
    expect(
      screen.getByRole('heading', { name: 'Path /bookings' }),
    ).toBeInTheDocument();
  });
});
