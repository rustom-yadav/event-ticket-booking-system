import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { readJwtConfig } from '../config.js';

export type AuthUser = {
  userId: string;
  role: string;
};

const message = 'Authentication required';

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ')
    ? header.slice('Bearer '.length).trim()
    : '';
  if (token === '') {
    res.status(401).json({ message });
    return;
  }

  try {
    const payload = jwt.verify(token, readJwtConfig().jwtSecret);
    if (
      typeof payload === 'string' ||
      typeof payload.userId !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      res.status(401).json({ message });
      return;
    }
    res.locals.user = {
      userId: payload.userId,
      role: payload.role,
    } satisfies AuthUser;
    next();
  } catch {
    res.status(401).json({ message });
  }
}

export function currentUser(res: Response): AuthUser {
  return res.locals.user as AuthUser;
}
