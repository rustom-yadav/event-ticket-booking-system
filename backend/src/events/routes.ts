import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAdmin } from '../auth/require-admin.js';
import { currentUser, requireAuth } from '../auth/require-auth.js';
import { isDuplicateKey } from '../mongo-error.js';
import { addSeats } from './add-seats.js';
import { bookTickets } from './book-tickets.js';
import { readCreateEvent } from './create-event.js';
import { toEventResponse } from './event-response.js';
import { Event } from './event.model.js';
import { searchFilter } from './search-events.js';
import { readUpdateEvent } from './update-event.js';

const duplicateCode = 'Event code already exists';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.post('/', requireAdmin, async (req, res, next) => {
  try {
    const parsed = readCreateEvent(req.body);
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.message });
      return;
    }
    await Event.init();
    const event = await Event.create(parsed.value);
    res.status(201).json(toEventResponse(event));
  } catch (error) {
    if (isDuplicateKey(error)) {
      res.status(409).json({ message: duplicateCode });
      return;
    }
    next(error);
  }
});

eventsRouter.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const parsed = readUpdateEvent(req.body);
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.message });
      return;
    }
    await Event.init();
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id },
      { $set: parsed.value },
      { returnDocument: 'after' },
    );
    if (event === null) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    res.status(200).json(toEventResponse(event));
  } catch (error) {
    if (isDuplicateKey(error)) {
      res.status(409).json({ message: duplicateCode });
      return;
    }
    next(error);
  }
});

eventsRouter.post('/:id/add-seats', requireAdmin, async (req, res, next) => {
  try {
    const result = await addSeats(req.params.id, req.body);
    if (!result.ok) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    res.status(200).json(result.event);
  } catch (error) {
    next(error);
  }
});

eventsRouter.post('/:id/book', async (req, res, next) => {
  try {
    const result = await bookTickets(
      currentUser(res).userId,
      req.params.id,
      req.body,
    );
    if (!result.ok) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    res.status(201).json(result.booking);
  } catch (error) {
    next(error);
  }
});

eventsRouter.get('/', async (req, res, next) => {
  try {
    const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
      dateTime: 1,
    });
    res.status(200).json(events.map((event) => toEventResponse(event)));
  } catch (error) {
    next(error);
  }
});

eventsRouter.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    const event = await Event.findByIdAndDelete(id);
    if (event === null) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

eventsRouter.get('/search', async (req, res, next) => {
  try {
    const events = await Event.find(
      searchFilter(req.query as Record<string, unknown>) as Parameters<
        typeof Event.find
      >[0],
    ).sort({ dateTime: 1 });
    res.status(200).json(events.map((event) => toEventResponse(event)));
  } catch (error) {
    next(error);
  }
});

eventsRouter.get('/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    const event = await Event.findById(id);
    if (event === null) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }
    res.status(200).json(toEventResponse(event));
  } catch (error) {
    next(error);
  }
});
