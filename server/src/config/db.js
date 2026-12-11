import mongoose from 'mongoose';
import { config } from './env.js';

let memoryServer = null;

/**
 * Connects to MongoDB. Uses MONGODB_URI when set; otherwise (dev/test only) boots an
 * in-memory MongoDB so the project runs with zero setup.
 * Returns { inMemory } so the caller can decide whether to auto-seed.
 */
export async function connectDB() {
  let uri = config.MONGODB_URI;
  let inMemory = false;

  if (!uri) {
    if (config.isProd) throw new Error('MONGODB_URI is required in production');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('curalink');
    inMemory = true;
    if (!config.isTest) {
      console.warn(
        '\n⚠️  MONGODB_URI not set: using an in-memory MongoDB. Data is lost when the server stops.\n'
      );
    }
  }

  await mongoose.connect(uri);
  // Make sure indexes (especially the anti-double-booking one) exist before serving traffic
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  if (!config.isTest) console.log(`✅ MongoDB connected${inMemory ? ' (in-memory)' : ''}`);
  return { inMemory };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
