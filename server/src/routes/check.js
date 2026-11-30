/**
 * @file   server/src/routes/check.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Exposes live problem checker endpoints: GET /check, POST /check with buffer overrides, and SSE /check/stream.
 */

import express from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { checkProject } from '../services/checkService.js';
import {
  addClient,
  removeClient,
  getLatestResult
} from '../services/watchService.js';

const router = express.Router();

// ── Validation Schemas ───────────────────────────────────────────────────────

const checkOverridesSchema = z.object({
  overrides: z
    .array(
      z.object({
        path: z.string().min(1, 'Path cannot be empty'),
        content: z.string().max(200 * 1024, 'File content exceeds 200 KB limit')
      })
    )
    .max(50, 'Cannot exceed 50 override files')
    .default([])
});

// ── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /api/check
 * Returns CheckResult for the files currently on disk.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await checkProject([]);
    res.json(result);
  })
);

/**
 * POST /api/check
 * Evaluates project problems with unsaved in-memory buffer overrides.
 */
router.post(
  '/',
  validate(checkOverridesSchema),
  asyncHandler(async (req, res) => {
    const result = await checkProject(req.body.overrides || []);
    res.json(result);
  })
);

/**
 * GET /api/check/stream
 * Server-Sent Events (SSE) stream pushing problem updates in real time.
 */
router.get('/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  // Immediately push the latest known result on initial connection
  addClient(res);

  // Send keep-alive ping comment every 25 seconds
  const pingInterval = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(pingInterval);
      removeClient(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(pingInterval);
    removeClient(res);
  });
});

export default router;
