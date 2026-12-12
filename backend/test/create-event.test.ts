import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const eventBody = {
  eventCode: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'concert',
  dateTime: '2026-07-01T18:00:00.000Z',
  ticketPrice: 25,
  seatsAvailable: 100,
};

function tokenFor(role: 'admin' | 'user'): string {
  return jwt.sign({ userId: 'user-1', role }, 'test-secret', {
    expiresIn: '1d',
  });
}

async function eventCount(): Promise<number> {
  return mongoose.connection.collection('events').countDocuments();
}

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(eventBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      ...eventBody,
    });
  });

  it('stores a trimmed uppercase event code', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send({ ...eventBody, eventCode: '  jazz-1 ' });

    expect(response.status).toBe(201);
    expect(response.body.eventCode).toBe('JAZZ-1');

    const stored = await mongoose.connection.collection('events').findOne({});
    expect(stored?.eventCode).toBe('JAZZ-1');
  });

  it('rejects an event code that is empty after trimming', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send({ ...eventBody, eventCode: '   ' });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('eventCode');
    expect(await eventCount()).toBe(0);
  });

  it('rejects a normal user', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('user')}`)
      .send(eventBody);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ message: 'Admin access required' });
    expect(await eventCount()).toBe(0);
  });

  it.each([
    ['name', { name: undefined }, 'name'],
    ['category', { category: 'opera' }, 'category'],
    ['dateTime', { dateTime: 'not-a-date' }, 'dateTime'],
    ['ticketPrice', { ticketPrice: -1 }, 'ticketPrice'],
    ['seatsAvailable', { seatsAvailable: 1.5 }, 'seatsAvailable'],
  ])(
    'rejects an invalid %s and stores nothing',
    async (_label, override, field) => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${tokenFor('admin')}`)
        .send({ ...eventBody, ...override });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain(field);
      expect(await eventCount()).toBe(0);
    },
  );
});
