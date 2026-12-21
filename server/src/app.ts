import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import analysisRoutes from './routes/analysisRoutes.js';

export function createApp() {
  const app = express();

  const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:5174';
  const allowedOrigins = rawOrigins.split(',').map((o) => o.trim()).filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  // Enforce reasonable JSON payload size limit
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ok' : 'degraded',
      database: dbReady ? 'connected' : 'disconnected',
    });
  });

  app.use('/api/analyses', analysisRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
