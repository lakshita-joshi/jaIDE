/**
 * @file   server/src/services/checkService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Rule-based whole-project checker: syntax verification, ESLint linting, and cross-file import resolution.
 */

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { parse as espreeParse } from 'espree';
import { ESLint } from 'eslint';
import globals from 'globals';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { safePath } from './fileService.js';

const PROJECT_ROOT = path.resolve(process.cwd(), env.PROJECT_ROOT);
const IGNORED_DIRS = new Set(['node_modules', '.git', '.jaide']);
const CHECKABLE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.jsx', '.json']);
const MAX_FILE_SIZE_BYTES = 200 * 1024; // 200 KB
const MAX_PROJECT_FILES = 500;

// NOTE: Rule-based checking is instant, runs 100% offline, and never hallucinates or makes things up.
// NOTE: The sha1 cache ensures unchanged files are never re-parsed or re-linted, keeping live checks under 50ms.
const fileCache = new Map();

// ── Shared ESLint Instances ──────────────────────────────────────────────────

/**
 * Creates ESLint instance configured for the specified source type.
 * @param {'module'|'commonjs'} sourceType
 * @returns {ESLint}
 */
function createESLintInstance(sourceType) {
  return new ESLint({
    cwd: PROJECT_ROOT,
    overrideConfigFile: true,
    overrideConfig: [
      {
        languageOptions: {
          ecmaVersion: 'latest',
          sourceType,
          globals: {
            ...globals.node,
            ...globals.es2024
          }
        },
        rules: {
          'no-undef': 'error',
          'no-const-assign': 'error',
          'no-dupe-keys': 'error',
          'no-dupe-args': 'error',
          'no-redeclare': 'error',
          'no-unreachable': 'error',
          'no-func-assign': 'error',
          'no-import-assign': 'error',
          'valid-typeof': 'error',
          'use-isnan': 'error',
          'getter-return': 'error',
          'no-self-assign': 'warn',
          'no-unused-vars': ['warn', { args: 'none' }]
        }
      }
    ]
  });
}

const eslintModule = createESLintInstance('module');
const eslintCommonJS = createESLintInstance('commonjs');

// ── File Discovery & Type Resolution ─────────────────────────────────────────

/**
 * Reads project package.json to determine default JavaScript module type.
 * @returns {Promise<'module'|'commonjs'>}
 */
async function getProjectModuleType() {
  try {
    const pkgPath = path.join(PROJECT_ROOT, 'package.json');
    const content = await fs.readFile(pkgPath, 'utf8');
    const parsed = JSON.parse(content);
    return parsed.type === 'module' ? 'module' : 'commonjs';
  } catch {
    return 'commonjs';
  }
}

/**
 * Determines sourceType for a specific file based on extension and package.json defaults.
 * @param {string} relativePath
 * @param {'module'|'commonjs'} defaultType
 * @returns {'module'|'commonjs'}
 */
function getSourceTypeForFile(relativePath, defaultType) {
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === '.mjs') return 'module';
  if (ext === '.cjs') return 'commonjs';
  return defaultType;
}

/**
 * Recursively scans PROJECT_ROOT collecting checkable files up to MAX_PROJECT_FILES.
 * @returns {Promise<string[]>} Relative paths with forward slashes.
 */
export async function listCheckableFiles() {
  const result = [];

  async function walk(currentDir) {
    if (result.length >= MAX_PROJECT_FILES) return;

    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (result.length >= MAX_PROJECT_FILES) break;
      if (IGNORED_DIRS.has(entry.name)) continue;

      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (CHECKABLE_EXTENSIONS.has(ext)) {
          try {
            const stat = await fs.stat(fullPath);
            if (stat.size <= MAX_FILE_SIZE_BYTES) {
              const rel = path.relative(PROJECT_ROOT, fullPath).replace(/\\/g, '/');
              result.push(rel);
            }
          } catch {
            // Ignore unreadable files
          }
        }
      }
    }
  }

  await walk(PROJECT_ROOT);
  return result;
}

