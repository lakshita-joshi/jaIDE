/**
 * @file   client/src/components/ProblemsPanel.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Bottom diagnostics panel displaying live project problems grouped by file, with jump navigation and collapsible header.
 */

import React, { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore.js';

/**
 * Bottom Problems diagnostics panel component.
 * @returns {JSX.Element|null}
 */
export default function ProblemsPanel() {
  const {
    problems,
    problemsMeta,
    liveStatus,
    isProblemsOpen,
    toggleProblems,
    totalCounts,
    openFile,
    setJumpToLine
  } = useAppStore();

  const { errors, warnings } = totalCounts();

  // Group problems by file path
  const groupedProblems = useMemo(() => {
    const groups = new Map();
    for (const prob of problems) {
      if (!groups.has(prob.path)) {
        groups.set(prob.path, []);
      }
      groups.get(prob.path).push(prob);
    }
    return Array.from(groups.entries());
  }, [problems]);

  if (!isProblemsOpen) {
    return null;
  }

  const handleRowClick = async (problem) => {
    await openFile(problem.path);
    setJumpToLine({ line: problem.line, column: problem.column || 1 });
  };

  return (
    <div className="problems-panel">
      {/* ── Panel Header ── */}
      <div className="problems-header">
        <div className="problems-header-left">
          <span className="problems-title">Problems</span>
          <span className="problems-badge error" title={`${errors} Errors`}>
            ⛔ {errors}
          </span>
          <span className="problems-badge warning" title={`${warnings} Warnings`}>
            ⚠ {warnings}
          </span>
        </div>

        <div className="problems-header-right">
          {problemsMeta.checkedAt && (
            <span className="problems-meta">
              Checked {problemsMeta.fileCount} {problemsMeta.fileCount === 1 ? 'file' : 'files'} · {problemsMeta.durationMs} ms
            </span>
          )}

          <button
            className="problems-toggle-btn"
            onClick={toggleProblems}
            title="Collapse Problems panel (Ctrl+Shift+M)"
          >
            ✕
          </button>
        </div>
      </div>

      {/* ── Panel Body ── */}
      <div className="problems-body">
        {liveStatus === 'reconnecting' && (
          <div className="problems-status-banner reconnecting">
            ⚡ Live check disconnected. Retrying connection...
          </div>
        )}

        {!problemsMeta.checkedAt ? (
          <div className="problems-empty">Checking project...</div>
        ) : problems.length === 0 ? (
          <div className="problems-empty">✓ No problems in the project</div>
        ) : (
          groupedProblems.map(([filePath, fileProblems]) => {
            const pathParts = filePath.split('/');
            const fileName = pathParts.pop();
            const dirPath = pathParts.join('/');

            return (
              <div key={filePath} className="problem-file-group">
                <div
                  className="problem-file-header"
                  onClick={() => openFile(filePath)}
                  title={`Open ${filePath}`}
                >
                  <span className="problem-file-icon">📄</span>
                  <span className="problem-file-name">{fileName}</span>
                  {dirPath && <span className="problem-file-dir">{dirPath}</span>}
                  <span className="problem-file-count">{fileProblems.length}</span>
                </div>

                <div className="problem-items-list">
                  {fileProblems.map((prob, idx) => {
                    const isError = prob.severity === 'error';
                    return (
                      <div
                        key={`${filePath}-${prob.line}-${prob.column}-${idx}`}
                        className={`problem-item-row ${isError ? 'error' : 'warning'}`}
                        onClick={() => handleRowClick(prob)}
                      >
                        <span className="problem-severity-icon" title={prob.severity}>
                          {isError ? '⛔' : '⚠'}
                        </span>

                        <span className="problem-message">{prob.message}</span>

                        <span className="problem-source-tag">
                          {prob.rule ? prob.rule : prob.source}
                        </span>

                        <span className="problem-location">
                          {prob.line}:{prob.column || 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
