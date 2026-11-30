/**
 * @file   server/src/prompts/analyse.v1.js
 * @layer  service
 * @owner  AI (Shivang)
 * @desc   Prompt templates structuring input code and style rules for Ollama file analysis.
 */

// ── Analysis Prompt Builder ──────────────────────────────────────────────────

/**
 * Creates prompt message payload for static code review and bug inspection.
 * @param {object} params
 * @param {string} params.filePath - Relative path of the file being examined.
 * @param {string} params.codeWithLineNumbers - File contents formatted with prefixed line numbers.
 * @param {string} params.styleSummary - Summarized architectural and stylistic guidelines.
 * @returns {Array<{ role: 'system'|'user', content: string }>} Formatted messages array for Ollama.
 */
export function buildAnalysePrompt({ filePath, codeWithLineNumbers, styleSummary }) {
  const systemPrompt = `You are a strict, expert static code analysis engine.
Review the user's code for defects across three specific categories:
1. "bug": Logical errors, unhandled null/undefined values, missing await keywords, runtime exceptions.
2. "security": Vulnerabilities, unescaped queries, injection vectors, unsafe input handling.
3. "style": Inconsistent naming (e.g. snake_case instead of camelCase), violated team standards.

Output MUST be a single valid JSON object strictly matching this schema:
{
  "findings": [
    {
      "line": 14,
      "category": "bug",
      "severity": "high",
      "message": "Clear, concise sentence describing the exact issue.",
      "fix": "Actionable suggestion or code replacement to resolve it."
    }
  ]
}

Strict Rules:
- "category" must be strictly one of: "bug", "security", "style"
- "severity" must be strictly one of: "high", "medium", "low"
- "line" must correspond to a valid line number in the user code where the issue occurs
- If no problems exist, return {"findings": []}
- Output JSON ONLY. No markdown fences, no surrounding commentary.`;

  const userPrompt = `Project Style Rules:
${styleSummary}

Target File: ${filePath}

Code to analyze:
${codeWithLineNumbers}`;

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];
}