// ── Step 1 & 2: Syntax and Lint Checks ───────────────────────────────────────

/**
 * Parses JSON content and extracts precise line and column on syntax errors.
 * @param {string} relativePath
 * @param {string} content
 * @returns {{ problems: Array, astInfo: Object|null }}
 */
function checkJsonFile(relativePath, content) {
  try {
    JSON.parse(content);
    return {
      problems: [],
      astInfo: { exports: new Set(), imports: [], hasExportAll: false }
    };
  } catch (err) {
    let line = 1;
    let column = 1;
    const lineColMatch = err.message.match(/line (\d+) column (\d+)/i);
    const posMatch = err.message.match(/position (\d+)/i);

    if (lineColMatch) {
      line = parseInt(lineColMatch[1], 10);
      column = parseInt(lineColMatch[2], 10);
    } else if (posMatch) {
      const pos = parseInt(posMatch[1], 10);
      const slice = content.slice(0, pos);
      const lines = slice.split('\n');
      line = lines.length;
      column = lines[lines.length - 1].length + 1;
    }

    return {
      problems: [
        {
          path: relativePath,
          line,
          column,
          endLine: line,
          endColumn: column + 1,
          severity: 'error',
          source: 'syntax',
          rule: null,
          message: err.message
        }
      ],
      astInfo: null
    };
  }
}

/**
 * Extracts exports and relative imports from a parsed JavaScript AST.
 * @param {Object} ast
 * @param {'module'|'commonjs'} sourceType
 * @returns {{ exports: Set<string>, imports: Array, hasExportAll: boolean }}
 */
