/**
 * @file   client/src/components/CodeEditor.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Hosts Monaco editor instance with keybindings, one model per file path, and line jumping.
 */

import React, { useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { useAppStore } from '../store/useAppStore.js';

// ── Language Helper ──────────────────────────────────────────────────────────

/**
 * Infers Monaco language ID from file extension.
 * @param {string} filePath - Path to file.
 * @returns {string} Language mode.
 */
function getLanguage(filePath) {
  if (filePath.endsWith('.js') || filePath.endsWith('.jsx')) return 'javascript';
  if (filePath.endsWith('.json')) return 'json';
  if (filePath.endsWith('.md')) return 'markdown';
  if (filePath.endsWith('.css')) return 'css';
  if (filePath.endsWith('.html')) return 'html';
  if (filePath.endsWith('.sql')) return 'sql';
  return 'plaintext';
}

// ── Editor Component ─────────────────────────────────────────────────────────

/**
 * Monaco code editor container component.
 * @returns {JSX.Element}
 */
export default function CodeEditor() {
  const editorRef = useRef(null);
  const {
    openTabs,
    activePath,
    updateContent,
    saveActiveFile,
    jumpToLine,
    setJumpToLine,
    isLoadingFile
  } = useAppStore();

  const currentTab = openTabs.find((t) => t.path === activePath);

  // ── Jump to Line Navigation ────────────────────────────────────────────────
  useEffect(() => {
    if (editorRef.current && jumpToLine !== null) {
      editorRef.current.revealLineInCenter(jumpToLine);
      editorRef.current.setPosition({ lineNumber: jumpToLine, column: 1 });
      editorRef.current.focus();
      setJumpToLine(null);
    }
  }, [jumpToLine, setJumpToLine]);

  /**
   * Captures editor mount and attaches keyboard shortcuts.
   * @param {import('monaco-editor').editor.IStandaloneCodeEditor} editor
   * @param {typeof import('monaco-editor')} monaco
   */
  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;

    // NOTE: Bind Ctrl+S / Cmd+S shortcut directly to the save action in the store
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      saveActiveFile();
    });
  };

  if (isLoadingFile) {
    return <div className="editor-empty">Loading file...</div>;
  }

  if (!activePath || !currentTab) {
    return (
      <div className="editor-empty">
        <p>No file open</p>
        <p>Select a file from the explorer or press <kbd>Ctrl+S</kbd> to save active file.</p>
      </div>
    );
  }

  return (
    <div className="editor-wrapper">
      <Editor
        height="100%"
        theme="vs-dark"
        path={activePath}
        language={getLanguage(activePath)}
        value={currentTab.content}
        onChange={(value) => updateContent(activePath, value || '')}
        onMount={handleEditorDidMount}
        options={{
          fontSize: 14,
          fontFamily: 'var(--font-mono)',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2
        }}
      />
    </div>
  );
}
