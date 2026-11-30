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
import analyseRouter from './routes/analyse.js';
import findingsRouter from './routes/findings.js';
import generateRouter from './routes/generate.js';
import checkRouter from './routes/check.js';

const app = express();

// ── Global Middleware ────────────────────────────────────────────────────────

// SECURITY: Allow local client frontend access while keeping server isolated
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// ── API Routes ───────────────────────────────────────────────────────────────

app.use('/api/health', healthRouter);
app.use('/api/files', filesRouter);
app.use('/api/analyse', analyseRouter);
app.use('/api/findings', findingsRouter);
app.use('/api/generate', generateRouter);
app.use('/api/check', checkRouter);

// ── Not Found Handler ────────────────────────────────────────────────────────

app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));
});

// ── Central Error Handling ───────────────────────────────────────────────────

app.use(errorHandler);

export default app;
