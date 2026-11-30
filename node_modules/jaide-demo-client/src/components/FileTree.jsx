/**
 * @file   client/src/components/FileTree.jsx
 * @layer  component
 * @owner  Frontend (Lakshita)
 * @desc   Renders recursive project directory tree with folder toggles and file selection.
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
  const { openFile, activePath } = useAppStore();

  const isDirectory = node.type === 'dir';
  const isActive = activePath === node.path;

  const handleClick = () => {
    if (isDirectory) {
      setIsOpen(!isOpen);
    } else {
      openFile(node.path);
    }
  };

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
