/**
 * @file   client/src/components/StatusBar.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Bottom status bar displaying live problem totals, SSE connection health, and subsystem status.
 */

import React, { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Status Bar Component ─────────────────────────────────────────────────────

/**
 * Bottom diagnostics bar displaying live problem counts and subsystem connectivity.
 * @returns {JSX.Element}
 */
export default function StatusBar() {
  const {
    health,
    fetchHealth,
    totalCounts,
    toggleProblems,
    liveStatus
  } = useAppStore();

  const { errors, warnings } = totalCounts();

  useEffect(() => {
    fetchHealth();
    // NOTE: Regularly poll diagnostics every 10s to reflect service state changes
    const interval = setInterval(() => {
      fetchHealth();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchHealth]);

  const isServerOk = health.status === 'ok';
  const isLiveCheckConnected = liveStatus === 'connected';

  return (
    <footer className="layout-statusbar">
      <div className="statusbar-group">
        {/* ── Problems Summary Toggle ── */}
        <button
          className="statusbar-problems-btn"
          onClick={toggleProblems}
          title="Toggle Problems panel (Ctrl+Shift+M)"
        >
          <span className="statusbar-stat">⛔ {errors}</span>
          <span className="statusbar-stat">⚠ {warnings}</span>
        </button>

        {/* ── Live Check SSE Status ── */}
        <div className="statusbar-item">
          <span
            className={`status-dot ${isLiveCheckConnected ? 'ok' : 'degraded'}`}
          />
          <span>
            Live check: {isLiveCheckConnected ? 'on' : 'reconnecting'}
          </span>
        </div>

        {/* ── Subsystem Indicators ── */}
        <div className="statusbar-item">
          <span className={`status-dot ${isServerOk ? 'ok' : 'degraded'}`} />
          <span>Backend: {health.status.toUpperCase()}</span>
        </div>

        <div className="statusbar-item">
          <span className={`status-dot ${health.mysql ? 'ok' : 'error'}`} />
          <span>MySQL: {health.mysql ? 'Connected' : 'Disconnected'}</span>
        </div>

        <div className="statusbar-item">
          <span className={`status-dot ${health.ollama ? 'ok' : 'error'}`} />
          <span>Ollama: {health.ollama ? 'Ready' : 'Unavailable'}</span>
        </div>

        {health.model && (
          <div className="statusbar-item">
            <span>Model: {health.model}</span>
          </div>
        )}
      </div>
    </footer>
  );
}
