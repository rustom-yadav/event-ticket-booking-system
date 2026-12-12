import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();

const created = {
  id: 'event-9',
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

function CurrentPath() {
  const { pathname } = useLocation();
  return <h2>Path {pathname}</h2>;
}

function renderAt(path: string, role: string) {
  localStorage.setItem('token', tokenFor(role));
  render(
    <MemoryRouter initialEntries={[path]}>
      <CurrentPath />
      <App />
    </MemoryRouter>,
  );
}

function fillEvent(overrides: Partial<Record<string, string>> = {}) {
  const values: Record<string, string> = {
    'Event code': 'JAZZ-1',
    Name: 'Jazz Night',
    Venue: 'Town Hall',
    Category: 'concert',
    'Date and time': '2026-07-01T18:00',
    'Ticket price': '19.9',
    'Seats available': '120',
    ...overrides,
  };
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

describe('create an event', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows Create new event to an admin and sends a normal user home', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    renderAt('/', 'admin');
    expect(
      await screen.findByRole('link', { name: 'Create new event' }),
    ).toBeInTheDocument();

    cleanup();
    renderAt('/', 'user');
    expect(
      screen.queryByRole('link', { name: 'Create new event' }),
    ).not.toBeInTheDocument();

    cleanup();
    renderAt('/admin/events/new', 'user');
    expect(screen.getByRole('heading', { name: 'Path /' })).toBeInTheDocument();
  });

  it('has the event fields', () => {
    renderAt('/admin/events/new', 'admin');

    expect(screen.getByLabelText('Event code')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Venue')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Date and time')).toBeInTheDocument();
    expect(screen.getByLabelText('Ticket price')).toBeInTheDocument();
    expect(screen.getByLabelText('Seats available')).toBeInTheDocument();
  });

  it('sends the event as UTC and shows it on /events after 201', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return Promise.resolve(jsonResponse(201, created));
      }
      return Promise.resolve(jsonResponse(200, [created]));
    });
    renderAt('/admin/events/new', 'admin');
    fillEvent();
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        (call) => call[1]?.method === 'POST',
      );
      expect(post?.[0]).toBe('http://localhost:4000/api/events');
      expect(JSON.parse(String(post?.[1].body))).toEqual({
        eventCode: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Town Hall',
        category: 'concert',
        dateTime: '2026-07-01T18:00:00.000Z',
        ticketPrice: 19.9,
        seatsAvailable: 120,
      });
    });
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Path /events' }),
    ).toBeInTheDocument();
  });

  it('shows a clear message and does not call fetch when a required field is empty', () => {
    renderAt('/admin/events/new', 'admin');
    fillEvent({ Name: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Event code, name, venue, category, date and time, ticket price, and seats are required',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stays on the form and shows Event code already exists after a 409', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { message: 'Event code already exists' }),
    );
    renderAt('/admin/events/new', 'admin');
    fillEvent();
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event code already exists',
    );
    expect(screen.getByLabelText('Event code')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Path /admin/events/new' }),
    ).toBeInTheDocument();
  });
});
