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
const user = jwt.sign({ userId: 'user-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});

const events = [
  {
    eventCode: 'OLD',
    name: 'Old Jazz',
    venue: 'Town Hall',
    category: 'concert',
    dateTime: '2026-06-01T12:00:00.000Z',
    ticketPrice: 10,
    seatsAvailable: 10,
  },
  {
    eventCode: 'MID',
    name: 'Archive',
    venue: 'Archive Hall',
    category: 'theatre',
    dateTime: '2026-06-10T12:00:00.000Z',
    ticketPrice: 15,
    seatsAvailable: 10,
  },
  {
    eventCode: 'JAZZ',
    name: 'Jazz Night',
    venue: 'Town Hall',
    category: 'concert',
    dateTime: '2026-07-01T12:00:00.000Z',
    ticketPrice: 25,
    seatsAvailable: 10,
  },
  {
    eventCode: 'ROCK',
    name: 'Rock Show',
    venue: 'Jazz Club',
    category: 'sports',
    dateTime: '2026-08-01T12:00:00.000Z',
    ticketPrice: 40,
    seatsAvailable: 10,
  },
];

async function seedEvents() {
  for (const event of events) {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin}`)
      .send(event);
  }
}

function codes(body: Array<{ eventCode: string }>): string[] {
  return body.map((event) => event.eventCode);
}

describe('GET /api/events/search', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches part of the name and venue, ignoring case', async () => {
    await seedEvents();

    const byName = await request(app)
      .get('/api/events/search')
      .query({ name: 'jAzZ' })
      .set('Authorization', `Bearer ${user}`);
    const byVenue = await request(app)
      .get('/api/events/search')
      .query({ venue: 'jAzZ' })
      .set('Authorization', `Bearer ${user}`);

    expect(byName.status).toBe(200);
    expect(codes(byName.body)).toEqual(['JAZZ']);
    expect(byVenue.status).toBe(200);
    expect(codes(byVenue.body)).toEqual(['ROCK']);
  });

  it('matches only the given category', async () => {
    await seedEvents();
    const response = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert' })
      .set('Authorization', `Bearer ${user}`);

    expect(response.status).toBe(200);
    expect(codes(response.body)).toEqual(['JAZZ']);
  });

  it('includes the minimum and maximum price', async () => {
    await seedEvents();
    const response = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 25, maxPrice: 40 })
      .set('Authorization', `Bearer ${user}`);

    expect(response.status).toBe(200);
    expect(codes(response.body)).toEqual(['JAZZ', 'ROCK']);
  });

  it('omits a past event when no date bound is given', async () => {
    await seedEvents();
    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'jazz' })
      .set('Authorization', `Bearer ${user}`);

    expect(response.status).toBe(200);
    expect(codes(response.body)).not.toContain('OLD');
  });

  it('includes a past event inside an inclusive date range', async () => {
    await seedEvents();
    const response = await request(app)
      .get('/api/events/search')
      .query({
        from: '2026-06-01T12:00:00.000Z',
        to: '2026-06-10T12:00:00.000Z',
      })
      .set('Authorization', `Bearer ${user}`);

    expect(response.status).toBe(200);
    expect(codes(response.body)).toEqual(['OLD', 'MID']);
  });

  it('rejects a request without a token', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });
});
