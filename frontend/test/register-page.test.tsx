import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const fetchMock = vi.fn();

function renderRegister() {
  render(
    <MemoryRouter initialEntries={['/register']}>
      <App />
    </MemoryRouter>,
  );
}

function fillAccount(password = 'password1') {
  fireEvent.change(screen.getByLabelText('Name'), {
    target: { value: 'Ada Lovelace' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'ada@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: password },
  });
}

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe('register', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('has name, email, password, and a Create account button', () => {
    renderRegister();

    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create account' }),
    ).toBeInTheDocument();
  });

  it('shows a required message and does not call fetch when the form is empty', () => {
    renderRegister();

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Name, email, and password are required',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows a password message and does not call fetch when the password is shorter than 8 characters', () => {
    renderRegister();
    fillAccount('1234567');

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Password must be at least 8 characters',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the typed name, email, and password to POST /api/auth/register', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: '1' }));
    renderRegister();
    fillAccount();

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:4000/api/auth/register');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password1',
    });
  });

  it('goes to sign in and shows Account created after a 201', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(201, {
        id: '1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'user',
      }),
    );
    renderRegister();
    fillAccount();

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('Account created. Sign in.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument();
  });

  it('stays on the form and shows the server message after a 409', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { message: 'Email is already registered' }),
    );
    renderRegister();
    fillAccount();

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email is already registered',
    );
    expect(
      screen.getByRole('heading', { name: 'Create account' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Account created. Sign in.'),
    ).not.toBeInTheDocument();
  });
});
