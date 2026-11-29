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
   `Backend: OK` | `MySQL: Connected` | `Ollama: Ready` | `Model: qwen2.5-coder:3b`

---

## 🎬 3-Minute Demo Walkthrough

### Minute 1: The Core Editor & Architecture (0:00 - 1:00)
* **What you do:**
  1. Show the IDE window: Explain the three-column layout (Explorer on left, Monaco code editor in center, AI assistant panel on right).
  2. Click `routes/books.js` in the explorer: It opens immediately in a tab with syntax highlighting.
  3. Make a quick edit (e.g. add a comment) and point out the dirty unsaved dot on the tab.
  4. Press `Ctrl+S`: The dot disappears and the file saves to disk.
  5. Press `Ctrl+W`: The tab closes safely.
* **What you say:**
  > *"JAIDE is a browser-based, AI-augmented code editor designed for team consistency and automated defect prevention. It uses Monaco Editor running 100% locally from bundled web workers, meaning the editor requires zero internet connection. All project operations are sandboxed inside the project root."*

---

### Minute 2: "Analyse This File" (Local AI Static Analysis) (1:00 - 2:00)
* **What you do:**
  1. Open `services/memberService.js` in the editor.
  2. Click **`⚡ Analyse this file`** in the right panel.
  3. Wait a few seconds while Ollama processes the file with `qwen2.5-coder:3b`.
  4. Show the detected finding: **Line 21: High Priority Bug (Null / undefined access)**.
  5. Click the finding card: Monaco immediately scrolls and jumps to line 21, highlighting the squiggly red underline.
  6. Point out the suggested fix on the card.
  7. Click **`Accept`**: The finding badge turns green (`✓ Accepted`) and is recorded in the MySQL audit trail.
* **What you say:**
  > *"When the developer clicks Analyse, JAIDE extracts the code, adds line numbers, bundles the team's style profile, and sends it to our local Ollama model. The backend enforces our evidence rule—dropping hallucinations and ensuring every problem maps to an existing line. When accepted, the feedback is persisted transactionally in MySQL."*

---

### Minute 3: "New File in My Style" (Style-Matched Generation) (2:00 - 3:00)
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
4. Now, both "Analyse this file" and "New file in my style" will return instantaneous realistic mock responses without calling Ollama.

---

## 🎓 Expected Viva Questions & Answers

1. **Q: Why run Ollama locally instead of OpenAI or Claude API?**
   * **A:** *Privacy and zero cost. Enterprise codebases cannot legally leak proprietary source code to third-party cloud APIs. Local LLMs ensure 100% on-premises data isolation.*

2. **Q: How do you prevent path traversal attacks?**
   * **A:** *In `fileService.js`, the `safePath()` method resolves the absolute path against `PROJECT_ROOT` and verifies `absolute.startsWith(PROJECT_ROOT)`. Attempting `../server/.env` is rejected with an HTTP 400 `BAD_REQUEST`.*

3. **Q: What is the upgrade path for your major project?**
   * **A:** *For the major project, JAIDE transitions into an Electron desktop IDE. The HTTP file service will become Electron IPC bridges, the heuristic example finder will upgrade to a ChromaDB vector store with embeddings, and the base Ollama model will be replaced with a fine-tuned LoRA model.*
