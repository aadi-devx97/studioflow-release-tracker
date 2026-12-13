import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { ensureDemoData } from './controllers/releaseController.js';
import { errorMiddleware, notFoundHandler } from './middleware/errorMiddleware.js';
import { apiRouter } from './routes/releaseRoutes.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const RETRY_BASE_DELAY_MS = 2000;
const RETRY_MAX_DELAY_MS = 30000;

// Queries fail fast (503) instead of buffering while the database is offline.
mongoose.set('bufferCommands', false);

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (curl, health checks).
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
);
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRouter);
app.use(notFoundHandler);
app.use(errorMiddleware);

let shuttingDown = false;
let retryTimer = null;

function wait(ms) {
  return new Promise((resolve) => {
    retryTimer = setTimeout(resolve, ms);
  });
}

/**
 * Try to connect to MongoDB. On failure, wait and try again with a capped
 * exponential backoff, so the API connects by itself once the database is
 * reachable. The HTTP server starts before this runs, so /api/health stays
 * available and release routes keep returning 503 while disconnected.
 */
async function connectWithRetry() {
  if (!process.env.MONGODB_URI) {
    console.error('[db] MONGODB_URI is not set. Set it in backend/.env and restart the server.');
    console.error('[db] Release routes will return 503 until a database is configured.');
    return;
  }

  let attempt = 0;

  while (!shuttingDown) {
    attempt += 1;
    try {
      await connectDatabase(process.env.MONGODB_URI);
      if (shuttingDown) return;
      console.log(`[db] Connected to MongoDB (attempt ${attempt}).`);
      await ensureDemoData();
      return;
    } catch (err) {
      if (shuttingDown) return;
      const delay = Math.min(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1), RETRY_MAX_DELAY_MS);
      console.error(`[db] MongoDB connection attempt ${attempt} failed: ${err.message}`);
      console.error(
        `[db] Release routes return 503. Retrying in ${Math.round(delay / 1000)}s...`,
      );
      await wait(delay);
    }
  }
}

async function start() {
  // Start listening first: health checks and 503 responses do not wait for Mongo.
  const server = app.listen(PORT, () => {
    console.log(`[api] StudioFlow API listening on http://localhost:${PORT} (${NODE_ENV}).`);
    console.log(`[api] Allowed frontend origin(s): ${allowedOrigins.join(', ')}`);
  });

  void connectWithRetry();

  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[api] ${signal} received, shutting down.`);
    if (retryTimer) clearTimeout(retryTimer);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void start();

export { app };
