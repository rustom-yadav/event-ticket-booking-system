import cors from 'cors';
import express, { type ErrorRequestHandler, type Express } from 'express';
import { authRouter } from './auth/routes.js';
import { bookingsRouter } from './bookings/routes.js';
import { allowsOrigin } from './config.js';
import { eventsRouter } from './events/routes.js';

export const app: Express = express();

app.use(
  cors({
    origin(requestOrigin, callback) {
      callback(null, allowsOrigin(requestOrigin));
    },
  }),
);

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/bookings', bookingsRouter);

app.use((_req, res) => {
  res.status(404).json({ message: 'Not found' });
});

const sendJsonError: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const message = err instanceof Error ? err.message : 'Something went wrong';
  res.status(500).json({ message });
};

app.use(sendJsonError);
