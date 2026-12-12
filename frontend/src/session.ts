const tokenKey = 'token';

export type Session = {
  token: string;
  role: string;
};

function decodeRole(token: string): string | null {
  const segment = token.split('.')[1];
  if (!segment) {
    return null;
  }

  try {
    const base64 = segment.replaceAll('-', '+').replaceAll('_', '/');
    const padding = (4 - (base64.length % 4)) % 4;
    const payload = JSON.parse(
      atob(base64.padEnd(base64.length + padding, '=')),
    ) as {
      role?: unknown;
    };
    return typeof payload.role === 'string' && payload.role
      ? payload.role
      : null;
  } catch {
    return null;
  }
}

export function readSession(): Session | null {
  const token = localStorage.getItem(tokenKey);
  if (!token) {
    return null;
  }

  const role = decodeRole(token);
  if (!role) {
    localStorage.removeItem(tokenKey);
    return null;
  }

  return { token, role };
}

export function storeToken(token: string): void {
  localStorage.setItem(tokenKey, token);
}

export function clearToken(): void {
  localStorage.removeItem(tokenKey);
}
