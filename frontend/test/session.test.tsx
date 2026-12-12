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

const mixedPayload = 'eyJyb2xlIjoidXNlciIsInVzZXJJZCI6Ij8_Pj5-fi8vKysifQ';

function tokenFor(payload: { userId: string; role: string }) {
  const segment = btoa(JSON.stringify(payload))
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

function mockLogin(status: number, body: unknown) {
  fetchMock.mockImplementation((url: string) => {
    if (String(url).endsWith('/api/auth/login')) {
      return Promise.resolve(jsonResponse(status, body));
    }

    return Promise.resolve(jsonResponse(200, []));
  });
}

function CurrentPath() {
  const { pathname } = useLocation();
  return <h2>Path {pathname}</h2>;
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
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

function fillLogin() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'ada@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'password1' },
  });
}

describe('session', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('sends the typed email and password to POST /api/auth/login', async () => {
    mockLogin(200, {
      token: tokenFor({ userId: 'user-1', role: 'user' }),
    });
    renderAt('/login');
    fillLogin();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
        'http://localhost:4000/api/auth/login',
      );
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:4000/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'ada@example.com',
      password: 'password1',
    });
  });

  it('stores a 200 token and goes to the home page', async () => {
    const token = tokenFor({ userId: 'user-1', role: 'user' });
    mockLogin(200, { token });
    renderAt('/login');
    fillLogin();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBe(token);
      expectPath('/');
    });
  });

  it('stays on sign in and stores nothing after a 401', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, { message: 'Invalid email or password' }),
    );
    renderAt('/login');
    fillLogin();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    );
    expect(localStorage.getItem('token')).toBeNull();
    expectPath('/login');
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('sends a logged-out visit to home, events, or bookings back to sign in', () => {
    renderAt('/');
    expectPath('/login');

    cleanup();
    renderAt('/events');
    expectPath('/login');

    cleanup();
    renderAt('/bookings');
    expectPath('/login');
  });

  it('removes the token and goes to sign in when logging out', async () => {
    localStorage.setItem('token', tokenFor({ userId: 'user-1', role: 'user' }));
    renderAt('/events');
    await waitFor(() => {
      expect(fetchMock.mock.calls.length).toBeGreaterThan(0);
    });
    const callsBeforeLogout = fetchMock.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(localStorage.getItem('token')).toBeNull();
    expectPath('/login');
    expect(fetchMock).toHaveBeenCalledTimes(callsBeforeLogout);
  });

  it('keeps Events and My bookings after refresh for a user token', () => {
    localStorage.setItem('token', tokenFor({ userId: 'user-1', role: 'user' }));
    renderAt('/');

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'My bookings' }),
    ).toBeInTheDocument();
  });

  it('reads the role when the payload contains both - and _', () => {
    expect(mixedPayload).toContain('-');
    expect(mixedPayload).toContain('_');
    localStorage.setItem('token', `aaa.${mixedPayload}.bbb`);
    renderAt('/');

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBe(`aaa.${mixedPayload}.bbb`);
  });
});
