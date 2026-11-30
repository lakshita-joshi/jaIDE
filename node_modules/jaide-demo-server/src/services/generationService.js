/**
 * @file   server/src/services/generationService.js
 * @layer  service
 * @owner  AI (Shivang)
 * @desc   Generates new source files matching project style using codebase examples and node syntax validation.
 */

import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { env } from '../config/env.js';
import { ask } from './aiService.js';
import { buildGeneratePrompt } from '../prompts/generate.v1.js';
import { saveGeneration } from '../db/queries/generated.js';
import { upsertProject } from '../db/queries/projects.js';
import { AppError } from '../middleware/errorHandler.js';

const PROJECT_ROOT = path.resolve(process.cwd(), env.PROJECT_ROOT);
const IGNORED_NAMES = new Set(['node_modules', '.git', '.jaide']);

// ── Syntax Check Utility ─────────────────────────────────────────────────────

/**
 * Validates JavaScript code syntax using Node.js CLI compiler in a temporary sandbox.
 * @param {string} code - JavaScript source text to test.
 * @returns {Promise<{ ok: boolean, error: string|null }>} Syntax check result.
 */
function checkSyntax(code) {
  return new Promise((resolve) => {
    const tempFile = path.join(
      os.tmpdir(),
      `jaide-syntax-${Date.now()}-${Math.random().toString(36).slice(2)}.js`
    );

    fs.writeFile(tempFile, code, 'utf8')
      .then(() => {
        execFile(process.execPath, ['--check', tempFile], (error, stdout, stderr) => {
          // NOTE: Always clean up temporary script file regardless of validation result
          fs.unlink(tempFile).catch(() => {});

          if (error) {
            resolve({ ok: false, error: stderr || error.message });
          } else {
            resolve({ ok: true, error: null });
          }
        });
      })
      .catch((err) => {
        resolve({ ok: false, error: err.message });
      });
  });
}

// ── Code Block Extractor ─────────────────────────────────────────────────────

/**
 * Extracts raw source code from markdown code fences if present.
 * @param {string} text - Raw model response.
 * @returns {string} Clean source code string.
 */
