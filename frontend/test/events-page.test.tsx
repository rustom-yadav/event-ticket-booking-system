import { render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();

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

const talk = {
  id: 'event-2',
  eventCode: 'TALK-2',
  name: 'City Talk',
  venue: 'Library',
  category: 'conference',
  dateTime: '2026-08-02T09:30:00.000Z',
  ticketPrice: 10,
  seatsAvailable: 40,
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

function renderEvents() {
  localStorage.setItem('token', userToken());
  render(
    <MemoryRouter initialEntries={['/events']}>
      <CurrentPath />
      <App />
    </MemoryRouter>,
  );
}

function expectPath(pathname: string) {
  expect(
    screen.getByRole('heading', { name: `Path ${pathname}` }),
  ).toBeInTheDocument();
}

describe('upcoming events', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows Loading events while the list is pending', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderEvents();

    expect(screen.getByText('Loading events')).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:4000/api/events');
    expect(init.headers).toMatchObject({
      Authorization: `Bearer ${userToken()}`,
    });
  });

  it('shows the event name, venue, category, price, seats, and UTC time', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [jazz]));
    renderEvents();

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Town Hall')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText('19.90')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(document.querySelector('time')).toHaveAttribute(
      'dateTime',
      '2026-07-01T18:00:00.000Z',
    );
  });

  it('renders events in the order the API returns', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [talk, jazz]));
    renderEvents();

    expect(await screen.findByText('City Talk')).toBeInTheDocument();
    const names = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
      .filter((name) => name !== 'Path /events');
    expect(names).toEqual(['City Talk', 'Jazz Night']);
  });

  it('shows No upcoming events when the list is empty', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    renderEvents();

    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
  });

  it('shows a server message and stays on the page when loading fails', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, { message: 'Could not load events' }),
    );
    renderEvents();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load events',
    );
    expectPath('/events');
  });

  it('hides admin actions from a normal user', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [jazz]));
    renderEvents();

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Create new event' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add seats' }),
    ).not.toBeInTheDocument();
  });
});
