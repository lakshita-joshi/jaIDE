/**
 * @file   server/src/routes/health.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Route definition for checking backend and subsystem health status.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getHealth } from '../services/healthService.js';

const router = Router();

// ── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /api/health
 * Returns operational status of server dependencies.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const health = await getHealth();
    res.json(health);
  })
);

export default router;
