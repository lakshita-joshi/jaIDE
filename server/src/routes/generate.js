/**
 * @file   server/src/routes/generate.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Express routes for AI-assisted file generation and acceptance tracking.
 */

import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { generate } from '../services/generationService.js';
import { reviewGeneration } from '../db/queries/generated.js';

const router = Router();

// ── Validation Schemas ───────────────────────────────────────────────────────

const generateSchema = z.object({
  instruction: z.string().min(1, 'Generation instruction is required'),
  targetPath: z.string().min(1, 'Target file path is required')
});

const patchParamSchema = z.object({
  id: z.coerce.number().int().positive('Generation ID must be positive integer')
});

const patchBodySchema = z.object({
  accepted: z.boolean()
});

// ── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /api/generate
 * Synthesizes a new code file according to project style and reference files.
 */
router.post(
  '/',
  validate(generateSchema, 'body'),
  asyncHandler(async (req, res) => {
    const { instruction, targetPath } = req.body;
    const result = await generate(instruction, targetPath);
    res.json(result);
  })
);

/**
 * PATCH /api/generate/:id
 * Updates whether user accepted and saved the generated file.
 */
router.patch(
  '/:id',
  validate(patchParamSchema, 'params'),
  validate(patchBodySchema, 'body'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { accepted } = req.body;
    const result = await reviewGeneration(id, accepted);
    res.json(result);
  })
);

export default router;
