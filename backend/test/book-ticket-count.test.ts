import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const user = jwt.sign({ userId: 'user-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});
const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});

async function createEvent() {
  return request(app)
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
}

async function bookingCount(): Promise<number> {
  return mongoose.connection.collection('bookings').countDocuments();
}

describe('POST /api/events/:id/book ticket count', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['zero', 0],
    ['a fraction', 1.5],
    ['not a number', 'two'],
  ])('rejects %s', async (_label, tickets) => {
    const created = await createEvent();
    const response = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'Tickets must be a whole number of at least 1',
    });
    expect(await bookingCount()).toBe(0);
    const stored = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${user}`);
    expect(stored.body.seatsAvailable).toBe(10);
  });

  it('rejects more tickets than the seats available', async () => {
    const created = await createEvent();
    const response = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 11 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Not enough seats available' });
    expect(await bookingCount()).toBe(0);
    const stored = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${user}`);
    expect(stored.body.seatsAvailable).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/book')
      .set('Authorization', `Bearer ${user}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Event not found' });
    expect(await bookingCount()).toBe(0);
  });
});
