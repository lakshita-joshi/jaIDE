# JAIDE Demo: Gemini Build Prompts

## How to use this file

1. Open a **new Gemini chat** and choose the strongest model available.
2. Paste **Prompt 0** once. Gemini replies only "Ready".
3. Send **Phase 1**. Copy the files it gives you into your project, run the test commands, and make sure they pass.
4. Only then send **Phase 2**, and so on. One phase per message keeps answers short and correct.
5. If something breaks, use the **Fix template**. To understand a file, use the **Explain template**.
6. If the chat gets very long, start a new chat with Prompt 0 plus the output of `tree -I node_modules`, then continue from the next phase.

Copy everything **inside** each grey box.

---

## Prompt 0: Project context and rules (paste once)

```xml
<role>
You are a senior full-stack engineer and a patient teacher. You write clean, production-style code that college students can read and explain in a viva.
</role>

<project>
Name: JAIDE (demo version).
What it is: a small browser-based code editor with local AI, built as a demo for a college minor project. It will later grow into a desktop IDE (Electron) for the major project, so structure the code for that upgrade.

Demo features (nothing more):
1. Open the demo project folder: file tree on the left, files open in tabs, Monaco editor in the middle, Ctrl+S saves.
2. "Analyse this file": sends the open file to a local Ollama model; shows problems (bug / security / style) in a right-side panel; clicking a problem jumps to its line; problems are underlined in Monaco; each problem can be Accepted or Dismissed.
3. "New file in my style": user types an instruction and a file path; the AI writes the file copying the project's style (from a style profile + 2-3 example files); user previews it and accepts to save.
4. Status bar shows backend, MySQL and Ollama status and the model name.
</project>

<stack>
- Runtime: Node.js 20+, ES modules ("type": "module") everywhere, plain JavaScript with JSDoc types (no TypeScript).
- Backend: Express 4, mysql2/promise, zod, dotenv, cors, ollama (official JS library).
- Database: MySQL 8.
- Frontend: React 18 + Vite, @monaco-editor/react + monaco-editor, zustand, plain CSS with CSS variables (dark theme). No UI library.
- AI: Ollama running locally, model from .env (default qwen2.5-coder:3b).
- Do not add any other library unless I approve it.
</stack>

<structure>
jaide-demo/
  README.md
  database/schema.sql
  docs/DEMO_BUGS.md            # list of planted bugs, for the presenter only
  demo-project/                # the sample code JAIDE opens (small Express API)
    .jaide/style.json          # hand-written style profile
  server/
    package.json  .env.example
    src/
      index.js                 # starts the server
      app.js                   # express app, middleware, routes
      config/env.js            # reads and validates .env
      db/pool.js               # mysql2 pool
      db/queries/*.js          # one file per table, all SQL lives here
      middleware/errorHandler.js  middleware/validate.js  middleware/asyncHandler.js
      routes/*.js              # thin: validate input, call a service
      services/fileService.js  # safe file access inside PROJECT_ROOT
      services/aiService.js    # the only file that talks to Ollama
      services/analysisService.js  services/generationService.js  services/healthService.js
      prompts/analyse.v1.js  prompts/generate.v1.js
      mocks/                   # sample AI answers used when USE_AI_MOCKS=true
  client/
    package.json  vite.config.js  index.html
    src/
      main.jsx  App.jsx
      api/client.js            # the only file that calls fetch
      store/useAppStore.js     # zustand store
      editor/setupMonaco.js    # offline Monaco loader
      components/Layout.jsx  FileTree.jsx  Tabs.jsx  CodeEditor.jsx
      components/FindingsPanel.jsx  NewFileDialog.jsx  StatusBar.jsx
      styles/theme.css  styles/app.css
</structure>

<database>
CREATE DATABASE IF NOT EXISTS jaide_demo;
USE jaide_demo;
CREATE TABLE projects (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL,
  root_path VARCHAR(500) NOT NULL UNIQUE, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE analysis_runs (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL,
  file_path VARCHAR(500) NOT NULL, model VARCHAR(100) NOT NULL, duration_ms INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE);
CREATE TABLE findings (id INT AUTO_INCREMENT PRIMARY KEY, run_id INT NOT NULL, line INT NOT NULL,
  category ENUM('bug','security','style') NOT NULL, severity ENUM('high','medium','low') NOT NULL,
  message TEXT NOT NULL, fix TEXT, accepted BOOLEAN NULL,
  FOREIGN KEY (run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE);
CREATE TABLE generated_files (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL,
  instruction TEXT NOT NULL, target_path VARCHAR(500) NOT NULL, model VARCHAR(100) NOT NULL,
  syntax_ok BOOLEAN NOT NULL, accepted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE);
</database>

<api>
All routes start with /api. JSON in and out. File paths are relative to PROJECT_ROOT and use forward slashes.
GET    /health                -> { status: "ok"|"degraded", mysql: bool, ollama: bool, model: string }
GET    /files/tree            -> [{ name, path, type: "file"|"dir", children? }]
GET    /files/content?path=   -> { path, content }
PUT    /files/content         { path, content } -> { ok: true }
POST   /files                 { path, content? } -> { ok: true }   (409 if it exists)
POST   /analyse               { path, content } -> { runId, findings: [{ id, line, category, severity, message, fix }] }
PATCH  /findings/:id          { accepted: boolean } -> { ok: true }
POST   /generate              { instruction, targetPath } -> { generationId, content, syntaxOk, examples: [paths] }
PATCH  /generate/:id          { accepted: boolean } -> { ok: true }
Errors always: HTTP status + { code: "BAD_REQUEST"|"NOT_FOUND"|"CONFLICT"|"MODEL_UNAVAILABLE"|"AI_TIMEOUT"|"INTERNAL", message: "a sentence a user can act on" }
</api>

<rules_security>
- The server listens on 127.0.0.1 only.
- Every file path goes through fileService.safePath(): resolve it and reject anything outside PROJECT_ROOT. Hide node_modules, .git and .jaide from the tree.
- Every SQL query uses placeholders. No SQL anywhere except db/queries/.
- AI output is never written to disk without the user pressing Accept.
</rules_security>

<rules_ai>
- aiService.ask(messages, { json, temperature }) is the only Ollama call: options { temperature, num_ctx: 8192 }, format "json" when json=true, 90 s timeout -> AI_TIMEOUT, connection failure -> MODEL_UNAVAILABLE, retry once if the JSON is invalid.
- Analysis: send the file with line numbers ("  14 | code"), the style profile summary, and ask for {"findings":[...]} only. Validate with zod. Drop findings whose line is outside the file or whose message is empty (the "evidence rule").
- Temperatures: 0.1 for analysis, 0.2 for generation.
- Prompts live in src/prompts/*.v1.js as functions that return the messages array.
- USE_AI_MOCKS=true returns answers from src/mocks so the demo works even without Ollama.
</rules_ai>

<rules_code_style>
- Every file starts with this header:
  /**
   * @file   <path from repo root>
   * @layer  route | service | db | middleware | config | component | store | api | util
   * @owner  Frontend (Lakshita) | Backend (Praneet) | AI (Shivang) | AI-Data (Karan)
   * @desc   One or two plain sentences: what this file does and why it exists.
   */
- Every exported function has JSDoc: one-line summary, @param, @returns, @throws when it can throw.
- Comments explain WHY, not what. Use these tags only:
  // TODO(major): <what changes in the final Electron version>
  // NOTE: <a non-obvious reason>
  // SECURITY: <why this line protects the user>
- Split long files with section dividers:  // ── Section name ──────────────
- Names: camelCase for functions and variables, PascalCase for React components. Use the file names exactly as written in <structure>.
- Routes stay thin (validate -> call service -> respond). Logic lives in services. React components hold no fetch calls (only api/client.js does).
- Handle loading, empty and error states in every UI component.
</rules_code_style>

<upgrade_path>
Mark these places with TODO(major) comments, because the final project changes them:
- fileService over HTTP -> Electron IPC (window.jaide.fs.*).
- Example files picked by folder/name -> ChromaDB similarity search with embeddings.
- Hand-written .jaide/style.json -> automatic style profiler.
- Base Ollama model -> LoRA fine-tuned model (only the MODEL value changes).
</upgrade_path>

<output_rules>
To save tokens:
- Build ONLY the phase I ask for. Never print files from earlier phases unless I ask.
- Print every file of the phase COMPLETE in its own code block whose first line is a comment with its path. Never write "..." or "rest unchanged".
- When fixing, print only the changed files (complete).
- After the files, at most 10 lines: what was built, the exact commands to run, and how to test it.
- No long explanations, no repeated rules, no alternatives unless asked.
- If something is unclear, pick the sensible default, write it in one line under "Assumptions", and continue. Ask a question only if you truly cannot continue.
</output_rules>

Reply only with: Ready
```

