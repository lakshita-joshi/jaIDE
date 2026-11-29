/**
 * @file   server/src/routes/analyse.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Express route triggering file defect analysis.
 */

import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { analyseFile } from '../services/analysisService.js';

const router = Router();

// ── Validation Schema ────────────────────────────────────────────────────────

const analyseSchema = z.object({
  path: z.string().min(1, 'Target file path is required'),
  content: z.string()
});

// ── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /api/analyse
 * Runs LLM defect and style inspection on supplied code buffer.
 */
router.post(
  '/',
  validate(analyseSchema, 'body'),
  asyncHandler(async (req, res) => {
    const { path, content } = req.body;
    const result = await analyseFile(path, content);
    res.json(result);
  })
);

export default router;
