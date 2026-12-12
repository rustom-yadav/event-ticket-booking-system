import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Event',
  },
  tickets: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  bookedAt: { type: Date, required: true },
  status: {
    type: String,
    required: true,
    enum: ['confirmed', 'cancelled'],
  },
});

export const Booking = mongoose.model('Booking', bookingSchema);
