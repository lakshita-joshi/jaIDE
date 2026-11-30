/**
 * @file   client/src/api/client.js
 * @layer  api
 * @owner  Frontend (Lakshita)
 * @desc   Central HTTP and SSE client performing network requests with normalized error handling.
 */

// ── Generic Request Wrapper ──────────────────────────────────────────────────

/**
 * Executes an HTTP fetch and unwraps JSON responses, standardizing API errors.
 * @param {string} url - API endpoint URL.
 * @param {RequestInit} [options={}] - Standard Fetch options.
 * @returns {Promise<any>} Parsed JSON response payload.
 * @throws {{ code: string, message: string }} Structured backend error object.
 */
export async function request(url, options = {}) {
  // TODO(major): Replace fetch network requests with Electron IPC bridge calls
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch (err) {
    // NOTE: Handle offline or network failure gracefully before parsing
    const networkError = new Error('Unable to connect to JAIDE backend server.');
    networkError.code = 'NETWORK_ERROR';
    throw networkError;
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    data = { code: 'INTERNAL', message: `Server returned HTTP ${res.status}` };
  }

  if (!res.ok) {
    const error = new Error(data.message || 'API request failed');
    error.code = data.code || 'INTERNAL';
    error.status = res.status;
    throw error;
  }

  return data;
}

// ── Health API ───────────────────────────────────────────────────────────────

/**
 * Queries server and subsystem diagnostic status.
 * @returns {Promise<{ status: 'ok'|'degraded', mysql: boolean, ollama: boolean, model: string }>}
 */
export async function getHealth() {
  return request('/api/health');
}

// ── Files API ────────────────────────────────────────────────────────────────

/**
 * Retrieves the complete file tree of the project.
 * @returns {Promise<Array<{ name: string, path: string, type: 'file'|'dir', children?: Array }>>}
 */
export async function getFileTree() {
  return request('/api/files/tree');
}

/**
 * Fetches the UTF-8 content of a file.
 * @param {string} path - Relative path to file.
 * @returns {Promise<{ path: string, content: string }>}
 */
export async function getFileContent(path) {
  return request(`/api/files/content?path=${encodeURIComponent(path)}`);
}

/**
 * Saves modified content to an existing file.
 * @param {string} path - Target relative file path.
 * @param {string} content - New file content.
 * @returns {Promise<{ ok: true }>}
 */
export async function saveFileContent(path, content) {
  return request('/api/files/content', {
    method: 'PUT',
    body: JSON.stringify({ path, content })
  });
}

/**
 * Creates a brand new file in the project.
 * @param {string} path - Target relative file path.
 * @param {string} [content=''] - Initial content.
 * @returns {Promise<{ ok: true }>}
 */
export async function createFile(path, content = '') {
  return request('/api/files', {
    method: 'POST',
    body: JSON.stringify({ path, content })
  });
}

// ── Analysis API ─────────────────────────────────────────────────────────────

/**
 * Triggers defect and style analysis on a given file.
 * @param {string} path - Relative file path.
 * @param {string} content - Source code content to analyze.
 * @returns {Promise<{ runId: number, findings: Array<object> }>}
 */
export async function analyse(path, content) {
  return request('/api/analyse', {
    method: 'POST',
    body: JSON.stringify({ path, content })
  });
}

/**
 * Updates review acceptance state for a finding in the database.
 * @param {number} id - Finding database ID.
 * @param {boolean} accepted - True if accepted, false if dismissed.
 * @returns {Promise<{ ok: true }>}
 */
export async function reviewFinding(id, accepted) {
  return request(`/api/findings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ accepted })
  });
}

// ── Generation API ───────────────────────────────────────────────────────────

/**
 * Generates a new file adhering to project style and conventions.
 * @param {string} instruction - Natural language task instruction.
 * @param {string} targetPath - Relative destination file path.
 * @returns {Promise<{ generationId: number, content: string, syntaxOk: boolean, examples: string[] }>}
 */
export async function generateFile(instruction, targetPath) {
  return request('/api/generate', {
    method: 'POST',
    body: JSON.stringify({ instruction, targetPath })
  });
}

/**
 * Marks whether the user accepted and persisted the generated file.
 * @param {number} id - Generation ID.
 * @param {boolean} accepted - True if accepted.
 * @returns {Promise<{ ok: true }>}
 */
export async function reviewGeneration(id, accepted) {
  return request(`/api/generate/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ accepted })
  });
}

// ── Live Problem Checker API ─────────────────────────────────────────────────

/**
 * Retrieves full-project problem diagnostic results from disk.
 * @returns {Promise<{ checkedAt: string, durationMs: number, fileCount: number, problems: Array }>}
 */
export async function getProblems() {
  return request('/api/check');
}

/**
 * Evaluates live project problems with in-memory unsaved buffer overrides.
 * @param {Array<{ path: string, content: string }>} overrides - Active unsaved tab buffers.
 * @returns {Promise<{ checkedAt: string, durationMs: number, fileCount: number, problems: Array }>}
 */
export async function checkLive(overrides = []) {
  return request('/api/check', {
    method: 'POST',
    body: JSON.stringify({ overrides })
  });
}

/**
 * Opens Server-Sent Events (SSE) stream pushing live problem diagnostics in real-time.
 * @param {(result: object) => void} onResult - Callback triggered with incoming problem payloads.
 * @param {(status: 'connected'|'reconnecting'|'off') => void} [onStatus] - Connection status callback.
 * @returns {() => void} Teardown function closing the event stream.
 */
export function openProblemStream(onResult, onStatus) {
  let eventSource = null;

  try {
    eventSource = new EventSource('/api/check/stream');

    eventSource.onopen = () => {
      if (onStatus) onStatus('connected');
    };

    eventSource.addEventListener('problems', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (onResult) onResult(data);
        if (onStatus) onStatus('connected');
      } catch (err) {
        console.error('[SSE] Failed to parse problem event payload:', err);
      }
    });

    eventSource.onerror = () => {
      // EventSource auto-reconnects natively
      if (onStatus) onStatus('reconnecting');
    };
  } catch (err) {
    if (onStatus) onStatus('off');
  }

  return () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    if (onStatus) onStatus('off');
  };
}
