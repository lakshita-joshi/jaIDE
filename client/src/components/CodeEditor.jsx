/**
 * @file   client/src/components/CodeEditor.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Hosts Monaco editor instance with keybindings, dual-source markers (AI vs live checks), and line jumping.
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
  if (filePath.endsWith('.mjs') || filePath.endsWith('.cjs')) return 'javascript';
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
  const monacoRef = useRef(null);

  const {
    openTabs,
    activePath,
    updateContent,
    saveActiveFile,
    jumpToLine,
    setJumpToLine,
    isLoadingFile,
    findingsByPath,
    problems
  } = useAppStore();

  const currentTab = openTabs.find((t) => t.path === activePath);

  // ── Jump to Line / Column Navigation ───────────────────────────────────────
  useEffect(() => {
    if (editorRef.current && jumpToLine !== null) {
      const targetLine = typeof jumpToLine === 'number' ? jumpToLine : jumpToLine.line;
      const targetCol =
        typeof jumpToLine === 'object' && jumpToLine.column ? jumpToLine.column : 1;

      editorRef.current.revealLineInCenter(targetLine);
      editorRef.current.setPosition({ lineNumber: targetLine, column: targetCol });
      editorRef.current.focus();
      setJumpToLine(null);
    }
  }, [jumpToLine, setJumpToLine]);

  // ── AI Findings Markers (owner: 'jaide-ai') ────────────────────────────────
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor || !activePath) return;

    const model = editor.getModel();
    if (!model) return;

    const fileFindings = findingsByPath[activePath] || [];

    // NOTE: Keep AI findings isolated under owner 'jaide-ai' to prevent clearing live problem markers
    const aiMarkers = fileFindings
      .filter((f) => f.accepted !== false)
      .map((f) => {
        let severity = monaco.MarkerSeverity.Info;
        if (f.severity === 'high') severity = monaco.MarkerSeverity.Error;
        else if (f.severity === 'medium') severity = monaco.MarkerSeverity.Warning;

        const maxLine = model.getLineCount();
        const targetLine = Math.min(Math.max(1, f.line), maxLine);
        const lineLength = model.getLineLength(targetLine);

        return {
          startLineNumber: targetLine,
          startColumn: 1,
          endLineNumber: targetLine,
          endColumn: lineLength + 1,
          message: `[${f.category.toUpperCase()}] ${f.message}`,
          severity
        };
      });

    monaco.editor.setModelMarkers(model, 'jaide-ai', aiMarkers);
  }, [activePath, findingsByPath]);

  // ── Live Problems Markers (owner: 'jaide-live') ────────────────────────────
  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;

    // NOTE: Update markers for every loaded model in Monaco so all open tabs show accurate squigglies
    const models = monaco.editor.getModels();
    for (const model of models) {
      const modelPath = model.uri.path.replace(/^\/+/, '');
      const matchingProblems = problems.filter((p) => {
        return (
          modelPath === p.path ||
          modelPath.endsWith('/' + p.path) ||
          p.path.endsWith(modelPath)
        );
      });

      const maxLine = model.getLineCount();
      const liveMarkers = matchingProblems.map((p) => {
        const startLine = Math.min(Math.max(1, p.line), maxLine);
        const endLine = Math.min(Math.max(1, p.endLine || p.line), maxLine);
        const lineLen = model.getLineLength(startLine);
        const startCol = Math.min(Math.max(1, p.column || 1), lineLen + 1);
        const endLineLen = model.getLineLength(endLine);
        const endCol = p.endColumn ? Math.min(p.endColumn, endLineLen + 1) : endLineLen + 1;

        return {
          startLineNumber: startLine,
          startColumn: startCol,
          endLineNumber: endLine,
          endColumn: endCol,
          message: p.rule ? `[${p.rule}] ${p.message}` : p.message,
          severity:
            p.severity === 'error'
              ? monaco.MarkerSeverity.Error
              : monaco.MarkerSeverity.Warning
        };
      });

      monaco.editor.setModelMarkers(model, 'jaide-live', liveMarkers);
    }
  }, [problems, activePath]);

  /**
   * Captures editor mount and attaches keyboard shortcuts.
   * @param {import('monaco-editor').editor.IStandaloneCodeEditor} editor
   * @param {typeof import('monaco-editor')} monaco
   */
  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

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
