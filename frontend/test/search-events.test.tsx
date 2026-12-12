import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

function lastUrl() {
  return new URL(String(fetchMock.mock.calls.at(-1)?.[0]));
}

describe('event search', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(jsonResponse(200, [jazz]));
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('has the search fields and Search and Clear', async () => {
    renderEvents();

    expect(await screen.findByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Venue')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toBeInTheDocument();
    expect(screen.getByLabelText('To')).toBeInTheDocument();
    expect(screen.getByLabelText('Minimum price')).toBeInTheDocument();
    expect(screen.getByLabelText('Maximum price')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('sends only the filled filters to GET /api/events/search', async () => {
    renderEvents();
    expect(await screen.findByLabelText('Name')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Jazz' },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'concert' },
    });
    fireEvent.change(screen.getByLabelText('Minimum price'), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByLabelText('Maximum price'), {
      target: { value: '40' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(lastUrl().pathname).toBe('/api/events/search');
    });
    const params = lastUrl().searchParams;
    expect(params.get('name')).toBe('Jazz');
    expect(params.get('category')).toBe('concert');
    expect(params.get('minPrice')).toBe('10');
    expect(params.get('maxPrice')).toBe('40');
    expect(params.has('venue')).toBe(false);
    expect(params.has('from')).toBe(false);
    expect(params.has('to')).toBe(false);
  });

  it('sends a chosen from date as the start of that UTC day and to as the end', async () => {
    renderEvents();
    expect(await screen.findByLabelText('From')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-07-01' },
    });
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2026-07-31' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(lastUrl().pathname).toBe('/api/events/search');
    });
    expect(lastUrl().searchParams.get('from')).toBe('2026-07-01T00:00:00.000Z');
    expect(lastUrl().searchParams.get('to')).toBe('2026-07-31T23:59:59.999Z');
  });

  it('replaces the list with the matching events', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/api/events/search')) {
        return Promise.resolve(jsonResponse(200, [talk]));
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderEvents();
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'City' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('City Talk')).toBeInTheDocument();
    expect(screen.queryByText('Jazz Night')).not.toBeInTheDocument();
  });

  it('clears the fields and loads the upcoming events again', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/api/events/search')) {
        return Promise.resolve(jsonResponse(200, [talk]));
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderEvents();
    expect(await screen.findByLabelText('Name')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'City' },
    });
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Library' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('City Talk')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    await waitFor(() => {
      expect(lastUrl().pathname).toBe('/api/events');
    });
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText('Venue')).toHaveValue('');
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
  });

  it('shows a server message and stays on the page when search fails', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes('/api/events/search')) {
        return Promise.resolve(jsonResponse(500, { message: 'Search failed' }));
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderEvents();
    expect(await screen.findByLabelText('Name')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Jazz' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Search failed');
    expect(
      screen.getByRole('heading', { name: 'Path /events' }),
    ).toBeInTheDocument();
  });
});
