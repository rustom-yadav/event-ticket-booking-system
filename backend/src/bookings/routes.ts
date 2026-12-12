import { Router } from 'express';
import { currentUser, requireAuth } from '../auth/require-auth.js';
import { listMyBookings } from './list-bookings.js';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get('/me', async (req, res, next) => {
  try {
    const bookings = await listMyBookings(currentUser(res).userId);
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
});
