/**
 * @file   client/src/components/NewFileDialog.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Modal dialog allowing users to synthesize style-matched source files with live preview.
 */

import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { useAppStore } from '../store/useAppStore.js';

// ── Modal Component ──────────────────────────────────────────────────────────

/**
 * Generation dialog rendering instruction inputs, live preview, and acceptance actions.
 * @returns {JSX.Element|null}
 */
export default function NewFileDialog() {
  const {
    activePath,
    isNewFileDialogOpen,
    setNewFileDialogOpen,
    isGenerating,
    generationResult,
    generationError,
    generateNewFile,
    acceptGeneratedFile
  } = useAppStore();

  const [instruction, setInstruction] = useState('');
  const [targetPath, setTargetPath] = useState('services/newService.js');
  const [saveError, setSaveError] = useState(null);

  // Pre-fill target path based on active open file directory
  useEffect(() => {
    if (activePath) {
      const parts = activePath.split('/');
      parts.pop();
      const folder = parts.join('/');
      setTargetPath(folder ? `${folder}/newService.js` : 'services/newService.js');
    }
  }, [activePath, isNewFileDialogOpen]);

  if (!isNewFileDialogOpen) {
    return null;
  }

  const handleGenerate = () => {
    if (!instruction.trim() || !targetPath.trim() || isGenerating) return;
    setSaveError(null);
    generateNewFile(instruction.trim(), targetPath.trim());
  };

  const handleAccept = async () => {
    if (!generationResult) return;
    setSaveError(null);
    try {
      await acceptGeneratedFile(
        targetPath.trim(),
        generationResult.content,
        generationResult.generationId
      );
    } catch (err) {
      setSaveError(err.message || 'Failed to save file.');
    }
  };

  const handleCancel = () => {
    setNewFileDialogOpen(false);
  };

  return (
    <div className="modal-backdrop" onClick={handleCancel}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>✨ New File in My Style</h3>
          <button className="modal-close-btn" onClick={handleCancel}>
            ×
          </button>
        </div>

        <div className="modal-body">
          {/* ── Input Controls ── */}
          <div className="modal-field">
            <label>Target File Path:</label>
            <input
              type="text"
              className="modal-input"
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="e.g. services/memberService.js"
              disabled={isGenerating}
            />
          </div>

          <div className="modal-field">
            <label>Instruction / Specification:</label>
            <textarea
              className="modal-textarea"
              rows={3}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="e.g. Create services/memberService.js with getAllMembers and getMemberById"
              disabled={isGenerating}
            />
          </div>

          {/* ── Action Trigger ── */}
          {!generationResult && (
            <div className="modal-actions-primary">
              <button
                className="btn-modal-generate"
                disabled={!instruction.trim() || !targetPath.trim() || isGenerating}
                onClick={handleGenerate}
              >
                {isGenerating ? 'Writing code with AI...' : 'Generate File'}
              </button>
            </div>
          )}

          {/* ── Loading Spinner ── */}
          {isGenerating && (
            <div className="modal-loading">
              <div className="spinner" />
              <p>Analyzing style profile and generating code...</p>
            </div>
          )}

          {/* ── Generation Error ── */}
          {generationError && (
            <div className="modal-error">
              <strong>Error:</strong> {generationError}
            </div>
          )}

          {/* ── Save Error (e.g. 409 conflict) ── */}
          {saveError && (
            <div className="modal-error">
              <strong>Cannot Save:</strong> {saveError}
            </div>
          )}

          {/* ── Code Preview & Metadata ── */}
          {generationResult && (
            <div className="generation-preview-container">
              <div className="preview-meta-bar">
                <div className="meta-left">
                  <span
                    className={`syntax-badge ${
                      generationResult.syntaxOk ? 'ok' : 'warning'
                    }`}
                  >
                    {generationResult.syntaxOk ? '● Syntax OK' : '▲ Syntax warning'}
                  </span>
                  {generationResult.examples && generationResult.examples.length > 0 && (
                    <span className="examples-tag">
                      Based on: {generationResult.examples.join(', ')}
                    </span>
                  )}
                </div>
              </div>

              <div className="preview-editor-box">
                <Editor
                  height="260px"
                  theme="vs-dark"
                  language="javascript"
                  value={generationResult.content}
                  options={{
                    readOnly: true,
                    fontSize: 13,
                    fontFamily: 'var(--font-mono)',
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    tabSize: 2
                  }}
                />
              </div>

              <div className="modal-footer-actions">
                <button
                  className="btn-modal-secondary"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                >
                  Regenerate
                </button>
                <button
                  className="btn-modal-primary"
                  onClick={handleAccept}
                  disabled={isGenerating}
                >
                  Accept & Save
                </button>
                <button className="btn-modal-cancel" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
