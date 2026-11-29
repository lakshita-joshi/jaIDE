/**
 * @file   client/src/App.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Root application component mounting top-level layout and initializing tree and diagnostics.
 */

import React, { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import { useAppStore } from './store/useAppStore.js';

// ── Root App Component ───────────────────────────────────────────────────────

/**
 * Top-level application component bootstrapping project data.
 * @returns {JSX.Element}
 */
export default function App() {
  const { fetchTree } = useAppStore();

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  return <Layout />;
}
