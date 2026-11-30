/**
 * @file   client/src/components/Layout.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Top-level grid container organizing sidebar, editor workspace, right AI panel, and status bar.
 */

import React from 'react';
import FileTree from './FileTree.jsx';
import Tabs from './Tabs.jsx';
import CodeEditor from './CodeEditor.jsx';
import FindingsPanel from './FindingsPanel.jsx';
import StatusBar from './StatusBar.jsx';
import NewFileDialog from './NewFileDialog.jsx';

// ── Application Layout ───────────────────────────────────────────────────────

/**
 * Main application shell orchestrating primary panels.
 * @returns {JSX.Element}
 */
export default function Layout() {
  return (
    <div className="app-layout">
      {/* ── Left Sidebar: File Tree ── */}
      <aside className="layout-sidebar">
        <div className="sidebar-header">Explorer</div>
        <FileTree />
      </aside>

      {/* ── Middle: Tabs and Monaco Editor ── */}
      <main className="layout-main">
        <Tabs />
        <CodeEditor />
      </main>

      {/* ── Right Panel: Findings and AI Actions ── */}
      <section className="layout-panel">
        <FindingsPanel />
      </section>

      {/* ── Bottom: Subsystem Status Bar ── */}
      <StatusBar />

      {/* ── Modal Dialog: Generation ── */}
      <NewFileDialog />
    </div>
  );
}
