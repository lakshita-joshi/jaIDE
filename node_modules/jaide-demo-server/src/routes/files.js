/**
 * @file   server/src/routes/files.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Express router exposing endpoints for reading project tree, file content, and creating/saving files.
 */

import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import {
  getTree,
  readFile,
  writeFile,
  createFile
} from '../services/fileService.js';

const router = Router();

// ── Validation Schemas ───────────────────────────────────────────────────────

const queryPathSchema = z.object({
  path: z.string().min(1, 'Query parameter path is required')
});

const putContentSchema = z.object({
  path: z.string().min(1, 'File path is required'),
  content: z.string()
});

const postFileSchema = z.object({
  path: z.string().min(1, 'File path is required'),
  content: z.string().optional()
});

// ── Endpoints ────────────────────────────────────────────────────────────────

/**
 * GET /api/files/tree
 * Returns nested directory hierarchy of the project.
 */
router.get(
  '/tree',
  asyncHandler(async (req, res) => {
    const tree = await getTree();
    res.json(tree);
  })
);

/**
 * GET /api/files/content?path=...
 * Reads and returns content of a single file.
 */
router.get(
  '/content',
  validate(queryPathSchema, 'query'),
  asyncHandler(async (req, res) => {
    const result = await readFile(req.query.path);
    res.json(result);
  })
);

/**
 * PUT /api/files/content
 * Updates an existing file with new content.
 */
router.put(
  '/content',
  validate(putContentSchema, 'body'),
  asyncHandler(async (req, res) => {
    const { path, content } = req.body;
    const result = await writeFile(path, content);
    res.json(result);
  })
);

/**
 * POST /api/files
 * Creates a new file inside the project directory.
 */
router.post(
  '/',
  validate(postFileSchema, 'body'),
  asyncHandler(async (req, res) => {
    const { path, content } = req.body;
    const result = await createFile(path, content || '');
    res.json(result);
  })
);

export default router;
