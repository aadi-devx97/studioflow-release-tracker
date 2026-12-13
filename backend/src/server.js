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

async function start() {
  try {
    await connectDatabase(process.env.MONGODB_URI);
    console.log('[db] Connected to MongoDB.');
    await ensureDemoData();
  } catch (err) {
    console.error(`[db] MongoDB is not ready: ${err.message}`);
    console.error('[db] The API starts anyway; release routes will return 503 until it connects.');
  }

  const server = app.listen(PORT, () => {
    console.log(`[api] StudioFlow API listening on http://localhost:${PORT} (${NODE_ENV}).`);
    console.log(`[api] Allowed frontend origin(s): ${allowedOrigins.join(', ')}`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down.`);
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
