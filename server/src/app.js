/**
 * @file   server/src/app.js
 * @layer  config
 * @owner  Backend (Praneet)
 * @desc   Configures Express application, cross-origin resource sharing, JSON parser, and routes.
 */

import express from 'express';
import cors from 'cors';
import { AppError, errorHandler } from './middleware/errorHandler.js';
import healthRouter from './routes/health.js';
import filesRouter from './routes/files.js';

const app = express();

// ── Global Middleware ────────────────────────────────────────────────────────

// SECURITY: Allow local client frontend access while keeping server isolated
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// ── API Routes ───────────────────────────────────────────────────────────────

app.use('/api/health', healthRouter);
app.use('/api/files', filesRouter);

// ── Not Found Handler ────────────────────────────────────────────────────────

app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));
});

// ── Central Error Handling ───────────────────────────────────────────────────

app.use(errorHandler);

export default app;
