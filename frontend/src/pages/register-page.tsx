import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerAccount } from '../api';

const controlClass =
  'rounded-md border border-white/15 bg-page px-3 py-2 text-ink';

export function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const account = {
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
    };

    if (!account.name || !account.email || !account.password) {
      setError('Name, email, and password are required');
      return;
    }

    if (account.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    try {
      await registerAccount(account);
      navigate('/login', { state: { notice: 'Account created. Sign in.' } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed');
    }
  }

  return (
    <section className="surface mx-auto w-full max-w-md">
      <h1 className="font-heading text-3xl font-semibold">Create account</h1>
      <form className="mt-6 grid gap-4" noValidate onSubmit={onSubmit}>
        <label className="grid gap-2 text-sm font-medium">
          Name
          <input
            className={controlClass}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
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
            autoComplete="new-password"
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
          Create account
        </button>
      </form>
    </section>
  );
}
