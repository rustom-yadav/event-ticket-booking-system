import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { seedAdmin } from '../src/auth/seed-admin.js';

process.env.ADMIN_EMAIL = 'admin@example.com';
process.env.ADMIN_PASSWORD = 'change-me-now';

describe('seedAdmin', () => {
  it('creates an admin from ADMIN_EMAIL and ADMIN_PASSWORD', async () => {
    await seedAdmin();

    const users = await mongoose.connection
      .collection('users')
      .find()
      .toArray();
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({
      email: 'admin@example.com',
      role: 'admin',
    });
    expect(
      await bcrypt.compare('change-me-now', String(users[0]?.password)),
    ).toBe(true);
  });

  it('does not create a second admin when run again', async () => {
    await seedAdmin();
    await seedAdmin();

    const users = await mongoose.connection
      .collection('users')
      .find()
      .toArray();
    expect(users).toHaveLength(1);
  });
});
