import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();
const now = '2026-06-15T12:00:00.000Z';

function eventAt(dateTime: string, seatsAvailable: number) {
  return {
    id: 'event-1',
    eventCode: 'JAZZ-1',
    name: 'Jazz Night',
    venue: 'Town Hall',
    category: 'concert',
    dateTime,
    ticketPrice: 19.9,
    seatsAvailable,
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

function renderEvents() {
  localStorage.setItem('token', userToken());
  render(
    <MemoryRouter initialEntries={['/events']}>
      <App />
    </MemoryRouter>,
  );
}

describe('booking', () => {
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

  it('shows Already started when the event time is now or earlier, even with no seats', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [eventAt(now, 0)]));
    renderEvents();

    const button = await screen.findByRole('button', {
      name: 'Already started',
    });
    expect(button).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Sold out' }),
    ).not.toBeInTheDocument();
  });

  it('shows Sold out when a future event has no seats', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [eventAt('2026-06-16T12:00:00.000Z', 0)]),
    );
    renderEvents();

    expect(
      await screen.findByRole('button', { name: 'Sold out' }),
    ).toBeDisabled();
  });

  it('shows a ticket field of 1 and an enabled Book button for a future event with seats', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [eventAt('2026-06-16T12:00:00.000Z', 120)]),
    );
    renderEvents();

    expect(await screen.findByLabelText('Tickets')).toHaveValue('1');
    expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
  });

  it('books the typed ticket count and shows the refreshed seat count', async () => {
    let booked = false;
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/book')) {
        booked = true;
        return Promise.resolve(jsonResponse(201, { id: 'booking-1' }));
      }
      return Promise.resolve(
        jsonResponse(200, [
          eventAt('2026-06-16T12:00:00.000Z', booked ? 118 : 120),
        ]),
      );
    });
    renderEvents();
    expect(await screen.findByLabelText('Tickets')).toHaveValue('1');

    fireEvent.change(screen.getByLabelText('Tickets'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Book' }));

    await waitFor(() => {
      const bookCall = fetchMock.mock.calls.find((call) =>
        String(call[0]).includes('/book'),
      );
      expect(bookCall?.[0]).toBe(
        'http://localhost:4000/api/events/event-1/book',
      );
      expect(JSON.parse(String(bookCall?.[1].body))).toEqual({ tickets: 2 });
    });
    expect(await screen.findByText('Booked')).toBeInTheDocument();
    expect(screen.getByText('118')).toBeInTheDocument();
    expect(screen.queryByText('120')).not.toBeInTheDocument();
  });

  it.each(['0', '1.5'])(
    'rejects %s tickets without another request',
    async (tickets) => {
      fetchMock.mockResolvedValue(
        jsonResponse(200, [eventAt('2026-06-16T12:00:00.000Z', 120)]),
      );
      renderEvents();
      expect(await screen.findByLabelText('Tickets')).toBeInTheDocument();
      const callsBefore = fetchMock.mock.calls.length;

      fireEvent.change(screen.getByLabelText('Tickets'), {
        target: { value: tickets },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Book' }));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Tickets must be a whole number of at least 1',
      );
      expect(fetchMock).toHaveBeenCalledTimes(callsBefore);
    },
  );

  it('rejects a count above the seats available without another request', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, [eventAt('2026-06-16T12:00:00.000Z', 120)]),
    );
    renderEvents();
    expect(await screen.findByLabelText('Tickets')).toBeInTheDocument();
    const callsBefore = fetchMock.mock.calls.length;

    fireEvent.change(screen.getByLabelText('Tickets'), {
      target: { value: '121' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Not enough seats available',
    );
    expect(fetchMock).toHaveBeenCalledTimes(callsBefore);
  });

  it('shows a server message and keeps the seat count when booking fails', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/book')) {
        return Promise.resolve(
          jsonResponse(400, { message: 'This event has already started' }),
        );
      }
      return Promise.resolve(
        jsonResponse(200, [eventAt('2026-06-16T12:00:00.000Z', 120)]),
      );
    });
    renderEvents();
    expect(await screen.findByText('120')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This event has already started',
    );
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.queryByText('Booked')).not.toBeInTheDocument();
  });
});
