import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const validBody = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'password1',
};

function readPayload(token: string): { userId?: string; role?: string } {
  const segment = token.split('.')[1];
  if (segment === undefined) {
    throw new Error('Token payload is missing');
  }
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as {
    userId?: string;
    role?: string;
  };
}

describe('POST /api/auth/login', () => {
  it('returns a token whose payload has the user id and role', async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send(validBody);

    const response = await request(app).post('/api/auth/login').send({
      email: validBody.email,
      password: validBody.password,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ token: expect.any(String) });

    const payload = readPayload(response.body.token as string);
    expect(payload.userId).toBe(registered.body.id);
    expect(payload.role).toBe('user');
  });

  it('rejects a wrong password', async () => {
    await request(app).post('/api/auth/register').send(validBody);

    const response = await request(app).post('/api/auth/login').send({
      email: validBody.email,
      password: 'wrong-password',
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Invalid email or password' });
  });

  it('rejects an email that is not registered', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: validBody.password,
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Invalid email or password' });
  });
});
