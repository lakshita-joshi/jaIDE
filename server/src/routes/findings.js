/**
 * @file   server/src/routes/findings.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Express route for updating user review status on specific defect findings.
 */

import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { reviewFinding } from '../db/queries/analysis.js';

const router = Router();

// ── Validation Schemas ───────────────────────────────────────────────────────

const paramSchema = z.object({
  id: z.coerce.number().int().positive('Finding ID must be a positive integer')
});

const bodySchema = z.object({
  accepted: z.boolean()
});

// ── Routes ───────────────────────────────────────────────────────────────────

/**
 * PATCH /api/findings/:id
 * Sets finding status to accepted or dismissed.
 */
router.patch(
  '/:id',
  validate(paramSchema, 'params'),
  validate(bodySchema, 'body'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { accepted } = req.body;
    const result = await reviewFinding(id, accepted);
    res.json(result);
  })
);

export default router;
