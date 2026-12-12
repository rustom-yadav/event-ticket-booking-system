import mongoose from 'mongoose';

const categories = ['concert', 'conference', 'sports', 'theatre'] as const;

const eventSchema = new mongoose.Schema({
  eventCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  venue: { type: String, required: true },
  category: { type: String, required: true, enum: categories },
  dateTime: { type: Date, required: true },
  ticketPrice: { type: Number, required: true, min: 0 },
  seatsAvailable: { type: Number, required: true, min: 0 },
});

export const Event = mongoose.model('Event', eventSchema);
