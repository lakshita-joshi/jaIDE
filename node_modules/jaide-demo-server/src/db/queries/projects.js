/**
 * @file   server/src/db/queries/projects.js
 * @layer  db
 * @owner  Backend (Praneet)
 * @desc   Database queries for managing project records in the projects table.
 */

import { pool } from '../pool.js';

// ── Project Queries ──────────────────────────────────────────────────────────

/**
 * Inserts or updates a project by root_path and returns the project ID.
 * @param {object} params
 * @param {string} params.name - Display name of the project.
 * @param {string} params.rootPath - Resolved root path of the project.
 * @returns {Promise<number>} The ID of the inserted or existing project.
 * @throws {Error} When the query cannot be executed against MySQL.
 */
export async function upsertProject({ name, rootPath }) {
  // NOTE: root_path has a UNIQUE constraint so ON DUPLICATE KEY UPDATE avoids race conditions
  await pool.query(
    'INSERT INTO projects (name, root_path) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
    [name, rootPath]
  );

  const [rows] = await pool.query(
    'SELECT id FROM projects WHERE root_path = ? LIMIT 1',
    [rootPath]
  );

  return rows[0].id;
}
