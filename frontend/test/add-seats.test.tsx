import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();
const now = '2026-06-15T12:00:00.000Z';

const jazz = {
  id: 'event-1',
  eventCode: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'concert',
  dateTime: '2026-07-01T18:00:00.000Z',
  ticketPrice: 19.9,
  seatsAvailable: 120,
};

function tokenFor(role: string) {
  const segment = btoa(JSON.stringify({ userId: 'user-1', role }))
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

function renderHome(role: string) {
  localStorage.setItem('token', tokenFor(role));
  render(
    <MemoryRouter initialEntries={['/events']}>
      <App />
    </MemoryRouter>,
  );
}

describe('add seats', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
    fetchMock.mockResolvedValue(jsonResponse(200, [jazz]));
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shows an Add seats field and button to an admin and hides them from a normal user', async () => {
    renderHome('admin');
    expect(await screen.findByLabelText('Add seats')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add seats' }),
    ).toBeInTheDocument();

    cleanup();
    renderHome('user');
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.queryByLabelText('Add seats')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add seats' }),
    ).not.toBeInTheDocument();
  });

  it('sends 50 to POST /api/events/:id/add-seats and shows the returned seat count', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/add-seats')) {
        return Promise.resolve(
          jsonResponse(200, { ...jazz, seatsAvailable: 170 }),
        );
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderHome('admin');

    fireEvent.change(await screen.findByLabelText('Add seats'), {
      target: { value: '50' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    await waitFor(() => {
      const addCall = fetchMock.mock.calls.find((call) =>
        String(call[0]).includes('/add-seats'),
      );
      expect(addCall?.[0]).toBe(
        'http://localhost:4000/api/events/event-1/add-seats',
      );
      expect(addCall?.[1]?.method).toBe('POST');
      expect(JSON.parse(String(addCall?.[1]?.body))).toEqual({ seats: 50 });
    });
    expect(await screen.findByText('170')).toBeInTheDocument();
    expect(screen.queryByText('120')).not.toBeInTheDocument();
  });

  it.each(['0', '1.5', ''])(
    'rejects %s seats without calling fetch',
    async (seats) => {
      renderHome('admin');
      const input = await screen.findByLabelText('Add seats');
      const callsBefore = fetchMock.mock.calls.length;

      fireEvent.change(input, { target: { value: seats } });
      fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Seats must be a whole number of at least 1',
      );
      expect(fetchMock).toHaveBeenCalledTimes(callsBefore);
    },
  );

  it('shows a server message and keeps the seat count when add seats fails', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/add-seats')) {
        return Promise.resolve(
          jsonResponse(500, { message: 'Could not add seats' }),
        );
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderHome('admin');

    fireEvent.change(await screen.findByLabelText('Add seats'), {
      target: { value: '50' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not add seats',
    );
    expect(screen.getByText('120')).toBeInTheDocument();
  });
});
