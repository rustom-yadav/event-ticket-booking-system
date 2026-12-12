import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();
const now = '2026-06-15T12:00:00.000Z';
const future = '2026-06-16T12:00:00.000Z';

function bookingWith(overrides: {
  status?: string;
  dateTime?: string;
  event?: null;
}) {
  const event =
    overrides.event === null
      ? null
      : {
          id: 'event-1',
          name: 'Jazz Night',
          venue: 'Town Hall',
          dateTime: overrides.dateTime ?? future,
        };
  return {
    id: 'booking-1',
    userId: 'user-1',
    eventId: 'event-1',
    tickets: 2,
    totalPrice: 39.8,
    bookedAt: '2026-06-10T15:00:00.000Z',
    status: overrides.status ?? 'confirmed',
    event,
  };
}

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

function renderBookings() {
  localStorage.setItem('token', userToken());
  render(
    <MemoryRouter initialEntries={['/bookings']}>
      <App />
    </MemoryRouter>,
  );
}

describe('cancel a booking', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shows Cancel for a confirmed booking whose event is still in the future', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [
        bookingWith({ status: 'confirmed', dateTime: future }),
      ]),
    );
    renderBookings();

    expect(
      await screen.findByRole('button', { name: 'Cancel' }),
    ).toBeInTheDocument();
  });

  it('cancels the booking and hides Cancel after a 200', async () => {
    const booking = bookingWith({ status: 'confirmed', dateTime: future });
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/cancel')) {
        return Promise.resolve(
          jsonResponse(200, { ...booking, status: 'cancelled' }),
        );
      }
      return Promise.resolve(jsonResponse(200, [booking]));
    });
    renderBookings();

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('cancelled')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancel' }),
    ).not.toBeInTheDocument();
    const cancelCall = fetchMock.mock.calls.find((call) =>
      String(call[0]).includes('/cancel'),
    );
    expect(cancelCall?.[0]).toBe(
      'http://localhost:4000/api/bookings/booking-1/cancel',
    );
    expect(cancelCall?.[1]).toMatchObject({ method: 'POST' });
  });

  it('hides Cancel when the booking is cancelled, started, or has no event', async () => {
    const cases = [
      bookingWith({ status: 'cancelled', dateTime: future }),
      bookingWith({ status: 'confirmed', dateTime: now }),
      bookingWith({ status: 'confirmed', event: null }),
    ];

    for (const item of cases) {
      fetchMock.mockResolvedValue(jsonResponse(200, [item]));
      renderBookings();
      expect(await screen.findByText(item.status)).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Cancel' }),
      ).not.toBeInTheDocument();
      cleanup();
      localStorage.setItem('token', userToken());
    }
  });

  it('shows a server message and leaves the status unchanged when cancel fails', async () => {
    const booking = bookingWith({ status: 'confirmed', dateTime: future });
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/cancel')) {
        return Promise.resolve(
          jsonResponse(400, { message: 'This event has already started' }),
        );
      }
      return Promise.resolve(jsonResponse(200, [booking]));
    });
    renderBookings();

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This event has already started',
    );
    expect(screen.getByText('confirmed')).toBeInTheDocument();
    expect(screen.queryByText('cancelled')).not.toBeInTheDocument();
  });
});
