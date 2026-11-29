/**
 * @file   server/src/prompts/generate.v1.js
 * @layer  service
 * @owner  AI (Shivang)
 * @desc   Prompt templates structuring style guides, codebase examples, and user generation instructions.
 */

// ── Generation Prompt Builder ────────────────────────────────────────────────

/**
 * Builds prompt messages array instructing Ollama to generate code matching project style.
 * @param {object} params
 * @param {string} params.instruction - Natural language specification of what to code.
 * @param {string} params.targetPath - Relative path of the intended output file.
 * @param {string} params.styleSummary - Summarized project coding style and formatting rules.
 * @param {Array<{ path: string, content: string }>} params.examples - Sample reference files from the repo.
 * @returns {Array<{ role: 'system'|'user', content: string }>} Formatted messages for Ollama.
 */
export function buildGeneratePrompt({ instruction, targetPath, styleSummary, examples }) {
  const systemPrompt = `You are a principal software engineer generating new code that perfectly matches an existing project.
You must adhere strictly to the project's coding style, conventions, error handling, and response structures.

Style Rules:
${styleSummary}

Output Requirements:
- Write ONLY production-ready, clean, valid JavaScript code.
- Return the entire generated file within a single \`\`\`javascript code block.
- Do not include explanatory text, setup instructions, or chatter outside the code block.`;

  const exampleSections = examples.length > 0
    ? examples
        .map(
          (ex, idx) => `--- Example ${idx + 1}: ${ex.path} ---
${ex.content}`
        )
        .join('\n\n')
    : '(No reference examples available)';

  const userPrompt = `Here are reference files from the current project showing our exact style:
${exampleSections}

--- Task ---
Target File Path: ${targetPath}
User Instruction: ${instruction}

Please write the complete, functional code for ${targetPath} copying our exact conventions and architecture.`;

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];
}
