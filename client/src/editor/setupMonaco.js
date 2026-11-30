/**
 * @file   client/src/editor/setupMonaco.js
 * @layer  config
 * @owner  Frontend (Lakshita)
 * @desc   Offline configuration for Monaco Editor loading workers locally via Vite and turning off built-in diagnostics.
 */

import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

// ── Offline Worker Configuration ─────────────────────────────────────────────

// NOTE: Self-hosted web workers prevent Monaco from fetching CDN assets, enabling offline use
self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') {
      return new jsonWorker();
    }
    if (label === 'css' || label === 'scss' || label === 'less') {
      return new cssWorker();
    }
    if (label === 'html' || label === 'handlebars' || label === 'razor') {
      return new htmlWorker();
    }
    if (label === 'typescript' || label === 'javascript') {
      return new tsWorker();
    }
    return new editorWorker();
  }
};

// NOTE: Turn off Monaco's built-in JS/TS diagnostics so our live project checker (Espree + ESLint + cross-file imports)
// is the single, authoritative source of squiggly markers and red underlines across the workspace.
monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
  noSemanticValidation: true,
  noSyntaxValidation: true
});

monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
  noSemanticValidation: true,
  noSyntaxValidation: true
});

// NOTE: Configures the React wrapper to use bundled monaco-editor instance instead of CDN
loader.config({ monaco });
