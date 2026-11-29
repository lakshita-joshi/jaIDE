/**
 * @file   server/src/services/aiService.js
 * @layer  service
 * @owner  AI (Shivang)
 * @desc   Unified interface for communicating with the local Ollama LLM with retry and timeout controls.
 */

import fs from 'fs/promises';
import path from 'path';
import { Ollama } from 'ollama';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const ollama = new Ollama({ host: env.OLLAMA_HOST });

// ── AI Inference Engine ──────────────────────────────────────────────────────

/**
 * Sends a structured prompt to Ollama, enforcing JSON format and error recovery.
 * @param {Array<{ role: 'system'|'user'|'assistant', content: string }>} messages - Conversation prompt.
 * @param {object} [options={}]
 * @param {boolean} [options.json=false] - Whether to enforce valid JSON output from the model.
 * @param {number} [options.temperature=0.1] - Sampling temperature.
 * @returns {Promise<any>} Raw string response or parsed JSON object.
 * @throws {AppError} When the model is unreachable, times out, or returns invalid syntax.
 */
export async function ask(messages, { json = false, temperature = 0.1 } = {}) {
  // NOTE: If offline testing mode is enabled, short-circuit and return mock data
  if (env.USE_AI_MOCKS) {
    const mockFilePath = path.resolve(process.cwd(), 'src/mocks/analyse.json');
    try {
      const mockContent = await fs.readFile(mockFilePath, 'utf8');
      return json ? JSON.parse(mockContent) : mockContent;
    } catch (err) {
      throw new AppError(500, 'INTERNAL', `Failed to load mock file: ${err.message}`);
    }
  }

  // TODO(major): Replace base Ollama model with fine-tuned LoRA model weights
  const executeCall = async () => {
    const abortController = new AbortController();
    const timer = setTimeout(() => abortController.abort(), 90000);

    try {
      const response = await ollama.chat({
        model: env.MODEL,
        messages,
        format: json ? 'json' : undefined,
        options: {
          temperature,
          num_ctx: 8192
        }
      });
      return response.message.content;
    } catch (err) {
      if (err.name === 'AbortError' || abortController.signal.aborted) {
        throw new AppError(504, 'AI_TIMEOUT', 'Ollama analysis timed out after 90 seconds.');
      }
      throw new AppError(
        503,
        'MODEL_UNAVAILABLE',
        `Ollama engine unreachable at ${env.OLLAMA_HOST}. Ensure Ollama is running and model '${env.MODEL}' is pulled.`
      );
    } finally {
      clearTimeout(timer);
    }
  };

  const rawOutput = await executeCall();

  if (!json) {
    return rawOutput;
  }

  // ── JSON Parsing with Single Retry ─────────────────────────────────────────
  try {
    return JSON.parse(rawOutput);
  } catch (initialParseError) {
    console.warn('[AI] JSON parse failed on first attempt. Retrying request once...');
    const retryOutput = await executeCall();
    try {
      return JSON.parse(retryOutput);
    } catch (secondParseError) {
      throw new AppError(
        500,
        'INTERNAL',
        'Ollama model failed to return valid JSON output after retry.'
      );
    }
  }
}
