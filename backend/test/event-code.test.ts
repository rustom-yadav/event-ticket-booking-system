import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const adminToken = jwt.sign(
  { userId: 'admin-1', role: 'admin' },
  'test-secret',
  {
    expiresIn: '1d',
  },
);

const baseEvent = {
  eventCode: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'concert',
  dateTime: '2026-07-01T18:00:00.000Z',
  ticketPrice: 25,
  seatsAvailable: 40,
};

function auth(req: request.Test): request.Test {
  return req.set('Authorization', `Bearer ${adminToken}`);
}

async function createEvent(body: Record<string, unknown> = baseEvent) {
  return auth(request(app).post('/api/events')).send(body);
}

describe('event codes', () => {
  it('rejects a second event with the same code', async () => {
    const first = await createEvent({ ...baseEvent, eventCode: 'jazz-1' });
    const response = await createEvent({
      ...baseEvent,
      eventCode: ' JAZZ-1 ',
      name: 'Other Night',
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'Event code already exists' });
    expect(
      await mongoose.connection.collection('events').countDocuments(),
    ).toBe(1);
    const stored = await mongoose.connection.collection('events').findOne({});
    expect(stored?.eventCode).toBe('JAZZ-1');
    expect(stored?.name).toBe('Jazz Night');
    expect(String(stored?._id)).toBe(first.body.id);
  });

  it('rejects an update onto another event code', async () => {
    await createEvent({ ...baseEvent, eventCode: 'JAZZ-1' });
    const second = await createEvent({
      ...baseEvent,
      eventCode: 'ROCK-1',
      name: 'Rock Night',
    });

    const response = await auth(
      request(app).put(`/api/events/${second.body.id}`),
    ).send({
      eventCode: '  jazz-1 ',
      name: 'Stolen',
      venue: 'Town Hall',
      category: 'concert',
      dateTime: '2026-07-01T18:00:00.000Z',
      ticketPrice: 25,
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'Event code already exists' });
    const stored = await mongoose.connection
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(second.body.id as string) });
    expect(stored?.eventCode).toBe('ROCK-1');
    expect(stored?.name).toBe('Rock Night');
    expect(stored?.seatsAvailable).toBe(40);
  });

  it('allows an update that keeps the event code', async () => {
    const created = await createEvent();
    const response = await auth(
      request(app).put(`/api/events/${created.body.id}`),
    ).send({
      eventCode: ' jazz-1 ',
      name: 'Jazz Night',
      venue: 'Town Hall',
      category: 'concert',
      dateTime: '2026-07-01T18:00:00.000Z',
      ticketPrice: 30,
    });

    expect(response.status).toBe(200);
    expect(response.body.eventCode).toBe('JAZZ-1');
    expect(response.body.seatsAvailable).toBe(40);
    const stored = await mongoose.connection
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(created.body.id as string) });
    expect(stored?.eventCode).toBe('JAZZ-1');
    expect(stored?.seatsAvailable).toBe(40);
    expect(stored?.ticketPrice).toBe(30);
  });
});
