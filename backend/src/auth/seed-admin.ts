import bcrypt from 'bcrypt';
import { User } from '../users/user.model.js';

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`${name} is required`);
  }
  return value;
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function seedAdmin(): Promise<void> {
  const email = required('ADMIN_EMAIL');
  const password = required('ADMIN_PASSWORD');

  try {
    await User.init();
    await User.create({
      name: 'Admin',
      email,
      password: await bcrypt.hash(password, 10),
      role: 'admin',
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      return;
    }
    throw error;
  }
}
