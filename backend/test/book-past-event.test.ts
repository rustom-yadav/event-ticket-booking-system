import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const now = '2026-06-15T12:00:00.000Z';
const user = jwt.sign({ userId: 'user-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});
const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});

async function createEvent(dateTime: string) {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${admin}`)
    .send({
      eventCode: `CODE-${dateTime}`,
      name: 'Jazz Night',
      venue: 'Town Hall',
      category: 'concert',
      dateTime,
      ticketPrice: 25,
      seatsAvailable: 10,
    });
}

describe('POST /api/events/:id/book past event', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['before now', '2026-06-01T12:00:00.000Z'],
    ['at the current time', now],
  ])('rejects an event %s', async (_label, dateTime) => {
    const created = await createEvent(dateTime);
    const response = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'This event has already started',
    });
    expect(
      await mongoose.connection.collection('bookings').countDocuments(),
    ).toBe(0);
    const stored = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${user}`);
    expect(stored.body.seatsAvailable).toBe(10);
  });
});
