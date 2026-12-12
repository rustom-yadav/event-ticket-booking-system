import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const now = '2026-06-15T12:00:00.000Z';
const userId = 'user-1';
const user = jwt.sign({ userId, role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});
const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});

describe('POST /api/events/:id/book', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('books two tickets and lowers the seat count', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        eventCode: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Town Hall',
        category: 'concert',
        dateTime: '2026-07-01T18:00:00.000Z',
        ticketPrice: 25,
        seatsAvailable: 10,
      });

    const response = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      userId,
      eventId: created.body.id,
      tickets: 2,
      totalPrice: 50,
      bookedAt: now,
      status: 'confirmed',
      event: {
        id: created.body.id,
        name: 'Jazz Night',
        venue: 'Town Hall',
        dateTime: '2026-07-01T18:00:00.000Z',
      },
    });

    const stored = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${user}`);
    expect(stored.body.seatsAvailable).toBe(8);
  });
});