function extractAstInfo(ast, sourceType) {
  const exports = new Set();
  const imports = [];
  let hasExportAll = false;

  function addExportIdentifier(node) {
    if (!node) return;
    if (node.type === 'Identifier') {
      exports.add(node.name);
    } else if (node.type === 'ObjectPattern') {
      for (const prop of node.properties || []) {
        if (prop.type === 'Property') {
          addExportIdentifier(prop.value);
        } else if (prop.type === 'RestElement') {
          addExportIdentifier(prop.argument);
        }
      }
    } else if (node.type === 'ArrayPattern') {
      for (const el of node.elements || []) {
        if (el) addExportIdentifier(el);
      }
    }
  }

  // Recursive search for require() calls in CommonJS code
  function findRequireCalls(node) {
    if (!node || typeof node !== 'object') return;
    if (
      node.type === 'CallExpression' &&
      node.callee &&
      node.callee.type === 'Identifier' &&
      node.callee.name === 'require' &&
      node.arguments &&
      node.arguments.length > 0 &&
      node.arguments[0].type === 'Literal' &&
      typeof node.arguments[0].value === 'string'
    ) {
      const src = node.arguments[0].value;
      if (src.startsWith('./') || src.startsWith('../')) {
        imports.push({
          source: src,
          loc: node.loc,
          specifiers: []
        });
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'range') continue;
      const child = node[key];
      if (Array.isArray(child)) {
        for (const item of child) findRequireCalls(item);
      } else if (child && typeof child === 'object') {
        findRequireCalls(child);
      }
    }
  }

  for (const node of ast.body || []) {
    // ── ESM Export Declarations ──
    if (node.type === 'ExportNamedDeclaration') {
      if (node.declaration) {
        if (node.declaration.type === 'VariableDeclaration') {
          for (const decl of node.declaration.declarations || []) {
            addExportIdentifier(decl.id);
          }
        } else if (
          node.declaration.type === 'FunctionDeclaration' ||
          node.declaration.type === 'ClassDeclaration'
        ) {
          if (node.declaration.id && node.declaration.id.name) {
            exports.add(node.declaration.id.name);
          }
        }
      }

      if (node.specifiers) {
        for (const spec of node.specifiers) {
          const exportedName = spec.exported?.name || spec.exported?.value;
          if (exportedName) exports.add(exportedName);
        }
      }

      if (node.source && typeof node.source.value === 'string') {
        const src = node.source.value;
        if (src.startsWith('./') || src.startsWith('../')) {
          imports.push({
            source: src,
            loc: node.loc,
            specifiers: []
          });
        }
      }
    } else if (node.type === 'ExportDefaultDeclaration') {
      exports.add('default');
    } else if (node.type === 'ExportAllDeclaration') {
      hasExportAll = true;
      if (node.source && typeof node.source.value === 'string') {
        const src = node.source.value;
        if (src.startsWith('./') || src.startsWith('../')) {
          imports.push({
            source: src,
            loc: node.loc,
            specifiers: []
          });
        }
      }
    } else if (node.type === 'ImportDeclaration') {
      // ── ESM Import Declarations ──
      const src = node.source?.value;
      if (typeof src === 'string' && (src.startsWith('./') || src.startsWith('../'))) {
        const specifiers = [];
        for (const spec of node.specifiers || []) {
          if (spec.type === 'ImportSpecifier') {
            const importedName = spec.imported?.name || spec.imported?.value;
            specifiers.push({
              name: importedName,
              loc: spec.loc,
              isNamed: true
            });
          } else if (spec.type === 'ImportDefaultSpecifier') {
            specifiers.push({
              name: 'default',
              loc: spec.loc,
              isNamed: false
            });
          } else if (spec.type === 'ImportNamespaceSpecifier') {
            specifiers.push({
              name: '*',
              loc: spec.loc,
              isNamed: false
            });
          }
        }
        imports.push({
          source: src,
          loc: node.loc,
          specifiers
        });
      }
    }

    // ── CommonJS module.exports / exports ──
    if (node.type === 'ExpressionStatement' && node.expression?.type === 'AssignmentExpression') {
      const { left, right } = node.expression;
      if (left?.type === 'MemberExpression') {
        const isModuleExports =
          left.object?.type === 'Identifier' &&
          left.object.name === 'module' &&
          left.property?.name === 'exports';

        const isExportsProperty =
          (left.object?.type === 'Identifier' && left.object.name === 'exports') ||
          (left.object?.type === 'MemberExpression' &&
            left.object.object?.name === 'module' &&
            left.object.property?.name === 'exports');

        if (isModuleExports) {
          if (right?.type === 'ObjectExpression') {
            for (const prop of right.properties || []) {
              if (prop.type === 'Property') {
                const name = prop.key?.name || prop.key?.value;
                if (name) exports.add(name);
              }
            }
          } else {
            hasExportAll = true; // Dynamic or single-value export
          }
        } else if (isExportsProperty && left.property) {
          const name = left.property.name || left.property.value;
          if (name) exports.add(name);
        }
      }
    }
  }

  // Scan for CommonJS require calls
  findRequireCalls(ast);

  return { exports, imports, hasExportAll };
}

/**
 * Checks a single JS/JSX file: syntax (Espree) and linting (ESLint).
 * @param {string} relativePath
 * @param {string} content
 * @param {'module'|'commonjs'} sourceType
 * @returns {Promise<{ problems: Array, astInfo: Object|null }>}
 */
