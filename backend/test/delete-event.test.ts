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

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(eventBody);

    const response = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('admin')}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(
      await mongoose.connection.collection('events').countDocuments(),
    ).toBe(0);
  });

  it('rejects a normal user', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(eventBody);

    const response = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ message: 'Admin access required' });
    expect(
      await mongoose.connection.collection('events').countDocuments(),
    ).toBe(1);
  });

  it('returns 404 for an unknown id', async () => {
    const response = await request(app)
      .delete('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${tokenFor('admin')}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Event not found' });
  });
});