---

## Phase 1: Database and server skeleton

```xml
<task>Phase 1: database + backend skeleton.</task>
<build>
- database/schema.sql (exactly the schema from <database>)
- server/package.json (scripts: dev with node --watch, start), server/.env.example
  (PORT=4000, MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE=jaide_demo,
   OLLAMA_HOST=http://127.0.0.1:11434, MODEL=qwen2.5-coder:3b, PROJECT_ROOT=../demo-project, USE_AI_MOCKS=false)
- src/config/env.js (validate with zod, fail fast with a clear message)
- src/db/pool.js, src/db/queries/projects.js (upsertProject returns id; on startup the server upserts the PROJECT_ROOT project)
- src/middleware/asyncHandler.js, errorHandler.js, validate.js
- src/services/healthService.js (checks MySQL with SELECT 1 and Ollama with list(), and that MODEL is pulled)
- src/routes/health.js, src/app.js, src/index.js
- README.md: only a "Setup" section for now (install MySQL, run schema.sql, ollama pull, npm install, npm run dev)
</build>
<test>curl http://127.0.0.1:4000/api/health returns mysql:true and ollama:true when both are running, and status "degraded" with a clear log line when one is not.</test>
```

## Phase 2: Safe file API and the demo project

```xml
<task>Phase 2: file API + demo project.</task>
<build>
- src/services/fileService.js: safePath(), getTree() (sorted: folders first), readFile(), writeFile(), createFile() (409 if exists). Hide node_modules, .git, .jaide.
- src/routes/files.js wired into app.js (print app.js again because it changes).
- demo-project/: a tiny Express "college library" API, 6-8 files in routes/, services/, models/ (in-memory data, no real DB).
  Consistent team style everywhere: camelCase, single quotes, semicolons, async/await, try/catch,
  responses always { success, message, data }.
  Plant exactly 4 problems in different files: 1 null/undefined access, 1 missing await,
  1 query string built by concatenating user input (security), 1 function named in snake_case (style).
- demo-project/.jaide/style.json: { "summary": "...", "naming": ..., "structure": ..., "errors": ..., "formatting": ... } describing that style in plain words.
- docs/DEMO_BUGS.md: table of the 4 planted problems (file, line, category, what is wrong). Keep it OUTSIDE demo-project.
</build>
<test>
curl http://127.0.0.1:4000/api/files/tree
curl "http://127.0.0.1:4000/api/files/content?path=routes/books.js"
curl "http://127.0.0.1:4000/api/files/content?path=../server/.env"   -> must be rejected (SECURITY test)
</test>
```

