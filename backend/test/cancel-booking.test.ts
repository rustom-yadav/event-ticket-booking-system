import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const now = '2026-06-15T12:00:00.000Z';
const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});
const owner = jwt.sign({ userId: 'owner-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});

describe('POST /api/bookings/:id/cancel', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('cancels the owner booking and returns the seats', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        eventCode: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Town Hall',
        category: 'concert',
        dateTime: '2026-07-01T18:00:00.000Z',
        ticketPrice: 20,
        seatsAvailable: 10,
      });
    const booked = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 2 });

    const response = await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('cancelled');
    expect(response.body.tickets).toBe(2);

    const stored = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${owner}`);
    expect(stored.body.seatsAvailable).toBe(10);
  });
});
