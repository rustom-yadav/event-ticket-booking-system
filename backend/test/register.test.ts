import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

const validBody = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'password1',
};

async function storedUsers(): Promise<
  Array<{ name?: string; password?: string; _id?: unknown }>
> {
  return mongoose.connection.collection('users').find().toArray() as Promise<
    Array<{ name?: string; password?: string; _id?: unknown }>
  >;
}

describe('POST /api/auth/register', () => {
  it('stores a bcrypt password and returns the public profile', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(validBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      name: validBody.name,
      email: validBody.email,
      role: 'user',
    });
    expect(response.body).not.toHaveProperty('password');

    const users = await storedUsers();
    expect(users).toHaveLength(1);
    const stored = users[0];
    expect(stored?.password).not.toBe(validBody.password);
    expect(
      await bcrypt.compare(validBody.password, String(stored?.password)),
    ).toBe(true);
    expect(response.body.id).toBe(String(stored?._id));
  });

  it.each([
    ['name', { email: validBody.email, password: validBody.password }],
    ['email', { name: validBody.name, password: validBody.password }],
    ['password', { name: validBody.name, email: validBody.email }],
  ])('rejects a body missing %s and stores nothing', async (_field, body) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'Name, email, and password are required',
    });
    expect(await storedUsers()).toHaveLength(0);
  });

  it('rejects a password shorter than 8 characters and stores nothing', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, password: '1234567' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'Password must be at least 8 characters',
    });
    expect(await storedUsers()).toHaveLength(0);
  });

  it('rejects an invalid email and stores nothing', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Email is invalid' });
    expect(await storedUsers()).toHaveLength(0);
  });

  it('rejects a second register with the same email', async () => {
    await request(app).post('/api/auth/register').send(validBody);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, name: 'Another Ada' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'Email is already registered' });

    const users = await storedUsers();
    expect(users).toHaveLength(1);
    expect(users[0]?.name).toBe(validBody.name);
  });
});
