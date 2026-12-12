import type { NextFunction, Request, Response } from 'express';
import { currentUser } from './require-auth.js';

export function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (currentUser(res).role !== 'admin') {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }
  next();
}
