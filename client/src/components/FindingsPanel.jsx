/**
 * @file   client/src/components/FindingsPanel.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Right sidebar panel displaying AI problem analysis findings and controls.
 */

import React from 'react';

// ── Findings Panel Placeholder ───────────────────────────────────────────────

/**
 * Placeholder findings panel for code problems and AI actions.
 * @returns {JSX.Element}
 */
export default function FindingsPanel() {
  return (
    <aside className="findings-panel">
      <div className="panel-header">AI Analysis</div>
      <div className="panel-placeholder">
        <p><strong>AI panel - Phase 4</strong></p>
        <p style={{ marginTop: '8px', fontSize: '12px' }}>
          File analysis for bugs, security vulnerabilities, and style violations will appear here.
        </p>
      </div>
    </aside>
  );
}
