import mongoose from 'mongoose';

/**
 * Connect to MongoDB. Resolves when connected.
 * The caller decides how to react to a failure so the API can still
 * answer /api/health with a clear "disconnected" status.
 */
export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy backend/.env.example to backend/.env and add your MongoDB Atlas connection string.',
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}

export function getDatabaseState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] ?? 'unknown';
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
