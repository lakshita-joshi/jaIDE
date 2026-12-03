/**
 * @file   server/src/services/watchService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Watches PROJECT_ROOT on disk, debounces changes, runs project check, and pushes SSE problem updates to clients.
 */

import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import { env } from '../config/env.js';
import { checkProject, listCheckableFiles } from './checkService.js';

// TODO(major): move into the Electron main process.

const PROJECT_ROOT = path.resolve(process.cwd(), env.PROJECT_ROOT);
const IGNORED_DIRS = new Set(['node_modules', '.git', '.jaide']);

let watcher = null;
let debounceTimer = null;
let pollTimer = null;
let isChecking = false;
let checkPending = false;
let latestResult = null;
const sseClients = new Set();

/**
 * Sends a Server-Sent Event to all active connected clients.
 * @param {string} event - SSE event name.
 * @param {Object} data - Payload to serialize as JSON.
 */
export function broadcastEvent(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

/**
 * Returns the cached most recent project check result.
 * @returns {Object|null}
 */
export function getLatestResult() {
  return latestResult;
}

/**
 * Adds an SSE response client and immediately sends the latest result if available.
 * @param {import('express').Response} res
 */
export function addClient(res) {
  sseClients.add(res);
  if (latestResult) {
    try {
      res.write(`event: problems\ndata: ${JSON.stringify(latestResult)}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

/**
 * Removes an SSE client upon connection close.
 * @param {import('express').Response} res
 */
export function removeClient(res) {
  sseClients.delete(res);
}

/**
 * Executes a full project check with concurrency queueing and broadcasts results.
 * @returns {Promise<Object>}
 */
export async function runCheckAndBroadcast() {
  if (isChecking) {
    checkPending = true;
    return latestResult;
  }

  isChecking = true;
  try {
    const result = await checkProject();
    latestResult = result;
    broadcastEvent('problems', result);
    return result;
  } catch (err) {
    console.error(`[WATCH] Error during live check: ${err.message}`);
    return latestResult;
  } finally {
    isChecking = false;
    if (checkPending) {
      checkPending = false;
      // Trigger another check to capture intermediate changes
      setImmediate(() => {
        runCheckAndBroadcast();
      });
    }
  }
}

/**
 * Debounced check handler triggered on filesystem change events.
 */
function scheduleCheck() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    runCheckAndBroadcast();
  }, 300);
}

/**
 * Fallback polling mechanism if recursive watching is unsupported by the platform.
 */
async function startPollingFallback() {
  if (pollTimer) return;
  console.log('[WATCH] Recursive watch not supported; falling back to 3s polling.');
  let lastMtimes = new Map();

  pollTimer = setInterval(async () => {
    try {
      const files = await listCheckableFiles();
      let hasChanged = false;
      const currentMtimes = new Map();

      for (const rel of files) {
        try {
          const stat = await fsPromises.stat(path.resolve(PROJECT_ROOT, rel));
          currentMtimes.set(rel, stat.mtimeMs);
          if (lastMtimes.get(rel) !== stat.mtimeMs) {
            hasChanged = true;
          }
        } catch {
          // File might have been removed
        }
      }

      if (hasChanged || files.length !== lastMtimes.size) {
        lastMtimes = currentMtimes;
        scheduleCheck();
      }
    } catch (err) {
      console.warn(`[WATCH] Polling error: ${err.message}`);
    }
  }, 3000);
}

/**
 * Starts watching PROJECT_ROOT recursively with debounce and fallback support.
 * @returns {Promise<Object>} Initial CheckResult.
 */
export async function startWatcher() {
  // Perform baseline check on startup
  const initialResult = await runCheckAndBroadcast();

  try {
    watcher = fs.watch(
      PROJECT_ROOT,
      { recursive: true },
      (eventType, filename) => {
        if (!filename) {
          scheduleCheck();
          return;
        }

        // Normalize forward slashes
        const normalized = filename.replace(/\\/g, '/');
        const segments = normalized.split('/');

        // Ignore node_modules, .git, .jaide
        if (segments.some((seg) => IGNORED_DIRS.has(seg))) {
          return;
        }

        scheduleCheck();
      }
    );

    watcher.on('error', (err) => {
      console.warn(`[WATCH] Watcher error: ${err.message}`);
      startPollingFallback();
    });
  } catch (err) {
    // If recursive watch option is not supported
    startPollingFallback();
  }

  return initialResult;
}

/**
 * Stops filesystem watcher and clears active timers.
 */
export function stopWatcher() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (watcher) {
    watcher.close();
    watcher = null;
  }
  for (const client of sseClients) {
    try {
      client.end();
    } catch {
      // Ignore already closed sockets
    }
  }
  sseClients.clear();
}
