import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Establishes a connection to MongoDB Atlas using Mongoose.
 */
export async function connectDatabase(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to connect to MongoDB');
  }

  // Fallback to reliable public DNS resolvers for mongodb+srv:// SRV lookups on Windows
  if (process.platform === 'win32' && env.MONGODB_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  mongoose.connection.on('error', (err: Error) => {
    console.error('MongoDB connection error:', err);
  });

  await mongoose.connect(env.MONGODB_URI, {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  });
  console.info('Connected to MongoDB');
}

/**
 * Gracefully closes the MongoDB connection.
 */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
