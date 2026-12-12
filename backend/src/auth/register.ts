import bcrypt from 'bcrypt';
import { z } from 'zod';
import { User } from '../users/user.model.js';

const requiredMessage = 'Name, email, and password are required';

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().min(1),
  password: z.string().min(1),
});

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: 'user';
};

export type RegisterResult =
  | { ok: true; user: PublicUser }
  | { ok: false; status: 400 | 409; message: string };

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function registerUser(body: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, status: 400, message: requiredMessage };
  }

  if (parsed.data.password.length < 8) {
    return {
      ok: false,
      status: 400,
      message: 'Password must be at least 8 characters',
    };
  }

  if (!z.email().safeParse(parsed.data.email).success) {
    return { ok: false, status: 400, message: 'Email is invalid' };
  }

  try {
    await User.init();
    const password = await bcrypt.hash(parsed.data.password, 10);
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      password,
      role: 'user',
    });

    return {
      ok: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: 'user',
      },
    };
  } catch (error) {
    if (isDuplicateKey(error)) {
      return {
        ok: false,
        status: 409,
        message: 'Email is already registered',
      };
    }
    throw error;
  }
}
