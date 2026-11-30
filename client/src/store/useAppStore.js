/**
 * @file   client/src/store/useAppStore.js
 * @layer  store
 * @owner  Frontend (Lakshita)
 * @desc   Global Zustand store managing file tree, active tabs, editor state, and live problem diagnostics.
 */

import { create } from 'zustand';
import {
  getHealth,
  getFileTree,
  getFileContent,
  saveFileContent,
  createFile,
  analyse,
  reviewFinding,
  generateFile,
  reviewGeneration,
  getProblems,
  checkLive
} from '../api/client.js';

let typingDebounceTimer = null;
let latestRequestId = 0;

// ── Application Store ────────────────────────────────────────────────────────

export const useAppStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────────
  tree: [],
  openTabs: [],
  activePath: null,
  jumpToLine: null,
  health: {
    status: 'degraded',
    mysql: false,
    ollama: false,
    model: ''
  },
  isLoadingTree: false,
  isLoadingFile: false,
  errorMessage: null,

  // ── Live Problems State ────────────────────────────────────────────────────
  problems: [],
  problemsMeta: {
    checkedAt: null,
    durationMs: 0,
    fileCount: 0
  },
  liveStatus: 'off', // 'connected' | 'reconnecting' | 'off'
  isProblemsOpen: true,

  // ── Analysis State ─────────────────────────────────────────────────────────
  findingsByPath: {},
  isAnalysing: false,
  analyseError: null,

  // ── Generation State ───────────────────────────────────────────────────────
  isNewFileDialogOpen: false,
  isGenerating: false,
  generationResult: null,
  generationError: null,

  // ── Selectors ──────────────────────────────────────────────────────────────

  /**
   * Filters project problems for a specific file path.
   * @param {string} path - Target relative file path.
   * @returns {Array} List of problems matching the path.
   */
  problemsByPath: (path) => {
    return get().problems.filter((p) => p.path === path);
  },

  /**
   * Aggregates error and warning counts mapped by file path.
   * @returns {Record<string, { errors: number, warnings: number }>}
   */
  countsByPath: () => {
    const counts = {};
    for (const p of get().problems) {
      if (!counts[p.path]) {
        counts[p.path] = { errors: 0, warnings: 0 };
      }
      if (p.severity === 'error') {
        counts[p.path].errors += 1;
      } else {
        counts[p.path].warnings += 1;
      }
    }
    return counts;
  },

  /**
   * Calculates overall project error and warning totals.
   * @returns {{ errors: number, warnings: number }}
   */
  totalCounts: () => {
    let errors = 0;
    let warnings = 0;
    for (const p of get().problems) {
      if (p.severity === 'error') errors += 1;
      else warnings += 1;
    }
    return { errors, warnings };
  },

  // ── Live Problem Actions ───────────────────────────────────────────────────

  /**
   * Sets current problem results from disk or live checker.
   * @param {{ checkedAt?: string, durationMs?: number, fileCount?: number, problems: Array }} result
   */
  setProblems: (result) => {
    if (!result) return;
    set({
      problems: result.problems || [],
      problemsMeta: {
        checkedAt: result.checkedAt || new Date().toISOString(),
        durationMs: result.durationMs || 0,
        fileCount: result.fileCount || 0
      }
    });
  },

  /**
   * Updates SSE connection lifecycle state.
   * @param {'connected'|'reconnecting'|'off'} liveStatus
   */
  setLiveStatus: (liveStatus) => {
    set({ liveStatus });
  },

  /**
   * Toggles visibility of the bottom Problems panel.
   */
  toggleProblems: () => {
    set((state) => ({ isProblemsOpen: !state.isProblemsOpen }));
  },

  /**
   * Handles incoming SSE problem push from disk, re-running in-memory overrides if tabs are dirty.
   * @param {object} streamResult
   */
  handleStreamResult: (streamResult) => {
    const { openTabs } = get();
    get().setProblems(streamResult);

    // NOTE: If any open tab has unsaved changes, immediately re-check with overrides
    // because the disk watch result does not know about buffer modifications in RAM.
    const dirtyTabs = openTabs.filter((t) => t.isDirty);
    if (dirtyTabs.length > 0) {
      const overrides = dirtyTabs.map((t) => ({ path: t.path, content: t.content }));
      const reqId = ++latestRequestId;
      checkLive(overrides)
        .then((result) => {
          if (reqId === latestRequestId) {
            get().setProblems(result);
          }
        })
        .catch((err) => {
          console.warn('[LIVE CHECK] Override re-check failed:', err);
        });
    }
  },

  // ── Actions: Tree & Tabs ───────────────────────────────────────────────────

  /**
   * Loads project directory hierarchy from the backend.
   * @returns {Promise<void>}
   */
  fetchTree: async () => {
    set({ isLoadingTree: true, errorMessage: null });
    try {
      const tree = await getFileTree();
      set({ tree, isLoadingTree: false });
    } catch (err) {
      set({ errorMessage: err.message, isLoadingTree: false });
    }
  },

  /**
   * Opens a file in a tab; reuses existing tab or fetches content from server.
   * @param {string} path - Relative project file path.
   * @returns {Promise<void>}
   */
  openFile: async (path) => {
    const { openTabs } = get();
    const existing = openTabs.find((t) => t.path === path);

    if (existing) {
      set({ activePath: path, errorMessage: null });
      return;
    }

    set({ isLoadingFile: true, errorMessage: null });
    try {
      const res = await getFileContent(path);
      set((state) => ({
        openTabs: [...state.openTabs, { path, content: res.content, isDirty: false }],
        activePath: path,
        isLoadingFile: false
      }));
    } catch (err) {
      set({ errorMessage: err.message, isLoadingFile: false });
    }
  },

  /**
   * Updates editor buffer content for a specified file tab, marks it dirty,
   * and debounces a live problem check with all dirty tabs as overrides.
   * @param {string} path - Target tab path.
   * @param {string} content - Updated text content.
   */
  updateContent: (path, content) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.path === path ? { ...tab, content, isDirty: true } : tab
      )
    }));

    // Debounce live problem check by 500 ms
    if (typingDebounceTimer) {
      clearTimeout(typingDebounceTimer);
    }

    typingDebounceTimer = setTimeout(async () => {
      const { openTabs } = get();
      const dirtyTabs = openTabs.filter((t) => t.isDirty);
      if (dirtyTabs.length === 0) return;

      const overrides = dirtyTabs.map((t) => ({ path: t.path, content: t.content }));
      const reqId = ++latestRequestId;

      try {
        const result = await checkLive(overrides);
        // Discard stale out-of-order responses
        if (reqId === latestRequestId) {
          get().setProblems(result);
        }
      } catch (err) {
        console.warn('[LIVE CHECK] Typing check failed:', err);
      }
    }, 500);
  },

  /**
   * Saves the currently active open tab to disk via the backend API.
   * @returns {Promise<void>}
   */
  saveActiveFile: async () => {
    const { activePath, openTabs } = get();
    if (!activePath) return;

    const currentTab = openTabs.find((t) => t.path === activePath);
    if (!currentTab || !currentTab.isDirty) return;

    try {
      await saveFileContent(activePath, currentTab.content);
      set((state) => ({
        openTabs: state.openTabs.map((tab) =>
          tab.path === activePath ? { ...tab, isDirty: false } : tab
        ),
        errorMessage: null
      }));

      // Immediately re-check remaining dirty tabs or disk state
      const remainingDirty = get().openTabs.filter((t) => t.isDirty);
      const overrides = remainingDirty.map((t) => ({ path: t.path, content: t.content }));
      const reqId = ++latestRequestId;
      checkLive(overrides)
        .then((result) => {
          if (reqId === latestRequestId) {
            get().setProblems(result);
          }
        })
        .catch(() => {});
    } catch (err) {
      set({ errorMessage: `Save failed: ${err.message}` });
    }
  },

  /**
   * Closes a tab, prompting for confirmation if unsaved changes exist.
   * @param {string} path - Target tab path to close.
   */
  closeTab: (path) => {
    const { openTabs, activePath } = get();
    const tabToClose = openTabs.find((t) => t.path === path);

    if (tabToClose?.isDirty) {
      const confirmClose = window.confirm(
        `File '${path}' has unsaved changes. Do you want to close it anyway?`
      );
      if (!confirmClose) return;
    }

    const nextTabs = openTabs.filter((t) => t.path !== path);
    let nextActivePath = activePath;

    if (activePath === path) {
      if (nextTabs.length > 0) {
        const closedIndex = openTabs.findIndex((t) => t.path === path);
        const newIndex = Math.min(closedIndex, nextTabs.length - 1);
        nextActivePath = nextTabs[newIndex].path;
      } else {
        nextActivePath = null;
      }
    }

    set({ openTabs: nextTabs, activePath: nextActivePath });
  },

  /**
   * Changes the currently displayed active file path.
   * @param {string} path - File path to activate.
   */
  setActivePath: (path) => {
    set({ activePath: path });
  },

  /**
   * Sets target line and optional column for Monaco editor jump navigation.
   * @param {number|{ line: number, column?: number }|null} target
   */
  setJumpToLine: (target) => {
    if (typeof target === 'number') {
      set({ jumpToLine: { line: target, column: 1 } });
    } else {
      set({ jumpToLine: target });
    }
  },

  /**
   * Polls and updates backend health status.
   * @returns {Promise<void>}
   */
  fetchHealth: async () => {
    try {
      const health = await getHealth();
      set({ health });
    } catch (err) {
      set({
        health: {
          status: 'degraded',
          mysql: false,
          ollama: false,
          model: 'Unavailable'
        }
      });
    }
  },

  // ── Actions: Analysis ──────────────────────────────────────────────────────

  /**
   * Executes AI code analysis on the provided file path and buffer content.
   * @param {string} path - Project-relative file path.
   * @param {string} content - Current editor buffer text.
   * @returns {Promise<void>}
   */
  runAnalysis: async (path, content) => {
    set({ isAnalysing: true, analyseError: null });
    try {
      const result = await analyse(path, content);
      set((state) => ({
        findingsByPath: {
          ...state.findingsByPath,
          [path]: result.findings || []
        },
        isAnalysing: false
      }));
    } catch (err) {
      set({
        analyseError: err.message || 'Analysis failed. Check backend connection.',
        isAnalysing: false
      });
    }
  },

  /**
   * Marks a finding as accepted or dismissed in the database and updates state.
   * @param {string} path - File path containing the finding.
   * @param {number} findingId - Finding database primary key.
   * @param {boolean} accepted - True for accepted, false for dismissed.
   * @returns {Promise<void>}
   */
  reviewFindingAction: async (path, findingId, accepted) => {
    try {
      await reviewFinding(findingId, accepted);
      set((state) => {
        const fileFindings = state.findingsByPath[path] || [];
        const updated = fileFindings.map((f) =>
          f.id === findingId ? { ...f, accepted } : f
        );
        return {
          findingsByPath: {
            ...state.findingsByPath,
            [path]: updated
          }
        };
      });
    } catch (err) {
      console.error('Failed to update finding status:', err);
    }
  },

  // ── Actions: Generation ────────────────────────────────────────────────────

  /**
   * Toggles the visibility state of the New File modal dialog.
   * @param {boolean} isOpen
   */
  setNewFileDialogOpen: (isOpen) => {
    set({
      isNewFileDialogOpen: isOpen,
      generationResult: null,
      generationError: null
    });
  },

  /**
   * Generates a new file using the AI model based on natural language instructions.
   * @param {string} instruction - What the new file should do.
   * @param {string} targetPath - Intended file path.
   * @returns {Promise<void>}
   */
  generateNewFile: async (instruction, targetPath) => {
    set({ isGenerating: true, generationError: null, generationResult: null });
    try {
      const result = await generateFile(instruction, targetPath);
      set({ generationResult: result, isGenerating: false });
    } catch (err) {
      set({
        generationError: err.message || 'File generation failed.',
        isGenerating: false
      });
    }
  },

  /**
   * Accepts and writes the generated file to disk, updating DB and editor tabs.
   * @param {string} targetPath - Relative destination path.
   * @param {string} content - Final file text.
   * @param {number} generationId - Database record ID.
   * @returns {Promise<void>}
   */
  acceptGeneratedFile: async (targetPath, content, generationId) => {
    try {
      // 1. Create file on disk (POST /api/files - will throw 409 if file exists)
      await createFile(targetPath, content);

      // 2. Mark accepted in database
      await reviewGeneration(generationId, true);

      // 3. Refresh file tree so the new file appears in the explorer
      await get().fetchTree();

      // 4. Open the new file in tabs
      await get().openFile(targetPath);

      // 5. Close dialog
      set({
        isNewFileDialogOpen: false,
        generationResult: null,
        generationError: null
      });
    } catch (err) {
      set({ generationError: err.message });
      throw err;
    }
  }
}));