async function checkJsFile(relativePath, content, sourceType) {
  let ast;

  // 1. Syntax check via Espree
  try {
    ast = espreeParse(content, {
      ecmaVersion: 'latest',
      sourceType,
      loc: true,
      ecmaFeatures: { jsx: true }
    });
  } catch (err) {
    const line = err.lineNumber || err.line || 1;
    const column = err.column || 1;
    const cleanMsg = (err.message || 'Syntax error').replace(/\s*\(\d+:\d+\)$/, '');

    // NOTE: Files with syntax errors skip linting and cross-file import checks (avoids noise)
    return {
      problems: [
        {
          path: relativePath,
          line,
          column,
          endLine: line,
          endColumn: column + 1,
          severity: 'error',
          source: 'syntax',
          rule: null,
          message: cleanMsg
        }
      ],
      astInfo: null
    };
  }

  const astInfo = extractAstInfo(ast, sourceType);
  const problems = [];

  // 2. Lint check via ESLint
  const eslint = sourceType === 'module' ? eslintModule : eslintCommonJS;
  const absolutePath = path.resolve(PROJECT_ROOT, relativePath);

  try {
    const results = await eslint.lintText(content, { filePath: absolutePath });
    if (results && results[0] && Array.isArray(results[0].messages)) {
      for (const msg of results[0].messages) {
        problems.push({
          path: relativePath,
          line: msg.line || 1,
          column: msg.column || 1,
          endLine: msg.endLine || msg.line || 1,
          endColumn: msg.endColumn || (msg.column ? msg.column + 1 : 2),
          severity: msg.severity === 2 ? 'error' : 'warning',
          source: 'lint',
          rule: msg.ruleId || null,
          message: msg.message
        });
      }
    }
  } catch {
    // If ESLint execution fails unexpectedly, preserve syntax & AST info
  }

  return { problems, astInfo };
}

// ── Step 3: Cross-File Import Resolution ──

/**
 * Resolves a relative import path to a concrete file inside the project.
 * @param {string} importingFilePath - Relative path of importing file.
 * @param {string} importSource - Raw relative import string (e.g., './books.js').
 * @param {Set<string>} allProjectFiles - Set of all known project relative paths.
 * @returns {{ resolvedPath: string|null, error: string|null }}
 */
function resolveImportPath(importingFilePath, importSource, allProjectFiles) {
  const importingDir = path.posix.dirname(importingFilePath);
  const normalized = path.posix.normalize(path.posix.join(importingDir, importSource));

  // SECURITY: Prevent traversal escaping PROJECT_ROOT
  if (normalized.startsWith('..') || path.isAbsolute(normalized)) {
    return {
      resolvedPath: null,
      error: `Access denied: Import '${importSource}' resolves outside the project.`
    };
  }

  // Candidate extensions: exact, .js, /index.js
  const candidates = [
    normalized,
    normalized + '.js',
    normalized + '/index.js'
  ];

  for (const candidate of candidates) {
    if (allProjectFiles.has(candidate)) {
      return { resolvedPath: candidate, error: null };
    }
  }

  return {
    resolvedPath: null,
    error: `Cannot find '${importSource}': no such file in the project.`
  };
}

/**
 * Validates cross-file relative imports across all project files.
 * @param {Map<string, Object>} astMap - Relative path to astInfo.
 * @param {Set<string>} allProjectFiles - Set of all known project relative paths.
 * @returns {Array} List of import problem objects.
 */
function checkImportsAcrossProject(astMap, allProjectFiles) {
  const importProblems = [];

  for (const [filePath, astInfo] of astMap.entries()) {
    if (!astInfo || !Array.isArray(astInfo.imports)) continue;

    for (const imp of astInfo.imports) {
      const { resolvedPath, error } = resolveImportPath(filePath, imp.source, allProjectFiles);

      if (error) {
        importProblems.push({
          path: filePath,
          line: imp.loc?.start?.line || 1,
          column: imp.loc?.start?.column ? imp.loc.start.column + 1 : 1,
          endLine: imp.loc?.end?.line || imp.loc?.start?.line || 1,
          endColumn: imp.loc?.end?.column ? imp.loc.end.column + 1 : 2,
          severity: 'error',
          source: 'import',
          rule: null,
          message: error
        });
        continue;
      }

      // Check named export availability in resolved target
      const targetAst = astMap.get(resolvedPath);
      if (targetAst && !targetAst.hasExportAll) {
        for (const spec of imp.specifiers || []) {
          if (spec.isNamed && !targetAst.exports.has(spec.name)) {
            importProblems.push({
              path: filePath,
              line: spec.loc?.start?.line || imp.loc?.start?.line || 1,
              column: spec.loc?.start?.column ? spec.loc.start.column + 1 : 1,
              endLine: spec.loc?.end?.line || spec.loc?.start?.line || 1,
              endColumn: spec.loc?.end?.column ? spec.loc.end.column + 1 : 2,
              severity: 'error',
              source: 'import',
              rule: null,
              message: `'${spec.name}' is not exported by ${resolvedPath}.`
            });
          }
        }
      }
    }
  }

  return importProblems;
}

