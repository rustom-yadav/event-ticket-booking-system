import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { loginAccount } from '../api';
import { storeToken } from '../session';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

function readNotice(state: unknown): string {
  if (!state || typeof state !== 'object' || !('notice' in state)) {
    return '';
  }

  const notice = state.notice;
  return typeof notice === 'string' ? notice : '';
}

export function LoginPage() {
  const navigate = useNavigate();
  const notice = readNotice(useLocation().state);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const token = await loginAccount({ email, password });
      storeToken(token);
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed');
    }
  }

  return (
    <section className="surface mx-auto w-full max-w-md">
      <h1 className="font-heading text-3xl font-semibold">Sign in</h1>
      {notice ? <p className="mt-4 text-sm text-confirmed">{notice}</p> : null}
      <form className="mt-6 grid gap-4" noValidate onSubmit={onSubmit}>
        <label className="grid gap-2 text-sm font-medium">
          Email
          <input
            className={controlClass}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Password
          <input
            className={controlClass}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <button className="btn btn-primary" type="submit">
          Sign in
        </button>
      </form>
    </section>
  );
}
