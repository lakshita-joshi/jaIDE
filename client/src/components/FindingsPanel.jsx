/**
 * @file   client/src/components/FindingsPanel.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Right sidebar panel displaying AI problem analysis findings, review controls, and syntax warnings.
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
    setJumpToLine({ line: finding.line, column: 1 });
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
    health,
    problemsByPath
  } = useAppStore();

  const currentTab = openTabs.find((t) => t.path === activePath);
  const findings = (activePath && findingsByPath[activePath]) || [];
  const isOllamaOnline = Boolean(health.ollama);

  // Check live syntax errors in currently open active file
  const activeProblems = activePath ? problemsByPath(activePath) : [];
  const syntaxErrors = activeProblems.filter((p) => p.source === 'syntax');
  const syntaxErrorCount = syntaxErrors.length;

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
        {/* ── Syntax Error Warning Notice ── */}
        {syntaxErrorCount > 0 && (
          <div className="panel-syntax-notice">
            ⚠️ This file has {syntaxErrorCount} syntax {syntaxErrorCount === 1 ? 'error' : 'errors'}. Fix {syntaxErrorCount === 1 ? 'it' : 'them'} first for better AI results.
          </div>
        )}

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
          <p>Analysing code against project style rules...</p>
          <span className="loading-hint">Local LLM inference can take up to a minute on CPU.</span>
        </div>
      )}

      {/* ── State: Error ── */}
      {analyseError && !isAnalysing && (
        <div className="panel-error">
          <p>Analysis failed:</p>
          <code>{analyseError}</code>
        </div>
      )}

      {/* ── State: Empty ── */}
      {!isAnalysing && !analyseError && findings.length === 0 && (
        <div className="panel-empty">
          <p>No AI analysis run for this file yet.</p>
          <p className="empty-hint">Click &ldquo;Analyse this file&rdquo; above to inspect code.</p>
        </div>
      )}

      {/* ── State: Findings List ── */}
      {!isAnalysing && !analyseError && findings.length > 0 && (
        <div className="findings-scroll-container">
          {/* High Severity */}
          {highFindings.length > 0 && (
            <div className="severity-group">
              <div className="severity-group-header high">
                <span>High Severity</span>
                <span className="severity-count">{highFindings.length}</span>
              </div>
              {highFindings.map((finding) => (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  activePath={activePath}
                />
              ))}
            </div>
          )}

          {/* Medium Severity */}
          {mediumFindings.length > 0 && (
            <div className="severity-group">
              <div className="severity-group-header medium">
                <span>Medium Severity</span>
                <span className="severity-count">{mediumFindings.length}</span>
              </div>
              {mediumFindings.map((finding) => (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  activePath={activePath}
                />
              ))}
            </div>
          )}

          {/* Low Severity */}
          {lowFindings.length > 0 && (
            <div className="severity-group">
              <div className="severity-group-header low">
                <span>Low Severity</span>
                <span className="severity-count">{lowFindings.length}</span>
              </div>
              {lowFindings.map((finding) => (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  activePath={activePath}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