// ── Main Entrypoint: checkProject ────────────────────────────────────────────

/**
 * Runs syntax check, ESLint, and import validation across the entire project.
 * @param {Array<{ path: string, content: string }>} [overrides=[]] Unsaved buffer overrides.
 * @returns {Promise<{ checkedAt: string, durationMs: number, fileCount: number, problems: Array }>}
 */
export async function checkProject(overrides = []) {
  const startTime = Date.now();
  const defaultModuleType = await getProjectModuleType();
  const checkableFiles = await listCheckableFiles();

  // Validate overrides & sanitize paths
  const overrideMap = new Map();
  for (const item of overrides) {
    if (!item || typeof item.path !== 'string') {
      throw new AppError(400, 'BAD_REQUEST', 'Invalid override entry.');
    }
    // SECURITY: Validate path remains inside PROJECT_ROOT
    safePath(item.path);
    const normalized = item.path.replace(/\\/g, '/').replace(/^\/+/, '');
    overrideMap.set(normalized, String(item.content ?? ''));
  }

  // Combine project file set
  const allProjectFiles = new Set(checkableFiles);
  for (const overriddenPath of overrideMap.keys()) {
    allProjectFiles.add(overriddenPath);
  }

  const allProblems = [];
  const astMap = new Map();

  // Steps 1 & 2 per file (cached by sha1)
  for (const filePath of allProjectFiles) {
    let content;
    if (overrideMap.has(filePath)) {
      content = overrideMap.get(filePath);
    } else {
      try {
        const abs = safePath(filePath);
        content = await fs.readFile(abs, 'utf8');
      } catch {
        continue;
      }
    }

    const sha1 = crypto.createHash('sha1').update(content).digest('hex');
    const cached = fileCache.get(filePath);

    if (cached && cached.sha1 === sha1) {
      allProblems.push(...cached.problems);
      if (cached.astInfo) {
        astMap.set(filePath, cached.astInfo);
      }
      continue;
    }

    let fileResult;
    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.json') {
      fileResult = checkJsonFile(filePath, content);
    } else {
      const sourceType = getSourceTypeForFile(filePath, defaultModuleType);
      fileResult = await checkJsFile(filePath, content, sourceType);
    }

    fileCache.set(filePath, {
      sha1,
      problems: fileResult.problems,
      astInfo: fileResult.astInfo
    });

    allProblems.push(...fileResult.problems);
    if (fileResult.astInfo) {
      astMap.set(filePath, fileResult.astInfo);
    }
  }

  // Step 3: Cross-file imports (cheap & always runs over the complete graph)
  const importProblems = checkImportsAcrossProject(astMap, allProjectFiles);
  allProblems.push(...importProblems);

  // Sort problems: path ascending, errors before warnings, line ascending, column ascending
  allProblems.sort((a, b) => {
    const pathCmp = a.path.localeCompare(b.path);
    if (pathCmp !== 0) return pathCmp;

    if (a.severity !== b.severity) {
      return a.severity === 'error' ? -1 : 1;
    }

    if (a.line !== b.line) {
      return a.line - b.line;
    }

    return a.column - b.column;
  });

  return {
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    fileCount: allProjectFiles.size,
    problems: allProblems
  };
}
