import { Router } from 'express';
import { currentUser, requireAuth } from '../auth/require-auth.js';
import { cancelBooking } from './cancel-booking.js';
import { listMyBookings } from './list-bookings.js';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.post('/:id/cancel', async (req, res, next) => {
  try {
    const result = await cancelBooking(currentUser(res).userId, req.params.id);
    if (!result.ok) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    res.status(200).json(result.booking);
  } catch (error) {
    next(error);
  }
});

bookingsRouter.get('/me', async (req, res, next) => {
  try {
    const bookings = await listMyBookings(currentUser(res).userId);
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
});
