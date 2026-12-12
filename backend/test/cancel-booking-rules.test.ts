import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';

const admin = jwt.sign({ userId: 'admin-1', role: 'admin' }, 'test-secret', {
  expiresIn: '1d',
});
const owner = jwt.sign({ userId: 'owner-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});
const other = jwt.sign({ userId: 'other-1', role: 'user' }, 'test-secret', {
  expiresIn: '1d',
});

async function createEvent(dateTime: string) {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${admin}`)
    .send({
      eventCode: `CODE-${dateTime}`,
      name: 'Jazz Night',
      venue: 'Town Hall',
      category: 'concert',
      dateTime,
      ticketPrice: 20,
      seatsAvailable: 10,
    });
  return response.body.id as string;
}

async function seatsOf(eventId: string): Promise<number> {
  const stored = await mongoose.connection.collection('events').findOne({
    _id: new mongoose.Types.ObjectId(eventId),
  });
  return Number(stored?.seatsAvailable);
}

async function bookingStatus(bookingId: string): Promise<string> {
  const stored = await mongoose.connection.collection('bookings').findOne({
    _id: new mongoose.Types.ObjectId(bookingId),
  });
  return String(stored?.status);
}

describe('POST /api/bookings/:id/cancel rules', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects another user', async () => {
    const eventId = await createEvent('2026-07-01T18:00:00.000Z');
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 2 });

    const response = await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${other}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      message: 'You can only cancel your own booking',
    });
    expect(await bookingStatus(booked.body.id as string)).toBe('confirmed');
    expect(await seatsOf(eventId)).toBe(8);
  });

  it('rejects a cancel after the event has started', async () => {
    const eventId = await createEvent('2026-07-01T18:00:00.000Z');
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 2 });
    vi.setSystemTime(new Date('2026-07-01T18:00:00.000Z'));

    const response = await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'This event has already started',
    });
    expect(await bookingStatus(booked.body.id as string)).toBe('confirmed');
    expect(await seatsOf(eventId)).toBe(8);
  });

  it('rejects a second cancel', async () => {
    const eventId = await createEvent('2026-07-01T18:00:00.000Z');
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ tickets: 2 });
    await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${owner}`);

    const response = await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'This booking is already cancelled',
    });
    expect(await bookingStatus(booked.body.id as string)).toBe('cancelled');
    expect(await seatsOf(eventId)).toBe(10);
  });

  it('returns 404 for an unknown id', async () => {
    const response = await request(app)
      .post('/api/bookings/507f1f77bcf86cd799439011/cancel')
      .set('Authorization', `Bearer ${owner}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Booking not found' });
  });
});