function extractCodeBlock(text) {
  if (!text) return '';
  const match = text.match(/```(?:javascript|js)?\s*([\s\S]*?)```/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return text.trim();
}

// ── Example Selection ────────────────────────────────────────────────────────

/**
 * Discovers up to 3 exemplary JavaScript files matching folder proximity and name suffix.
 * @param {string} targetPath - Relative path of the file to be generated.
 * @returns {Promise<Array<{ path: string, content: string }>>} Trimmed reference examples.
 */
export async function pickExamples(targetPath) {
  // TODO(major): Replace folder and suffix heuristics with ChromaDB similarity search using embeddings
  const targetDir = path.dirname(targetPath).replace(/\\/g, '/');
  const targetName = path.basename(targetPath);

  // Extract suffix (e.g., "Service.js" from "memberService.js")
  const suffixMatch = targetName.match(/[A-Z][a-zA-Z0-9]+\.js$/);
  const targetSuffix = suffixMatch ? suffixMatch[0] : '';

  /**
   * Recursively crawls directories collecting candidate .js files.
   * @param {string} currentDir
   * @returns {Promise<string[]>}
   */
  async function crawl(currentDir) {
    let files = [];
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (IGNORED_NAMES.has(entry.name)) continue;

        const full = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          files = files.concat(await crawl(full));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
          files.push(full);
        }
      }
    } catch {
      // NOTE: Skip unreadable directories
    }
    return files;
  }

  const allJsFiles = await crawl(PROJECT_ROOT);

  // Score files: highest for same directory, next for same suffix
  const scored = allJsFiles
    .map((full) => {
      const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
      const dir = path.dirname(rel);
      const name = path.basename(rel);

      if (rel === targetPath.replace(/\\/g, '/')) return null;

      let score = 0;
      if (dir === targetDir) score += 10;
      if (targetSuffix && name.endsWith(targetSuffix)) score += 5;

      return { full, rel, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const examples = [];
  for (const item of scored) {
    try {
      const raw = await fs.readFile(item.full, 'utf8');
      // NOTE: Trim files to 1500 chars to avoid overflowing model context window
      examples.push({
        path: item.rel,
        content: raw.slice(0, 1500)
      });
    } catch {
      // Skip file if read error occurs
    }
  }

  return examples;
}

// ── Code Generation Pipeline ─────────────────────────────────────────────────

/**
 * Generates a new style-consistent source code file with automated syntax verification.
 * @param {string} instruction - Natural language description of what to write.
 * @param {string} targetPath - Relative destination path.
 * @returns {Promise<{ generationId: number, content: string, syntaxOk: boolean, examples: string[] }>}
 * @throws {AppError} If inference fails or target configuration is invalid.
 */
export async function generate(instruction, targetPath) {
  // 1. Load project style rules
  let styleSummary = 'Standard JavaScript project using camelCase and async/await.';
  try {
    const stylePath = path.join(PROJECT_ROOT, '.jaide', 'style.json');
    const rawStyle = await fs.readFile(stylePath, 'utf8');
    const parsedStyle = JSON.parse(rawStyle);
    styleSummary = parsedStyle.summary || rawStyle;
  } catch (err) {
    console.warn(`[GENERATION] Could not load style.json: ${err.message}`);
  }

  // 2. Collect contextual reference examples
  const examples = await pickExamples(targetPath);
  const examplePaths = examples.map((e) => e.path);

  // 3. Check for mock mode
  let rawOutput;
  if (env.USE_AI_MOCKS) {
    const mockPath = path.resolve(process.cwd(), 'src/mocks/generate.json');
    try {
      const mockRaw = await fs.readFile(mockPath, 'utf8');
      const mockObj = JSON.parse(mockRaw);
      rawOutput = mockObj.content;
    } catch {
      rawOutput = 'export const demo = true;';
    }
  } else {
    // 4. Construct prompt and invoke Ollama (temperature 0.2)
    const messages = buildGeneratePrompt({
      instruction,
      targetPath,
      styleSummary,
      examples
    });

    rawOutput = await ask(messages, { json: false, temperature: 0.2 });
  }

  // 5. Extract source code from markdown fences
  let generatedCode = extractCodeBlock(rawOutput);

  // 6. Syntax validation with one-shot error repair
  let syntaxCheck = await checkSyntax(generatedCode);

  if (!syntaxCheck.ok && !env.USE_AI_MOCKS) {
    console.warn(`[GENERATION] Syntax check failed. Prompting AI model for single fix attempt...`);
    const repairMessages = [
      {
        role: 'system',
        content: 'You are a JavaScript expert. Fix the syntax errors and return only the corrected valid JavaScript code inside ```javascript blocks.'
      },
      {
        role: 'user',
        content: `The following generated code failed "node --check" syntax validation with error:\n${syntaxCheck.error}\n\nCode:\n${generatedCode}\n\nPlease output the completely fixed, valid code.`
      }
    ];

    try {
      const repairOutput = await ask(repairMessages, { json: false, temperature: 0.2 });
      const repairedCode = extractCodeBlock(repairOutput);
      const recheck = await checkSyntax(repairedCode);
      if (recheck.ok) {
        generatedCode = repairedCode;
        syntaxCheck = recheck;
      }
    } catch (err) {
      console.warn(`[GENERATION] Repair attempt failed: ${err.message}`);
    }
  }

  // 7. Persist record in database
  const projectName = path.basename(PROJECT_ROOT);
  const projectId = await upsertProject({
    name: projectName,
    rootPath: PROJECT_ROOT
  });

  const generationId = await saveGeneration({
    projectId,
    instruction,
    targetPath,
    model: env.MODEL,
    syntaxOk: syntaxCheck.ok
  });

  return {
    generationId,
    content: generatedCode,
    syntaxOk: syntaxCheck.ok,
    examples: examplePaths
  };
}
