/**
 * @file   client/src/components/FindingsPanel.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Right sidebar panel displaying AI problem analysis findings and review controls.
 */

import React from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Finding Card Component ───────────────────────────────────────────────────

/**
 * Individual finding card with line jumping and Accept/Dismiss actions.
 * @param {object} props
 * @param {object} props.finding
 * @param {string} props.activePath
 */
function FindingCard({ finding, activePath }) {
  const { setJumpToLine, reviewFindingAction } = useAppStore();

  const handleCardClick = () => {
    setJumpToLine(finding.line);
  };

  const handleAccept = (e) => {
    e.stopPropagation();
    reviewFindingAction(activePath, finding.id, true);
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    reviewFindingAction(activePath, finding.id, false);
  };

  return (
    <div
      className={`finding-card ${finding.accepted === true ? 'accepted' : ''} ${
        finding.accepted === false ? 'dismissed' : ''
      }`}
      onClick={handleCardClick}
    >
      <div className="finding-card-header">
        <span className="finding-line">Line {finding.line}</span>
        <span className={`finding-category-badge ${finding.category}`}>
          {finding.category.toUpperCase()}
        </span>
      </div>

      <p className="finding-message">{finding.message}</p>

      {finding.fix && (
        <div className="finding-fix">
          <strong>Suggested Fix:</strong>
          <code>{finding.fix}</code>
        </div>
      )}

      <div className="finding-actions">
        {finding.accepted === true ? (
          <span className="finding-status-badge accepted">✓ Accepted</span>
        ) : finding.accepted === false ? (
          <span className="finding-status-badge dismissed">✕ Dismissed</span>
        ) : (
          <>
            <button className="btn-action accept" onClick={handleAccept}>
              Accept
            </button>
            <button className="btn-action dismiss" onClick={handleDismiss}>
              Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Findings Panel Component ─────────────────────────────────────────────────

/**
 * Main panel displaying problem categories, counts, and analysis triggers.
 * @returns {JSX.Element}
 */
export default function FindingsPanel() {
  const {
    activePath,
    openTabs,
    findingsByPath,
    isAnalysing,
    analyseError,
    runAnalysis,
    setNewFileDialogOpen,
    health
  } = useAppStore();

  const currentTab = openTabs.find((t) => t.path === activePath);
  const findings = (activePath && findingsByPath[activePath]) || [];
  const isOllamaOnline = Boolean(health.ollama);

  const handleAnalyseClick = () => {
    if (!activePath || !currentTab || isAnalysing || !isOllamaOnline) return;
    runAnalysis(activePath, currentTab.content);
  };

  const highFindings = findings.filter((f) => f.severity === 'high');
  const mediumFindings = findings.filter((f) => f.severity === 'medium');
  const lowFindings = findings.filter((f) => f.severity === 'low');

  const ollamaTooltip = !isOllamaOnline
    ? 'Ollama is offline or model is not pulled. Start Ollama or set USE_AI_MOCKS=true in .env'
    : undefined;

  return (
    <aside className="findings-panel">
      <div className="panel-header">
        <span>AI Assistant</span>
        {findings.length > 0 && (
          <span className="findings-total-badge">{findings.length} problems</span>
        )}
      </div>

      <div className="panel-button-stack">
        <button
          className="btn-analyse"
          disabled={!activePath || isAnalysing || !isOllamaOnline}
          title={ollamaTooltip || (!activePath ? 'Open a file first' : 'Analyze file defects')}
          onClick={handleAnalyseClick}
        >
          {isAnalysing ? 'Analysing file...' : '⚡ Analyse this file'}
        </button>

        <button
          className="btn-new-file"
          disabled={!isOllamaOnline}
          title={ollamaTooltip || 'Generate new file in project style'}
          onClick={() => setNewFileDialogOpen(true)}
        >
          ✨ New file in my style
        </button>
      </div>

      {/* ── State: Offline Warning ── */}
      {!isOllamaOnline && (
        <div className="panel-offline-warning">
          ⚠️ Local AI engine is offline. Start Ollama with model <code>{health.model || 'qwen2.5-coder:3b'}</code> to enable AI actions.
        </div>
      )}

      {/* ── State: Loading ── */}
      {isAnalysing && (
        <div className="panel-loading">
          <div className="spinner" />
          <p>Analysing file with local AI...</p>
          <small>This can take up to a minute on CPU inference.</small>
        </div>
      )}

      {/* ── State: Error ── */}
      {analyseError && !isAnalysing && (
        <div className="panel-error">
          <p><strong>Analysis Failed</strong></p>
          <p className="error-detail">{analyseError}</p>
        </div>
      )}

      {/* ── State: Empty / Findings List ── */}
      {!isAnalysing && !analyseError && (
        <>
          {!activePath ? (
            <div className="panel-empty">
              Open a file from the explorer to run code analysis or generate a new file.
            </div>
          ) : findings.length === 0 ? (
            <div className="panel-empty">
              Click &quot;Analyse this file&quot; to inspect code with local AI.
            </div>
          ) : (
            <div className="findings-list">
              {/* High Severity Group */}
              {highFindings.length > 0 && (
                <div className="severity-group">
                  <div className="severity-header high">
                    <span>High Priority</span>
                    <span className="count-badge">{highFindings.length}</span>
                  </div>
                  {highFindings.map((f) => (
                    <FindingCard key={f.id} finding={f} activePath={activePath} />
                  ))}
                </div>
              )}

              {/* Medium Severity Group */}
              {mediumFindings.length > 0 && (
                <div className="severity-group">
                  <div className="severity-header medium">
                    <span>Medium Priority</span>
                    <span className="count-badge">{mediumFindings.length}</span>
                  </div>
                  {mediumFindings.map((f) => (
                    <FindingCard key={f.id} finding={f} activePath={activePath} />
                  ))}
                </div>
              )}

              {/* Low Severity Group */}
              {lowFindings.length > 0 && (
                <div className="severity-group">
                  <div className="severity-header low">
                    <span>Low Priority / Style</span>
                    <span className="count-badge">{lowFindings.length}</span>
                  </div>
                  {lowFindings.map((f) => (
                    <FindingCard key={f.id} finding={f} activePath={activePath} />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
