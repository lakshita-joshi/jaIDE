# JAIDE 3-Minute Live Demo Script & Viva Presentation Guide

This guide walks through the exact 3-minute live demonstration of JAIDE for college minor project evaluators and viva examiners.

---

## ⏱️ Pre-Flight Checklist (Do this 2 minutes before presenting)
1. Ensure MySQL is running: `mysqladmin -u root -p ping` -> `mysqld is alive`
2. Ensure Ollama is running: Open `http://127.0.0.1:11434` -> `Ollama is running`
3. Launch JAIDE:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser. Verify the status bar at bottom:
   `⛔ 0 ⚠ 1` | `Live check: on` | `Backend: OK` | `MySQL: Connected` | `Ollama: Ready` | `Model: qwen2.5-coder:3b`

---

## 🎬 3-Minute Demo Walkthrough

### Step 1: The Core Editor & Architecture (0:00 - 0:45)
* **What you do:**
  1. Show the IDE window: Explain the layout (Explorer on left, Monaco code editor in center, bottom Problems panel, AI assistant panel on right).
  2. Click `routes/books.js` in the explorer: It opens immediately in a tab with syntax highlighting.
  3. Make a quick edit (e.g. add a comment) and point out the dirty unsaved dot on the tab.
  4. Press `Ctrl+S`: The dot disappears and the file saves to disk.
  5. Press `Ctrl+W`: The tab closes safely.
* **What you say:**
  > *"JAIDE is a browser-based, AI-augmented code editor designed for team consistency and automated defect prevention. It uses Monaco Editor running 100% locally from bundled web workers, meaning the editor requires zero internet connection. All project operations are sandboxed inside the project root."*

---

### Step 2: Live Problems Checker (Real-Time As-You-Type Diagnostics) (0:45 - 1:30)
* **What you do:**
  1. Point out the bottom Problems panel and status bar: `⛔ 0  ⚠ 1` (with the baseline `models/bookModel.js` warning) and green `Live check: on`.
  2. Open `routes/books.js` in the editor.
  3. Type `const x = ;` WITHOUT saving.
  4. Point out the instant UI reaction:
     - Red squiggly underline appears in Monaco editor at that line.
     - Red badge `1` appears next to `routes/books.js` in the file tree, with a red dot on the `routes/` folder.
     - The tab title `books.js` turns red.
     - A new error row appears in the bottom Problems panel: `Unexpected token ;`.
  5. Delete `const x = ;` or press `Ctrl+Z`: Everything immediately clears back to clean state.
  6. In `services/bookService.js`, rename `export async function getCatalog` to `export async function getCatalogRenamed` and do not save yet.
  7. Look at the bottom Problems panel: `routes/books.js` (which wasn't even touched) immediately flags `"'getCatalog' is not exported by services/bookService.js"`.
  8. Click that problem row: Monaco opens `routes/books.js` and jumps directly to line 9!
  9. Undo the rename in `bookService.js`: the error disappears.
  10. Press **`Ctrl+Shift+M`**: The Problems panel collapses cleanly to maximize editor space; press it again to expand.
* **What you say:**
  > *"Notice that JAIDE does not just check code on save—it continuously validates syntax, AST structure, and cross-file imports in real time while typing. When I introduced a syntax error, Monaco showed red markers, the tab turned red, and the tree badged the error. When I renamed an export in another file, JAIDE's import resolver caught the broken reference across files before anything was saved. It streams updates via Server-Sent Events, runs in under 10 ms via SHA-1 caching, and requires zero AI compute."*

---

### Step 3: "Analyse This File" (Local AI Static Analysis) (1:30 - 2:15)
* **What you do:**
  1. Open `services/memberService.js` in the editor.
  2. Point out that if there were syntax errors, a helpful notice would appear: *"Fix syntax errors first for better AI results."*
  3. Click **`⚡ Analyse this file`** in the right panel.
  4. Wait a few seconds while Ollama processes the file with `qwen2.5-coder:3b`.
  5. Show the detected finding: **Line 21: High Priority Bug (Null / undefined access)**.
  6. Click the finding card: Monaco immediately scrolls and jumps to line 21, highlighting the squiggly red underline.
  7. Point out the suggested fix on the card.
  8. Click **`Accept`**: The finding badge turns green (`✓ Accepted`) and is recorded in the MySQL audit trail.
* **What you say:**
  > *"When the developer clicks Analyse, JAIDE extracts the code, adds line numbers, bundles the team's style profile, and sends it to our local Ollama model. The backend enforces our evidence rule—dropping hallucinations and ensuring every problem maps to an existing line. When accepted, the feedback is persisted transactionally in MySQL."*

---

### Step 4: "New File in My Style" (Style-Matched Generation) (2:15 - 3:00)
* **What you do:**
  1. Click **`✨ New file in my style`** in the right panel.
  2. The target path pre-fills with `services/newService.js`. Change it to `services/authService.js`.
  3. In the instruction box, type:
     ```text
     Create services/authService.js with login and register functions checking memberModel
     ```
  4. Click **`Generate File`**.
  5. Highlight the read-only Monaco preview:
     - Point out the **`● Syntax OK`** badge (verified by `node --check`).
     - Point out the **`Based on: services/bookService.js, services/memberService.js`** tag.
     - Show that the code automatically copied the project's camelCase naming, single quotes, async/await, and error handling structure.
  6. Click **`Accept & Save`**: The dialog closes, the file appears in the Explorer tree, and opens directly in an editor tab!
* **What you say:**
  > *"JAIDE solves the copy-paste inconsistency problem. It inspects existing files in the target directory, extracts stylistic patterns, prompts the local model, and automatically verifies AST syntax using a Node compiler check before showing it to the user. Nothing touches the disk until the developer clicks Accept."*

---

## 🆘 Live Presentation Fallback (If Ollama Stalls)

If your laptop GPU/CPU throttles during the viva, or Ollama runs out of memory:
1. Open `server/.env`
2. Change:
   ```env
   USE_AI_MOCKS=true
   ```
3. Save the file. The server automatically reloads.
4. Now, both "Analyse this file" and "New file in my style" will return instantaneous realistic mock responses without calling Ollama. The Live Problems checker continues working 100% natively.

---

## 🎓 Expected Viva Questions & Answers

1. **Q: How does the Live Problems checker work without Ollama?**
   * **A:** *The live checker is completely rule-based and deterministic. It uses Espree to parse ASTs, ESLint's Node API for linting rules, and an in-memory graph to trace ESM/CommonJS imports. Because it doesn't use an LLM, it is instant (< 10 ms), never hallucinates, and works even when Ollama is stopped.*

2. **Q: Why run Ollama locally instead of OpenAI or Claude API?**
   * **A:** *Privacy and zero cost. Enterprise codebases cannot legally leak proprietary source code to third-party cloud APIs. Local LLMs ensure 100% on-premises data isolation.*

3. **Q: How do you prevent path traversal attacks?**
   * **A:** *In `fileService.js`, the `safePath()` method resolves the absolute path against `PROJECT_ROOT` and verifies `absolute.startsWith(PROJECT_ROOT)`. Attempting `../server/.env` is rejected with an HTTP 400 `BAD_REQUEST`.*

4. **Q: What is the upgrade path for your major project?**
   * **A:** *For the major project, JAIDE transitions into an Electron desktop IDE. The HTTP file service will become Electron IPC bridges, the checker will run directly inside the Electron main process (with Ruff added for Python), the heuristic example finder will upgrade to a ChromaDB vector store with embeddings, and the base model will be replaced with a fine-tuned LoRA model.*
