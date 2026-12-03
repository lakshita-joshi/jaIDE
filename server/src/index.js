/**
 * @file   server/src/index.js
 * @layer  config
 * @owner  Backend (Praneet)
 * @desc   Server entrypoint initializing project record and starting HTTP listener on 127.0.0.1.
 */

import path from 'path';
import app from './app.js';
import { env } from './config/env.js';
import { upsertProject } from './db/queries/projects.js';
import { startWatcher, stopWatcher } from './services/watchService.js';

// ── Startup & Initialization ─────────────────────────────────────────────────

/**
 * Boots the server and registers the active project directory in the database.
 * @returns {Promise<void>}
 */
async function startServer() {
  const resolvedRoot = path.resolve(process.cwd(), env.PROJECT_ROOT);
  const projectName = path.basename(resolvedRoot);

  try {
    const projectId = await upsertProject({
      name: projectName,
      rootPath: resolvedRoot
    });
    console.log(`[STARTUP] Registered project '${projectName}' (ID: ${projectId}) at ${resolvedRoot}`);
  } catch (err) {
    // NOTE: If MySQL is not running at startup, log warning and let health check report degraded status
    console.warn(`[STARTUP] Could not upsert project record: ${err.message}`);
  }

  // SECURITY: The server listens on 127.0.0.1 only to prevent unauthorized local network exposure
  // TODO(major): Replace HTTP server with Electron IPC (window.jaide.fs.*) for the desktop version
  const server = app.listen(env.PORT, '127.0.0.1', async () => {
    console.log(`🚀 JAIDE backend listening on http://127.0.0.1:${env.PORT}`);

    try {
      const initial = await startWatcher();
      if (initial) {
        const errorCount = initial.problems.filter((p) => p.severity === 'error').length;
        const warningCount = initial.problems.filter((p) => p.severity === 'warning').length;
        console.log(
          `Live check: ${initial.fileCount} files, ${errorCount} errors, ${warningCount} warnings in ${initial.durationMs} ms`
        );
      }
    } catch (err) {
      console.warn(`[WATCH] Failed to initialize live watch service: ${err.message}`);
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[STARTUP] Port ${env.PORT} is already in use on 127.0.0.1. Stop the existing server process before restarting.`
      );
      process.exit(1);
    }
    throw err;
  });

  // NOTE: Close SSE streams and file watchers cleanly so node --watch restarts without EADDRINUSE
  const shutdown = () => {
    stopWatcher();
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    server.close(() => {
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer();
