import { Router } from 'express';
import { requireAdmin } from '../auth/require-admin.js';
import { requireAuth } from '../auth/require-auth.js';
import { readCreateEvent } from './create-event.js';
import { toEventResponse } from './event-response.js';
import { Event } from './event.model.js';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.post('/', requireAdmin, async (req, res, next) => {
  try {
    const parsed = readCreateEvent(req.body);
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.message });
      return;
    }
    const event = await Event.create(parsed.value);
    res.status(201).json(toEventResponse(event));
  } catch (error) {
    next(error);
  }
});
