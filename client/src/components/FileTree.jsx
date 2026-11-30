/**
 * @file   client/src/components/FileTree.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Renders recursive project directory tree with folder toggles, file selection, and diagnostic problem badges.
 */

import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

// ── Recursive Tree Node ──────────────────────────────────────────────────────

/**
 * Individual file or directory node in the tree.
 * @param {object} props
 * @param {{ name: string, path: string, type: 'file'|'dir', children?: Array }} props.node
 * @param {number} props.depth - Current nesting indentation depth.
 */
function TreeNode({ node, depth = 0 }) {
  const [isOpen, setIsOpen] = useState(true);
  const { openFile, activePath, countsByPath, problems } = useAppStore();

  const isDirectory = node.type === 'dir';
  const isActive = activePath === node.path;
  const counts = countsByPath();

  const handleClick = () => {
    if (isDirectory) {
      setIsOpen(!isOpen);
    } else {
      openFile(node.path);
    }
  };

  // Badge calculations
  let fileErrorCount = 0;
  let fileWarningCount = 0;
  let dirHasError = false;
  let dirHasWarning = false;

  if (!isDirectory) {
    const fileCount = counts[node.path];
    if (fileCount) {
      fileErrorCount = fileCount.errors;
      fileWarningCount = fileCount.warnings;
    }
  } else {
    const prefix = node.path ? `${node.path}/` : '';
    dirHasError = problems.some(
      (p) => p.path.startsWith(prefix) && p.severity === 'error'
    );
    dirHasWarning =
      !dirHasError &&
      problems.some((p) => p.path.startsWith(prefix) && p.severity === 'warning');
  }

  return (
    <div>
      <div
        className={`tree-node ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
        onClick={handleClick}
      >
        <span className="tree-node-icon">
          {isDirectory ? (isOpen ? '📂' : '📁') : '📄'}
        </span>

        <span className="tree-node-name">{node.name}</span>

        {/* Directory Error/Warning Dot */}
        {isDirectory && dirHasError && (
          <span className="tree-dot error" title="Directory contains errors" />
        )}
        {isDirectory && dirHasWarning && (
          <span className="tree-dot warning" title="Directory contains warnings" />
        )}

        {/* File Error/Warning Badge */}
        {!isDirectory && fileErrorCount > 0 && (
          <span className="tree-badge error" title={`${fileErrorCount} errors`}>
            {fileErrorCount}
          </span>
        )}
        {!isDirectory && fileErrorCount === 0 && fileWarningCount > 0 && (
          <span className="tree-badge warning" title={`${fileWarningCount} warnings`}>
            {fileWarningCount}
          </span>
        )}
      </div>

      {isDirectory && isOpen && node.children && (
        <div className="tree-children">
          {node.children.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── File Tree Root Component ─────────────────────────────────────────────────

/**
 * Explorer sidebar component managing tree loading states and root nodes.
 * @returns {JSX.Element}
 */
export default function FileTree() {
  const { tree, isLoadingTree, errorMessage } = useAppStore();

  if (isLoadingTree) {
    return <div className="tree-loading">Scanning project files...</div>;
  }

  if (errorMessage) {
    return <div className="tree-error">Failed to load files: {errorMessage}</div>;
  }

  if (!tree || tree.length === 0) {
    return <div className="tree-empty">No files found in project.</div>;
  }

  return (
    <div className="file-tree">
      {tree.map((node) => (
        <TreeNode key={node.path} node={node} depth={0} />
      ))}
    </div>
  );
}
