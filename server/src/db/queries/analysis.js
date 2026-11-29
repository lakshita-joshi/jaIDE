/**
 * @file   server/src/db/queries/analysis.js
 * @layer  db
 * @owner  AI-Data (Karan)
 * @desc   Database queries managing analysis runs and individual defect findings in transactions.
 */

import { pool } from '../pool.js';
import { AppError } from '../../middleware/errorHandler.js';

// ── Transactional Run Persistence ────────────────────────────────────────────

/**
 * Inserts an analysis run and its associated findings within a single database transaction.
 * @param {object} params
 * @param {number} params.projectId - Database ID of the project.
 * @param {string} params.filePath - Project-relative file path that was analyzed.
 * @param {string} params.model - Name of the AI model executed.
 * @param {number} params.durationMs - Execution duration in milliseconds.
 * @param {Array<object>} params.findings - Normalized finding objects.
 * @returns {Promise<{ runId: number, findings: Array<object> }>} The generated run ID and persisted findings.
 * @throws {Error} If any query fails, causing complete transaction rollback.
 */
export async function saveRun({ projectId, filePath, model, durationMs, findings }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Insert analysis run record
    const [runResult] = await connection.query(
      'INSERT INTO analysis_runs (project_id, file_path, model, duration_ms) VALUES (?, ?, ?, ?)',
      [projectId, filePath, model, durationMs]
    );
    const runId = runResult.insertId;

    // 2. Insert each finding belonging to this run
    const savedFindings = [];
    for (const f of findings) {
      const [findingResult] = await connection.query(
        'INSERT INTO findings (run_id, line, category, severity, message, fix, accepted) VALUES (?, ?, ?, ?, ?, ?, NULL)',
        [runId, f.line, f.category, f.severity, f.message, f.fix || null]
      );

      savedFindings.push({
        id: findingResult.insertId,
        runId,
        line: f.line,
        category: f.category,
        severity: f.severity,
        message: f.message,
        fix: f.fix || null,
        accepted: null
      });
    }

    await connection.commit();
    return { runId, findings: savedFindings };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

// ── Finding Review Status ────────────────────────────────────────────────────

/**
 * Updates the user acceptance state of a specific code finding.
 * @param {number} id - Finding primary key.
 * @param {boolean} accepted - True if accepted, false if dismissed.
 * @returns {Promise<{ ok: true }>}
 * @throws {AppError} If the finding is not found.
 */
export async function reviewFinding(id, accepted) {
  const [result] = await pool.query(
    'UPDATE findings SET accepted = ? WHERE id = ?',
    [accepted, id]
  );

  if (result.affectedRows === 0) {
    throw new AppError(404, 'NOT_FOUND', `Finding with ID ${id} does not exist.`);
  }

  return { ok: true };
}
