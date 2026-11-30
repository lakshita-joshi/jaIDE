/**
 * @file   client/src/components/Tabs.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Manages open editor tabs with dirty indicators, error status highlighting, switching, and safe closing.
 */

import React from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Tab Bar Component ────────────────────────────────────────────────────────

/**
 * Top tab navigation bar displaying open file buffers.
 * @returns {JSX.Element|null}
 */
export default function Tabs() {
  const { openTabs, activePath, setActivePath, closeTab, countsByPath } = useAppStore();

  if (!openTabs || openTabs.length === 0) {
    return null;
  }

  const counts = countsByPath();

  return (
    <div className="tabs-bar">
      {openTabs.map((tab) => {
        const isActive = tab.path === activePath;
        const fileName = tab.path.split('/').pop();
        const hasErrors = (counts[tab.path]?.errors || 0) > 0;

        return (
          <div
            key={tab.path}
            className={`tab-item ${isActive ? 'active' : ''} ${hasErrors ? 'has-error' : ''}`}
            onClick={() => setActivePath(tab.path)}
          >
            <span
              className={`tab-title ${hasErrors ? 'tab-title-error' : ''}`}
              title={tab.path}
            >
              {fileName}
            </span>

            {tab.isDirty ? (
              <span className="tab-dirty" title="Unsaved changes" />
            ) : null}

            <button
              className="tab-close"
              title="Close tab"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.path);
              }}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
