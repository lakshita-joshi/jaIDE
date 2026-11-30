/**
 * @file   server/src/services/fileService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Provides safe filesystem access within PROJECT_ROOT, preventing directory traversal attacks.
 */

import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

// ── Root Directory Resolution ────────────────────────────────────────────────

const PROJECT_ROOT = path.resolve(process.cwd(), env.PROJECT_ROOT);
const IGNORED_NAMES = new Set(['node_modules', '.git', '.jaide']);

// ── Path Sanitization ────────────────────────────────────────────────────────

/**
 * Validates and resolves a relative path, ensuring it stays strictly inside PROJECT_ROOT.
 * @param {string} [relativePath=''] - Target path relative to project root.
 * @returns {string} Fully resolved, safe absolute path.
 * @throws {AppError} When the path escapes PROJECT_ROOT or is invalid.
 */
export function safePath(relativePath = '') {
  // SECURITY: Prevent path traversal attacks (e.g., ../../etc/passwd or ../server/.env)
  if (typeof relativePath !== 'string') {
    throw new AppError(400, 'BAD_REQUEST', 'A valid file path is required.');
  }

  const absolute = path.resolve(PROJECT_ROOT, relativePath);

  const isInside =
    absolute === PROJECT_ROOT ||
    absolute.startsWith(PROJECT_ROOT + path.sep);

  if (!isInside) {
    throw new AppError(400, 'BAD_REQUEST', 'Access denied: Path is outside project directory.');
  }

  return absolute;
}

// ── Filesystem Operations ────────────────────────────────────────────────────

/**
 * Recursively scans project directory and returns a tree structure sorted folders first.
 * @param {string} [dirPath=''] - Relative directory path to scan.
 * @returns {Promise<Array<{ name: string, path: string, type: 'file'|'dir', children?: Array }>>}
 */
export async function getTree(dirPath = '') {
  // TODO(major): Replace HTTP fileService with Electron IPC (window.jaide.fs.*) for desktop version
  const targetDir = safePath(dirPath);

  let entries;
  try {
    entries = await fs.readdir(targetDir, { withFileTypes: true });
  } catch (err) {
    throw new AppError(404, 'NOT_FOUND', `Directory '${dirPath}' does not exist.`);
  }

  const nodes = [];

  for (const entry of entries) {
    if (IGNORED_NAMES.has(entry.name)) {
      continue;
    }

    const relativeEntryPath = path
      .relative(PROJECT_ROOT, path.join(targetDir, entry.name))
      .replace(/\\/g, '/');

    if (entry.isDirectory()) {
      const children = await getTree(relativeEntryPath);
      nodes.push({
        name: entry.name,
        path: relativeEntryPath,
        type: 'dir',
        children
      });
    } else if (entry.isFile()) {
      nodes.push({
        name: entry.name,
        path: relativeEntryPath,
        type: 'file'
      });
    }
  }

  // NOTE: Folders are sorted first so navigation feels natural in IDE file trees
  return nodes.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'dir' ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

/**
 * Reads UTF-8 text content from a file inside the project.
 * @param {string} relativePath - Path to target file relative to PROJECT_ROOT.
 * @returns {Promise<{ path: string, content: string }>} File path and text content.
 * @throws {AppError} If the file does not exist or path is empty.
 */
export async function readFile(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new AppError(400, 'BAD_REQUEST', 'A valid file path is required.');
  }

  const fullPath = safePath(relativePath);

  try {
    const content = await fs.readFile(fullPath, 'utf8');
    return {
      path: relativePath.replace(/\\/g, '/'),
      content
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new AppError(404, 'NOT_FOUND', `File '${relativePath}' not found.`);
    }
    throw err;
  }
}

/**
 * Overwrites existing file content with provided text.
 * @param {string} relativePath - Path to target file.
 * @param {string} content - New text content to persist.
 * @returns {Promise<{ ok: true }>} Confirmation object.
 * @throws {AppError} If file cannot be written or path is empty.
 */
export async function writeFile(relativePath, content) {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new AppError(400, 'BAD_REQUEST', 'A valid file path is required.');
  }

  const fullPath = safePath(relativePath);

  try {
    await fs.writeFile(fullPath, content, 'utf8');
    return { ok: true };
  } catch (err) {
    throw new AppError(500, 'INTERNAL', `Failed to write file '${relativePath}': ${err.message}`);
  }
}

/**
 * Creates a brand new file inside the project; fails with 409 if file exists.
 * @param {string} relativePath - Target file path.
 * @param {string} [content=''] - Initial file contents.
 * @returns {Promise<{ ok: true }>} Confirmation object.
 * @throws {AppError} When file already exists or path is empty.
 */
export async function createFile(relativePath, content = '') {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new AppError(400, 'BAD_REQUEST', 'A valid file path is required.');
  }

  const fullPath = safePath(relativePath);

  try {
    await fs.access(fullPath);
    // NOTE: Reject creation to prevent accidental overwrites when adding files
    throw new AppError(409, 'CONFLICT', `File '${relativePath}' already exists.`);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
  }

  try {
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf8');
    return { ok: true };
  } catch (err) {
    throw new AppError(500, 'INTERNAL', `Failed to create file '${relativePath}': ${err.message}`);
  }
}
