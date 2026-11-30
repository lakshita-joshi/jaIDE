/**
 * @file   client/src/App.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Root application component managing keyboard shortcuts and bootstrapping state.
 */

import React, { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import { useAppStore } from './store/useAppStore.js';

// ── Root App Component ───────────────────────────────────────────────────────

/**
 * Top-level application component bootstrapping project data and shortcuts.
 * @returns {JSX.Element}
 */
export default function App() {
  const { fetchTree, activePath, closeTab, saveActiveFile } = useAppStore();

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  // ── Global Keyboard Shortcuts ──────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // NOTE: Intercept Ctrl+S / Cmd+S globally to prevent browser save dialog
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveActiveFile();
      }

      // NOTE: Intercept Ctrl+W / Cmd+W to close active file tab instead of browser tab
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (activePath) {
          closeTab(activePath);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePath, closeTab, saveActiveFile]);

  return <Layout />;
}
