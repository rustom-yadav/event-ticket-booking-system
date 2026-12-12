import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});
const user = jwt.sign({ userId: 'user-1', role: 'user' }, 'test-secret', {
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

async function seatsOf(id: string): Promise<number> {
  const stored = await mongoose.connection
    .collection('events')
    .findOne({ _id: new mongoose.Types.ObjectId(id) });
  return Number(stored?.seatsAvailable);
}

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats for an admin', async () => {
    const created = await createEvent();
    const response = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(60);
    expect(await seatsOf(created.body.id as string)).toBe(60);
  });

  it('rejects a normal user', async () => {
    const created = await createEvent();
    const response = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', `Bearer ${user}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ message: 'Admin access required' });
    expect(await seatsOf(created.body.id as string)).toBe(10);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['a fraction', { seats: 1.5 }],
    ['a missing number', {}],
  ])('rejects %s', async (_label, body) => {
    const created = await createEvent();
    const response = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', `Bearer ${admin}`)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'Seats must be a whole number of at least 1',
    });
    expect(await seatsOf(created.body.id as string)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/add-seats')
      .set('Authorization', `Bearer ${admin}`)
      .send({ seats: 50 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Event not found' });
  });
});
