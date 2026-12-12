import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const now = '2026-06-15T12:00:00.000Z';

function tokenFor(role: 'admin' | 'user'): string {
  return jwt.sign({ userId: `${role}-1`, role }, 'test-secret', {
    expiresIn: '1d',
  });
}

async function createEvent(eventCode: string, dateTime: string) {
  await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${tokenFor('admin')}`)
    .send({
      eventCode,
      name: eventCode,
      venue: 'Town Hall',
      category: 'concert',
      dateTime,
      ticketPrice: 25,
      seatsAvailable: 10,
    });
}

describe('GET /api/events', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns upcoming events soonest first', async () => {
    await createEvent('PAST', '2026-06-01T12:00:00.000Z');
    await createEvent('LATER', '2026-08-01T12:00:00.000Z');
    await createEvent('SOON', '2026-07-01T12:00:00.000Z');

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(200);
    expect(
      response.body.map((event: { eventCode: string }) => event.eventCode),
    ).toEqual(['SOON', 'LATER']);
  });

  it('omits an event at the current time', async () => {
    await createEvent('NOW', now);

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('rejects a request without a token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });
});
