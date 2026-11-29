/**
 * @file   client/src/components/Tabs.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Manages open editor tabs with dirty indicators, switching, and safe closing.
 */

import React from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Tab Bar Component ────────────────────────────────────────────────────────

/**
 * Top tab navigation bar displaying open file buffers.
 * @returns {JSX.Element|null}
 */
export default function Tabs() {
  const { openTabs, activePath, setActivePath, closeTab } = useAppStore();

  if (!openTabs || openTabs.length === 0) {
    return null;
  }

  return (
    <div className="tabs-bar">
      {openTabs.map((tab) => {
        const isActive = tab.path === activePath;
        const fileName = tab.path.split('/').pop();

        return (
          <div
            key={tab.path}
            className={`tab-item ${isActive ? 'active' : ''}`}
            onClick={() => setActivePath(tab.path)}
          >
            <span className="tab-title" title={tab.path}>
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
