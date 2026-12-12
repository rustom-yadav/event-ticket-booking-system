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

function renderAt(path: string, role?: string) {
  if (role) {
    localStorage.setItem('token', tokenFor(role));
  }
  render(
    <MemoryRouter initialEntries={[path]}>
      <CurrentPath />
      <App />
    </MemoryRouter>,
  );
}

describe('home landing page and navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows a welcoming landing page on / without loading events', () => {
    renderAt('/', 'user');

    expect(
      screen.getByRole('heading', { name: 'Welcome' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute(
      'href',
      '/events',
    );
    expect(screen.getByRole('link', { name: 'View bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    expect(
      screen.queryByRole('link', { name: 'Create new event' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Open event form' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Loading events')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lands both user and admin on / after login instead of /events', async () => {
    for (const role of ['user', 'admin']) {
      fetchMock.mockResolvedValue(jsonResponse(200, { token: tokenFor(role) }));
      renderAt('/login');

      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: `${role}@example.com` },
      });
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password1' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: 'Path /' }),
        ).toBeInTheDocument();
      });
      expect(
        screen.getByRole('heading', { name: 'Welcome' }),
      ).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);

      cleanup();
      localStorage.clear();
      fetchMock.mockReset();
    }
  });

  it('renames New event to Create new event and puts it first in admin navbar', () => {
    renderAt('/', 'admin');

    const nav = screen.getByRole('navigation');
    const items = Array.from(nav.querySelectorAll('a, button')).map(
      (element) => element.textContent,
    );

    expect(items[0]).toBe('Create new event');
    expect(items).toEqual([
      'Create new event',
      'Home',
      'Events',
      'My bookings',
      'Log out',
    ]);
    expect(
      screen.queryByRole('link', { name: 'New event' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open event form' }),
    ).toHaveAttribute('href', '/admin/events/new');
  });

  it('puts Home before Events and My bookings for a normal user', () => {
    renderAt('/', 'user');

    const nav = screen.getByRole('navigation');
    const items = Array.from(nav.querySelectorAll('a, button')).map(
      (element) => element.textContent,
    );

    expect(items).toEqual(['Home', 'Events', 'My bookings', 'Log out']);
  });
});