## Phase 3: React editor shell

```xml
<task>Phase 3: frontend shell, no AI yet.</task>
<build>
- client/package.json, vite.config.js (proxy /api to http://127.0.0.1:4000), index.html
- src/editor/setupMonaco.js: load monaco-editor from node_modules with loader.config({ monaco }) and set self.MonacoEnvironment.getWorker using Vite "?worker" imports, so the editor works with Wi-Fi OFF. Import it once in main.jsx.
- src/api/client.js: one request() helper that throws the server's { code, message }; functions for health and files.
- src/store/useAppStore.js: tree, openTabs [{ path, content, isDirty }], activePath, jumpToLine, health; actions with JSDoc.
- Components: Layout (CSS grid: sidebar 260px | editor | right panel 360px, status bar bottom), FileTree (click file -> open tab; folders expand/collapse), Tabs (unsaved dot, close, confirm if unsaved), CodeEditor (Monaco, path prop for one model per file, Ctrl+S saves via API), StatusBar (polls /api/health every 10 s), placeholder right panel saying "AI panel - Phase 4".
- styles/theme.css (CSS variables, dark theme) and styles/app.css.
</build>
<test>npm run dev in client and server: the demo project tree shows, files open in tabs, edit + Ctrl+S saves (check the file on disk), status bar shows green when everything runs. Turn Wi-Fi off and reload: the editor still loads.</test>
```

## Phase 4: "Analyse this file"

