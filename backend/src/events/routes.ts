import { Router } from 'express';
import { requireAuth } from '../auth/require-auth.js';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);
