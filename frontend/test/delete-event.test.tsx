import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

describe('delete an event', () => {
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

  it('shows Delete to an admin and hides it from a normal user', async () => {
    renderHome('admin');
    expect(
      await screen.findByRole('button', { name: 'Delete' }),
    ).toBeInTheDocument();

    cleanup();
    renderHome('user');
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
  });

  it('asks Delete this event? and offers Delete and Keep', async () => {
    renderHome('admin');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(screen.getByText('Delete this event?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep' })).toBeInTheDocument();
  });

  it('leaves the event in place when Keep is chosen', async () => {
    renderHome('admin');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const callsBefore = fetchMock.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));

    expect(fetchMock).toHaveBeenCalledTimes(callsBefore);
    expect(screen.getByText('Jazz Night')).toBeInTheDocument();
    expect(screen.queryByText('Delete this event?')).not.toBeInTheDocument();
  });

  it('removes the event after a confirmed delete returns 204', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        return Promise.resolve({
          ok: true,
          status: 204,
          json: async () => ({}),
        });
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderHome('admin');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
    expect(screen.queryByText('Jazz Night')).not.toBeInTheDocument();
    const deleted = fetchMock.mock.calls.find(
      (call) => call[1]?.method === 'DELETE',
    );
    expect(deleted?.[0]).toBe('http://localhost:4000/api/events/event-1');
  });

  it('shows a server message and leaves the event when delete fails', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        return Promise.resolve(
          jsonResponse(500, { message: 'Could not delete the event' }),
        );
      }
      return Promise.resolve(jsonResponse(200, [jazz]));
    });
    renderHome('admin');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete the event',
    );
    expect(screen.getByText('Jazz Night')).toBeInTheDocument();
  });
});