```xml
<task>Phase 4: the analysis feature, end to end.</task>
<build>
Backend:
- src/services/aiService.js exactly as <rules_ai>.
- src/prompts/analyse.v1.js (system = rules + exact JSON shape with one example; user = style summary + numbered file).
- src/db/queries/analysis.js: saveRun(...) inserts the run and its findings in ONE transaction and returns the findings with ids; reviewFinding(id, accepted).
- src/services/analysisService.js: read style.json, number lines, ask AI, validate with zod, apply the evidence rule, remove duplicates (same line + category), save, return.
- src/mocks/analyse.json realistic sample answer for the demo project.
- src/routes/analyse.js and src/routes/findings.js, wired into app.js.
Frontend:
- api/client.js: analyse(), reviewFinding().
- store: findingsByPath, isAnalysing, analyseError, runAnalysis(path, content) (set loading -> call -> save result or error -> clear loading).
- components/FindingsPanel.jsx: "Analyse this file" button; findings grouped High/Medium/Low with counts; each shows line, category badge, message, fix; click -> jump to line; Accept / Dismiss buttons; empty, loading ("can take up to a minute") and error states.
- CodeEditor.jsx: show findings as Monaco markers (high=Error, medium=Warning, low=Info) and react to jumpToLine (revealLineInCenter + setPosition + focus).
</build>
<test>Open each file listed in docs/DEMO_BUGS.md, click Analyse: the planted problem appears with the right line, clicking it jumps there, the underline shows. Check MySQL: SELECT * FROM findings; shows the rows and accepted values after clicking Accept/Dismiss. Set USE_AI_MOCKS=true and repeat: works without Ollama.</test>
```

## Phase 5: "New file in my style"

```xml
<task>Phase 5: style-matched file generation.</task>
<build>
Backend:
- src/services/generationService.js:
  pickExamples(targetPath): up to 3 existing .js files from the same folder first, then same name suffix (e.g. *Service.js), each trimmed to 1500 characters. // TODO(major): replace with ChromaDB similarity search.
  generate(instruction, targetPath): prompt with style summary + examples + instruction, ask AI (temperature 0.2), extract the code block,
  syntax check by writing to a temp file and running "node --check" (child_process, then delete the temp file),
  if it fails send the error back to the AI once and check again. Save a row in generated_files. Return { generationId, content, syntaxOk, examples }.
- src/prompts/generate.v1.js, src/mocks/generate.json, src/db/queries/generated.js, src/routes/generate.js (+ app.js).
Frontend:
- components/NewFileDialog.jsx: opened by a "New file in my style" button in the right panel. Fields: instruction, target path (pre-filled with the selected folder). Generate -> read-only Monaco preview + green "Syntax OK" or amber "Syntax warning" badge + "Based on: <example files>". Buttons: Regenerate, Accept (POST /api/files then PATCH /api/generate/:id accepted=true, refresh tree, open the new file in a tab), Cancel.
- Wire into api/client.js and the store.
</build>
<test>Ask: "Create services/memberService.js with getAllMembers and getMemberById" -> the preview uses the same naming, quotes, try/catch and { success, message, data } shape as the demo project. Accept -> the file appears in the tree and on disk. Trying to create an existing file shows a clear 409 message.</test>
```

## Phase 6: Polish and demo safety

```xml
<task>Phase 6: polish for a live demo. Print only files that change.</task>
<build>
- Consistent loading, empty and error states everywhere; disable AI buttons with a tooltip when Ollama is down.
- Keyboard: Ctrl+S save, Ctrl+W close tab.
- A root package.json with a "dev" script that starts server and client together (use npm workspaces or the "concurrently" package; ask me before adding it).
- README.md complete: what JAIDE is, architecture diagram in text, folder map, setup, how to run, how to run the demo, troubleshooting (MySQL not running, model not pulled, port in use), and the TODO(major) upgrade list.
- docs/DEMO_SCRIPT.md: the 3-minute demo steps and what to say at each step, plus a "if something fails" fallback (USE_AI_MOCKS=true).
</build>
<test>Fresh clone on another laptop: following only the README gets the demo running in under 15 minutes.</test>
```

---

## Fix template (when something breaks)

```xml
<task>Fix a bug. Find the root cause first.</task>
<phase>Phase N</phase>
<what_i_did>the command or click</what_i_did>
<expected>what should happen</expected>
<actual>what happened</actual>
<error>
paste the full error message / browser console / terminal output here
</error>
<files>
paste the content of the 1-3 files the error points to
</files>
<rules>Explain the cause in 2 lines, then print only the changed files, complete.</rules>
```

## Explain template (to understand the codebase)

```xml
<task>Explain this file to a 3rd-year student in simple words.</task>
<file>paste the file here</file>
<format>
1. What it does (2 lines).
2. How data flows in and out of it.
3. Each function: one line each.
4. One viva question about this file and its answer.
No code changes.
</format>
```

## Upgrade template (later, for the major project)

```xml
<task>Upgrade one part of JAIDE for the final project. Keep everything else unchanged.</task>
<upgrade>for example: replace pickExamples() with ChromaDB similarity search using nomic-embed-text embeddings from Ollama</upgrade>
<current_files>paste the files involved</current_files>
<rules>Follow Prompt 0 rules. Print only new and changed files, complete, then the commands to install and test.</rules>
```
