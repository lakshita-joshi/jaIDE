/**
 * @file   server/src/services/analysisService.js
 * @layer  service
 * @owner  AI (Shivang)
 * @desc   Coordinates code analysis pipeline: line numbering, prompt execution, filtering, and persistence.
 */

import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ask } from './aiService.js';
import { buildAnalysePrompt } from '../prompts/analyse.v1.js';
import { saveRun } from '../db/queries/analysis.js';
import { upsertProject } from '../db/queries/projects.js';
import { AppError } from '../middleware/errorHandler.js';

const PROJECT_ROOT = path.resolve(process.cwd(), env.PROJECT_ROOT);

// ── Validation Schema for AI Output ──────────────────────────────────────────

const findingSchema = z.object({
  line: z.coerce.number().int(),
  category: z.enum(['bug', 'security', 'style']),
  severity: z.enum(['high', 'medium', 'low']),
  message: z.string().min(1),
  fix: z.string().optional().nullable()
});

const aiEnvelopeSchema = z.object({
  findings: z.array(findingSchema)
});

// ── Analysis Orchestrator ────────────────────────────────────────────────────

/**
 * Executes end-to-end defect analysis on an open file buffer.
 * @param {string} filePath - Project-relative file path.
 * @param {string} content - Raw source code content.
 * @returns {Promise<{ runId: number, findings: Array<object> }>} Analysis run ID and filtered findings.
 * @throws {AppError} If analysis fails or model produces malformed findings.
 */
export async function analyseFile(filePath, content) {
  const startTime = Date.now();

  // 1. Read project style guide
  // TODO(major): Replace static .jaide/style.json with automatic AST-based style profiler
  let styleSummary = 'Standard JavaScript project using camelCase and async/await.';
  try {
    const stylePath = path.join(PROJECT_ROOT, '.jaide', 'style.json');
    const rawStyle = await fs.readFile(stylePath, 'utf8');
    const parsedStyle = JSON.parse(rawStyle);
    styleSummary = parsedStyle.summary || rawStyle;
  } catch (err) {
    // NOTE: Continue with fallback style summary if style.json is missing or inaccessible
    console.warn(`[ANALYSIS] Could not load style.json: ${err.message}`);
  }

  // 2. Format code with line numbers ("  14 | code")
  const lines = content.split('\n');
  const codeWithLineNumbers = lines
    .map((line, idx) => `${String(idx + 1).padStart(4, ' ')} | ${line}`)
    .join('\n');

  // 3. Construct prompt and execute AI model (temperature 0.1)
  const messages = buildAnalysePrompt({
    filePath,
    codeWithLineNumbers,
    styleSummary
  });

  const rawAiResult = await ask(messages, { json: true, temperature: 0.1 });

  // 4. Validate output shape with Zod
  const parsed = aiEnvelopeSchema.safeParse(rawAiResult);
  if (!parsed.success) {
    throw new AppError(500, 'INTERNAL', 'AI model output did not match expected findings schema.');
  }

  // 5. Apply the Evidence Rule: drop findings outside valid line bounds or with empty messages
  const evidenceChecked = parsed.data.findings.filter((f) => {
    const isValidLine = f.line >= 1 && f.line <= lines.length;
    const hasMessage = Boolean(f.message && f.message.trim().length > 0);
    return isValidLine && hasMessage;
  });

  // 6. Deduplicate findings on the same line and category
  const seenKeys = new Set();
  const deduplicated = [];
  for (const finding of evidenceChecked) {
    const key = `${finding.line}:${finding.category}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      deduplicated.push(finding);
    }
  }

  const durationMs = Date.now() - startTime;

  // 7. Resolve project ID and persist findings atomically
  const projectName = path.basename(PROJECT_ROOT);
  const projectId = await upsertProject({
    name: projectName,
    rootPath: PROJECT_ROOT
  });

  const persisted = await saveRun({
    projectId,
    filePath,
    model: env.MODEL,
    durationMs,
    findings: deduplicated
  });

  return persisted;
}
