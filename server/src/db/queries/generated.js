/**
 * @file   server/src/db/queries/generated.js
 * @layer  db
 * @owner  AI-Data (Karan)
 * @desc   Database queries for saving and updating AI-generated file records.
 */

import { pool } from '../pool.js';
import { AppError } from '../../middleware/errorHandler.js';

// ── Generated File Queries ───────────────────────────────────────────────────

/**
 * Inserts a record for an AI file generation run.
 * @param {object} params
 * @param {number} params.projectId - Associated project ID.
 * @param {string} params.instruction - Natural language prompt given by the user.
 * @param {string} params.targetPath - Target file destination path.
 * @param {string} params.model - Name of the AI model.
 * @param {boolean} params.syntaxOk - Whether generated code passed node syntax check.
 * @returns {Promise<number>} Inserted generation record ID.
 * @throws {Error} If database insertion fails.
 */
export async function saveGeneration({ projectId, instruction, targetPath, model, syntaxOk }) {
  const [result] = await pool.query(
    'INSERT INTO generated_files (project_id, instruction, target_path, model, syntax_ok, accepted) VALUES (?, ?, ?, ?, ?, FALSE)',
    [projectId, instruction, targetPath, model, syntaxOk]
  );

  return result.insertId;
}

/**
 * Updates user acceptance state for a generated file.
 * @param {number} id - Generated file record ID.
 * @param {boolean} accepted - Acceptance boolean.
 * @returns {Promise<{ ok: true }>}
 * @throws {AppError} If record does not exist.
 */
export async function reviewGeneration(id, accepted) {
  const [result] = await pool.query(
    'UPDATE generated_files SET accepted = ? WHERE id = ?',
    [accepted, id]
  );

  if (result.affectedRows === 0) {
    throw new AppError(404, 'NOT_FOUND', `Generated file record with ID ${id} not found.`);
  }

  return { ok: true };
}
