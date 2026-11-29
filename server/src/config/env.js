/**
 * @file   server/src/config/env.js
 * @layer  config
 * @owner  Backend (Praneet)
 * @desc   Loads and validates environment variables using Zod to fail fast on misconfiguration.
 */

import dotenv from 'dotenv';
import { z } from 'zod';

// ── Environment Loading ──────────────────────────────────────────────────────

dotenv.config();

// ── Schema Definition ────────────────────────────────────────────────────────

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  MYSQL_HOST: z.string().default('127.0.0.1'),
  MYSQL_USER: z.string().default('root'),
  MYSQL_PASSWORD: z.string().default(''),
  MYSQL_DATABASE: z.string().default('jaide_demo'),
  OLLAMA_HOST: z.string().default('http://127.0.0.1:11434'),
  // TODO(major): Switch base Ollama model to a fine-tuned LoRA model for specialized IDE assistance
  MODEL: z.string().default('qwen2.5-coder:3b'),
  PROJECT_ROOT: z.string().default('../demo-project'),
  USE_AI_MOCKS: z
    .string()
    .default('false')
    .transform((val) => val === 'true' || val === '1')
});

// ── Validation ───────────────────────────────────────────────────────────────

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // NOTE: Fail immediately during startup if required configuration is missing or malformed
  console.error('❌ Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

/**
 * Validated application configuration object.
 * @type {z.infer<typeof envSchema>}
 */
export const env = parsed.data;
