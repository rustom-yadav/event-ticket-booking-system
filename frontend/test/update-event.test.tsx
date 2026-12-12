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

const stored = {
  id: 'event-1',
  eventCode: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'concert',
  dateTime: '2026-07-01T18:00:00.000Z',
  ticketPrice: 19.9,
  seatsAvailable: 120,
};

const updated = {
  ...stored,
  name: 'Jazz Late',
  ticketPrice: 25,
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

describe('update an event', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(jsonResponse(200, [stored]));
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows Edit to an admin and sends a normal user home', async () => {
    renderAt('/events', 'admin');
    expect(
      await screen.findByRole('link', { name: 'Edit' }),
    ).toBeInTheDocument();

    cleanup();
    renderAt('/events', 'user');
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Edit' }),
    ).not.toBeInTheDocument();

    cleanup();
    renderAt('/admin/events/event-1/edit', 'user');
    expect(screen.getByRole('heading', { name: 'Path /' })).toBeInTheDocument();
  });

  it('fills the form from the stored event and shows seats as text', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).endsWith('/api/events/event-1')) {
        return Promise.resolve(jsonResponse(200, stored));
      }
      return Promise.resolve(jsonResponse(200, [stored]));
    });
    renderAt('/admin/events/event-1/edit', 'admin');

    expect(await screen.findByLabelText('Event code')).toHaveValue('JAZZ-1');
    expect(screen.getByLabelText('Name')).toHaveValue('Jazz Night');
    expect(screen.getByLabelText('Venue')).toHaveValue('Town Hall');
    expect(screen.getByLabelText('Category')).toHaveValue('concert');
    expect(screen.getByLabelText('Date and time')).toHaveValue(
      '2026-07-01T18:00',
    );
    expect(screen.getByLabelText('Ticket price')).toHaveValue('19.9');
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'http://localhost:4000/api/events/event-1',
    );
  });

  it('sends the update without seats and shows the new values on /events', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return Promise.resolve(jsonResponse(200, updated));
      }
      if (String(url).endsWith('/api/events')) {
        return Promise.resolve(jsonResponse(200, [updated]));
      }
      return Promise.resolve(jsonResponse(200, stored));
    });
    renderAt('/admin/events/event-1/edit', 'admin');
    expect(await screen.findByLabelText('Name')).toHaveValue('Jazz Night');

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Jazz Late' },
    });
    fireEvent.change(screen.getByLabelText('Ticket price'), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save event' }));

    await waitFor(() => {
      const put = fetchMock.mock.calls.find(
        (call) => call[1]?.method === 'PUT',
      );
      expect(put?.[0]).toBe('http://localhost:4000/api/events/event-1');
      expect(JSON.parse(String(put?.[1].body))).toEqual({
        eventCode: 'JAZZ-1',
        name: 'Jazz Late',
        venue: 'Town Hall',
        category: 'concert',
        dateTime: '2026-07-01T18:00:00.000Z',
        ticketPrice: 25,
      });
      expect(String(put?.[1].body)).not.toContain('seatsAvailable');
    });
    expect(await screen.findByText('Jazz Late')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Path /events' }),
    ).toBeInTheDocument();
  });

  it('shows Event not found when the event is missing', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, { message: 'Event not found' }),
    );
    renderAt('/admin/events/missing/edit', 'admin');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event not found',
    );
  });

  it('stays on the form when the event code already exists', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return Promise.resolve(
          jsonResponse(409, { message: 'Event code already exists' }),
        );
      }
      return Promise.resolve(jsonResponse(200, stored));
    });
    renderAt('/admin/events/event-1/edit', 'admin');
    expect(await screen.findByLabelText('Event code')).toHaveValue('JAZZ-1');

    fireEvent.click(screen.getByRole('button', { name: 'Save event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event code already exists',
    );
    expect(screen.getByLabelText('Event code')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Path /admin/events/event-1/edit' }),
    ).toBeInTheDocument();
  });
});
