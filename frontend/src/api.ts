const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';

type ErrorBody = {
  message?: string;
};

export async function registerAccount(body: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const response = await fetch(`${apiUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (response.ok) {
    return;
  }

  const payload = (await response.json().catch(() => ({}))) as ErrorBody;
  throw new Error(payload.message || 'Request failed');
}
