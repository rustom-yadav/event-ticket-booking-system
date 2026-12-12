import { Router } from 'express';
import { requireAuth } from '../auth/require-auth.js';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);
