import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

function tokenFor(role: 'admin' | 'user'): string {
  return jwt.sign({ userId: `${role}-1`, role }, 'test-secret', {
    expiresIn: '1d',
  });
}

const eventBody = {
  eventCode: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'concert',
  dateTime: '2026-07-01T18:00:00.000Z',
  ticketPrice: 25,
  seatsAvailable: 40,
};

const updateBody = {
  eventCode: 'JAZZ-1',
  name: 'Late Jazz',
  venue: 'River Hall',
  category: 'theatre',
  dateTime: '2026-08-01T18:00:00.000Z',
  ticketPrice: 30,
};

async function createEvent() {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${tokenFor('admin')}`)
    .send(eventBody);
}

describe('PUT /api/events/:id', () => {
  it('lets an admin change the event details', async () => {
    const created = await createEvent();
    const response = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(updateBody);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: created.body.id,
      ...updateBody,
      seatsAvailable: 40,
    });
  });

  it('does not change seats when the body includes seatsAvailable', async () => {
    const created = await createEvent();
    const response = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send({ ...updateBody, seatsAvailable: 1 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(40);
    const stored = await mongoose.connection
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(created.body.id as string) });
    expect(stored?.seatsAvailable).toBe(40);
  });

  it('rejects a normal user', async () => {
    const created = await createEvent();
    const response = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('user')}`)
      .send(updateBody);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ message: 'Admin access required' });
    const stored = await mongoose.connection
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(created.body.id as string) });
    expect(stored?.name).toBe('Jazz Night');
  });

  it('returns 404 for an unknown id', async () => {
    const response = await request(app)
      .put('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(updateBody);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Event not found' });
  });

  it.each([
    ['category', { category: 'opera' }, 'category'],
    ['dateTime', { dateTime: 'not-a-date' }, 'dateTime'],
    ['ticketPrice', { ticketPrice: -5 }, 'ticketPrice'],
    ['eventCode', { eventCode: '   ' }, 'eventCode'],
  ])(
    'rejects an invalid %s and leaves the event unchanged',
    async (_label, override, field) => {
      const created = await createEvent();
      const response = await request(app)
        .put(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${tokenFor('admin')}`)
        .send({ ...updateBody, ...override });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain(field);
      const stored = await mongoose.connection.collection('events').findOne({
        _id: new mongoose.Types.ObjectId(created.body.id as string),
      });
      expect(stored?.name).toBe('Jazz Night');
      expect(stored?.seatsAvailable).toBe(40);
    },
  );
});
