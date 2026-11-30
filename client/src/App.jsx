/**
 * @file   client/src/App.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Root application component managing keyboard shortcuts, SSE problem streaming, and state bootstrapping.
 */

import React, { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import { useAppStore } from './store/useAppStore.js';
import { getProblems, openProblemStream } from './api/client.js';

// ── Root App Component ───────────────────────────────────────────────────────

/**
 * Top-level application component bootstrapping project data, live streams, and shortcuts.
 * @returns {JSX.Element}
 */
export default function App() {
  const {
    fetchTree,
    activePath,
    closeTab,
    saveActiveFile,
    setProblems,
    setLiveStatus,
    handleStreamResult,
    toggleProblems
  } = useAppStore();

  useEffect(() => {
    fetchTree();

    // NOTE: Initial fill from disk ensures problems are shown immediately without waiting for disk changes
    getProblems()
      .then((res) => {
        setProblems(res);
      })
      .catch((err) => {
        console.warn('[APP] Initial problems check failed:', err);
      });

    // NOTE: Establish live Server-Sent Events stream for real-time background disk change notifications
    const closeStream = openProblemStream(
      (data) => {
        handleStreamResult(data);
      },
      (status) => {
        setLiveStatus(status);
      }
    );

    return () => {
      closeStream();
    };
  }, [fetchTree, setProblems, setLiveStatus, handleStreamResult]);

  // ── Global Keyboard Shortcuts ──────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // NOTE: Intercept Ctrl+S / Cmd+S globally to prevent browser save dialog
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveActiveFile();
      }

      // NOTE: Intercept Ctrl+W / Cmd+W to close active file tab instead of browser tab
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (activePath) {
          closeTab(activePath);
        }
      }

      // NOTE: Ctrl+Shift+M / Cmd+Shift+M toggles Problems panel (VS Code native shortcut)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleProblems();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePath, closeTab, saveActiveFile, toggleProblems]);

  return <Layout />;
}
