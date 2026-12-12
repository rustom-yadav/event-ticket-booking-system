import jwt from 'jsonwebtoken';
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

describe('GET /api/events/:id', () => {
  it('returns the stored event to a logged-in user', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(eventBody);

    const response = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(created.body);
    expect(response.body.seatsAvailable).toBe(40);
  });

  it('rejects a request without a token', async () => {
    const response = await request(app).get(
      '/api/events/507f1f77bcf86cd799439011',
    );

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });

  it('returns 404 for an unknown id', async () => {
    const response = await request(app)
      .get('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Event not found' });
  });
});
