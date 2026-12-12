import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});

function userToken(userId: string): string {
  return jwt.sign({ userId, role: 'user' }, 'test-secret', { expiresIn: '1d' });
}

async function createEvent(eventCode: string, dateTime: string) {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${admin}`)
    .send({
      eventCode,
      name: eventCode,
      venue: 'Town Hall',
      category: 'concert',
      dateTime,
      ticketPrice: 20,
      seatsAvailable: 10,
    });
  return response.body.id as string;
}

describe('GET /api/bookings/me', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns only that user bookings, newest first', async () => {
    const first = await createEvent('ONE', '2026-07-01T18:00:00.000Z');
    const second = await createEvent('TWO', '2026-08-01T18:00:00.000Z');
    const owner = userToken('owner');
    const other = userToken('other');

    await request(app)
      .post(`/api/events/${first}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 1 });
    vi.setSystemTime(new Date('2026-06-15T13:00:00.000Z'));
    await request(app)
      .post(`/api/events/${second}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 2 });
    await request(app)
      .post(`/api/events/${first}/book`)
      .set('Authorization', `Bearer ${other}`)
      .send({ tickets: 1 });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toMatchObject({
      userId: 'owner',
      eventId: second,
      tickets: 2,
      totalPrice: 40,
      status: 'confirmed',
      bookedAt: '2026-06-15T13:00:00.000Z',
      event: {
        id: second,
        name: 'TWO',
        venue: 'Town Hall',
        dateTime: '2026-08-01T18:00:00.000Z',
      },
    });
    expect(response.body[1].eventId).toBe(first);
    expect(
      response.body.map((booking: { userId: string }) => booking.userId),
    ).toEqual(['owner', 'owner']);
  });

  it('keeps a booking after its event is deleted and returns a null event', async () => {
    const eventId = await createEvent('GONE', '2026-07-01T18:00:00.000Z');
    const owner = userToken('owner');
    await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 1 });
    await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${admin}`);

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].event).toBeNull();
    expect(response.body[0].status).toBe('confirmed');
  });

  it('rejects a request without a token', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });
});
