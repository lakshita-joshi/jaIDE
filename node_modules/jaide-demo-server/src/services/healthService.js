/**
 * @file   server/src/services/healthService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Diagnostic service checking availability of MySQL database and local Ollama model engine.
 */

import { Ollama } from 'ollama';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';

const ollama = new Ollama({ host: env.OLLAMA_HOST });

// ── Health Diagnostics ───────────────────────────────────────────────────────

/**
 * Checks system dependencies (MySQL, Ollama model) and returns overall service health.
 * @returns {Promise<{ status: "ok"|"degraded", mysql: boolean, ollama: boolean, model: string }>}
 */
export async function getHealth() {
  let mysqlOk = false;
  let ollamaOk = false;

  // ── 1. MySQL Health Check ──────────────────────────────────────────────────
  try {
    await pool.query('SELECT 1');
    mysqlOk = true;
  } catch (err) {
    // NOTE: Degraded status is expected during cold starts before MySQL is initialized
    console.warn(`[HEALTH] MySQL unreachable at ${env.MYSQL_HOST}:3306 - ${err.message}`);
  }

  // ── 2. Ollama Health Check ─────────────────────────────────────────────────
  try {
    const response = await ollama.list();
    const models = response.models || [];
    const hasModel = models.some(
      (m) => m.name === env.MODEL || m.model === env.MODEL || m.name.startsWith(env.MODEL)
    );

    if (hasModel) {
      ollamaOk = true;
    } else {
      console.warn(`[HEALTH] Ollama is running but model '${env.MODEL}' is not pulled.`);
    }
  } catch (err) {
    console.warn(`[HEALTH] Ollama unreachable at ${env.OLLAMA_HOST} - ${err.message}`);
  }

  const isHealthy = mysqlOk && ollamaOk;

  return {
    status: isHealthy ? 'ok' : 'degraded',
    mysql: mysqlOk,
    ollama: ollamaOk,
    model: env.MODEL
  };
}
