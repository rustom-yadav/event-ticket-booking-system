import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { readJwtConfig } from '../config.js';
import { User } from '../users/user.model.js';

const invalidMessage = 'Invalid email or password';

const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

export type LoginResult =
  { ok: true; token: string } | { ok: false; status: 401; message: string };

export async function loginUser(body: unknown): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, status: 401, message: invalidMessage };
  }

  const user = await User.findOne({ email: parsed.data.email });
  if (user === null) {
    return { ok: false, status: 401, message: invalidMessage };
  }

  const matches = await bcrypt.compare(parsed.data.password, user.password);
  if (!matches) {
    return { ok: false, status: 401, message: invalidMessage };
  }

  const { jwtSecret, jwtExpiresIn } = readJwtConfig();
  const token = jwt.sign(
    { userId: String(user._id), role: user.role },
    jwtSecret,
    { expiresIn: jwtExpiresIn as SignOptions['expiresIn'] },
  );

  return { ok: true, token };
}
