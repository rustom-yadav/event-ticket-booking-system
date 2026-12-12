import mongoose from 'mongoose';
import { seedAdmin } from './auth/seed-admin.js';
import { loadEnv } from './config.js';
import { connectDatabase } from './db.js';

loadEnv();

const uri = process.env.MONGODB_URI;
if (uri === undefined || uri.trim() === '') {
  throw new Error('MONGODB_URI is required');
}

await connectDatabase(uri);
try {
  await seedAdmin();
} finally {
  await mongoose.disconnect();
}
