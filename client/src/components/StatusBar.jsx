/**
 * @file   client/src/components/StatusBar.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Bottom status bar polling backend diagnostics and displaying model state.
 */

import React, { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Status Bar Component ─────────────────────────────────────────────────────

/**
 * Bottom diagnostics bar displaying subsystem connectivity.
 * @returns {JSX.Element}
 */
export default function StatusBar() {
  const { health, fetchHealth } = useAppStore();

  useEffect(() => {
    fetchHealth();
    // NOTE: Regularly poll diagnostics every 10s to reflect service state changes
    const interval = setInterval(() => {
      fetchHealth();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchHealth]);

  const isServerOk = health.status === 'ok';

  return (
    <footer className="layout-statusbar">
      <div className="statusbar-group">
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
