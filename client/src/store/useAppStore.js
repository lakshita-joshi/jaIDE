/**
 * @file   client/src/store/useAppStore.js
 * @layer  store
 * @owner  Frontend (Lakshita)
 * @desc   Global Zustand store managing file tree, active tabs, editor state, and diagnostics.
 */

import { create } from 'zustand';
import {
  getHealth,
  getFileTree,
  getFileContent,
  saveFileContent,
  analyse,
  reviewFinding
} from '../api/client.js';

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

  // ── Analysis State ─────────────────────────────────────────────────────────
  findingsByPath: {},
  isAnalysing: false,
  analyseError: null,

  // ── Actions ────────────────────────────────────────────────────────────────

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
   * Updates editor buffer content for a specified file tab and marks it dirty.
   * @param {string} path - Target tab path.
   * @param {string} content - Updated text content.
   */
  updateContent: (path, content) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.path === path ? { ...tab, content, isDirty: true } : tab
      )
    }));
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
   * Sets target line number for Monaco editor jump navigation.
   * @param {number|null} line - Target 1-based line number.
   */
  setJumpToLine: (line) => {
    set({ jumpToLine: line });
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
      // NOTE: Fall back to degraded state when health endpoint is unreachable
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
  }
}));
