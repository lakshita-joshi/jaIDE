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

# Phase 7 : context
<context_update>
The demo now gets one more feature. This overrides "Demo features (nothing more)" in Prompt 0:

5. Live Problems checker: the whole demo project is checked for syntax errors, code errors and broken imports
   - in real time while the user types (unsaved changes included), and
   - whenever any file in PROJECT_ROOT changes on disk (saved in JAIDE, or edited in another editor).
   Results show in a bottom Problems panel, as Monaco underlines, as badges in the file tree, and as counts in the status bar.

Approved new libraries (backend only): eslint (v9, Node API), globals, espree.
No other new libraries. Server-to-browser push uses Server-Sent Events (plain Express + browser EventSource), not WebSockets.

New API (add to <api>):
GET  /check          -> CheckResult for the files on disk
POST /check          { overrides: [{ path, content }] } -> CheckResult as if those files had that content (unsaved tabs). Nothing is written to disk and overrides are never stored.
GET  /check/stream   -> SSE. Sends event "problems" (data = CheckResult) once on connect and again after every change on disk.

CheckResult = {
  checkedAt: ISO string, durationMs: number, fileCount: number,
  problems: [{ path, line, column, endLine, endColumn,
               severity: "error"|"warning",
               source: "syntax"|"lint"|"import",
               rule: string|null, message: string }]
}
Lines and columns are 1-based. Paths are relative to PROJECT_ROOT with forward slashes.

New upgrade_path item:
- In-process ESLint + fs.watch -> the same checker inside the Electron main process, plus Ruff for Python files. // TODO(major)

Reply only with: Ready
</context_update>

# Phase 7
<task>Phase 7: whole-project checker on the backend, re-run on every file change and pushed to the browser.</task>
<build>
- server/package.json: add eslint@9, globals, espree (print the full file).

- src/services/checkService.js (the only file that knows the check rules):
  // ── Collect files ──
  listCheckableFiles(): all .js .mjs .cjs .jsx .json files under PROJECT_ROOT, using fileService.safePath().
    Skip node_modules, .git, .jaide, files over 200 KB, and stop at 500 files (NOTE: keeps every check fast).
  Module type: read demo-project/package.json "type". .mjs = module, .cjs = commonjs, .js follows "type" (default commonjs).
  // ── 1. Syntax ──
  .json: JSON.parse; on failure report line/column (work out the line from the error position), source "syntax".
  .js etc.: parse with espree ({ ecmaVersion: "latest", sourceType, loc: true, ecmaFeatures: { jsx: true } }).
    On a parse error report one problem with source "syntax", rule null, and the parser's line and column.
    A file with a syntax error skips steps 2 and 3 (NOTE: other errors in broken code are noise).
  // ── 2. Lint (ESLint Node API, config written in code, so the demo project needs no config file) ──
  One shared ESLint instance: new ESLint({ cwd: PROJECT_ROOT, overrideConfigFile: true, overrideConfig: [{
      languageOptions: { ecmaVersion: "latest", sourceType, globals: { ...globals.node } },
      rules: {
        "no-undef": "error", "no-const-assign": "error", "no-dupe-keys": "error", "no-dupe-args": "error",
        "no-redeclare": "error", "no-unreachable": "error", "no-func-assign": "error", "no-import-assign": "error",
        "valid-typeof": "error", "use-isnan": "error", "getter-return": "error", "no-self-assign": "warn",
        "no-unused-vars": ["warn", { "args": "none" }] } }] })
    (use two configs, one per sourceType, matched by the files glob, or two instances; pick the simpler).
  Run eslint.lintText(content, { filePath: absolutePath }) so unsaved content can be checked. Map messages to problems, source "lint", rule = ruleId.
  NOTE: do NOT enable camelcase, require-await or style rules; those problems are left for the AI "Analyse" feature, so both features keep a clear job.
  // ── 3. Imports across files ──
  From each parsed AST collect:
    exports: names from export named declarations and specifiers, "default", and hasExportAll for export * from.
    CommonJS: module.exports = { a, b } and exports.a = ... (best effort; if unsure, treat it as exporting anything).
    imports: relative sources only ("./" or "../") from import declarations, export ... from, and require("./x") calls with a string literal.
  Resolve each relative source: exact path, then + ".js", then + "/index.js". Resolving outside PROJECT_ROOT = error.
  Missing file -> error at the import line: "Cannot find './x.js': no such file in the project."
  ESM named import whose name is not exported by the target (and the target has no export *) ->
    error at that specifier: "'getBook' is not exported by services/bookService.js."
  Package imports (express etc.) are not checked.
  // ── Run ──
  checkProject(overrides = []): build a Map path -> content from disk, then apply overrides (each path through safePath(); a bad path -> BAD_REQUEST).
    Cache steps 1-2 per file by sha1(content) so only changed files are re-linted; step 3 always runs over all files (it is cheap).
    Return a CheckResult, problems sorted by path, then errors before warnings, then line.
  NOTE comments explaining: why it is rule-based (instant, offline, never makes things up) and why the cache exists.

- src/services/watchService.js:
  fs.watch(PROJECT_ROOT, { recursive: true }); ignore node_modules, .git, .jaide; debounce 300 ms (one save fires several events).
  On change: run checkProject() and send the result to every SSE client. If a check is already running, run one more after it finishes and drop extra requests.
  If recursive watch is not supported on this OS, log one clear line and fall back to re-checking every 3 seconds when any file mtime changed.
  Keep the latest CheckResult in memory for new SSE clients.
  // TODO(major): move into the Electron main process.

- src/routes/check.js (wired into app.js; print app.js again):
  GET /check, POST /check (validate body with zod: overrides max 50 items, content max 200 KB each), and
  GET /check/stream: headers Content-Type text/event-stream, Cache-Control no-cache, Connection keep-alive, call res.flushHeaders(),
  send the latest result at once, a ": ping" comment every 25 s, and remove the client on req "close".

- src/index.js: start watchService after the server starts listening; run one check at startup and log
  "Live check: N files, E errors, W warnings in X ms".

- client/vite.config.js: make sure the /api proxy does not buffer SSE (it normally works; add a comment saying the stream must stay unbuffered).
</build>
<test>
1. curl http://127.0.0.1:4000/api/check -> a CheckResult. Write down the baseline counts (the clean demo project should have 0 errors).
2. curl -N http://127.0.0.1:4000/api/check/stream -> keep it open. In another terminal, add "const x = ;" to a demo-project file and save it -> a new "problems" event arrives within about 1 second with a syntax error at the right line. Undo it -> another event with the error gone.
3. Rename an exported function in a services/ file and save -> the routes/ file that imports it gets "'oldName' is not exported by ..." even though you never touched it.
4. Rename a file that is imported elsewhere -> "Cannot find ..." error in the importing file. Rename it back.
5. POST /api/check with overrides [{ path: "routes/books.js", content: "const a = ;" }] -> error for that file only; the file on disk is unchanged.
6. POST /api/check with overrides path "../server/.env" -> 400 BAD_REQUEST (SECURITY test).
7. Stop Ollama -> everything above still works.
8. durationMs stays under 500 for the demo project.
</test>


# Phase 8 
<task>Phase 8: show live problems everywhere in the UI and re-check while typing.</task>
<build>
- api/client.js: getProblems(), checkLive(overrides), and openProblemStream(onResult, onStatus), which wraps EventSource("/api/check/stream"), parses "problems" events and reports "connected" or "reconnecting" (EventSource reconnects by itself).

- store/useAppStore.js add:
  problems (array), problemsMeta { checkedAt, durationMs, fileCount }, liveStatus "connected"|"reconnecting"|"off",
  isProblemsOpen (default true), setProblems(result), toggleProblems(),
  selectors: problemsByPath(path), countsByPath() -> { [path]: { errors, warnings } }, totalCounts().
  Typing re-check: when any open tab's content changes, debounce 500 ms, then call checkLive() with ALL dirty tabs as overrides and setProblems(result).
  When a stream result arrives while tabs are still dirty, set it, then run the same checkLive() at once (NOTE: the disk result does not know about unsaved edits).
  Ignore an older response that arrives after a newer one (keep a request counter).

- components/ProblemsPanel.jsx (new): bottom panel, about 200 px high, can be collapsed.
  Header: "Problems", error and warning counts, "Checked N files · X ms", and a collapse button.
  Body: grouped by file (file name, folder in grey, count), each row shows a severity icon, message, rule or source in grey, and line:col.
  Clicking a row opens the file in a tab if it is not open, then jumps to line and column (reuse jumpToLine).
  States: "No problems in the project" (empty), "Checking..." (first load), "Live check disconnected. Retrying..." (error).

- Layout.jsx: add the bottom row for ProblemsPanel under the editor column (sidebar and right panel stay full height).

- CodeEditor.jsx:
  Show live problems for EVERY open file as Monaco markers with owner "jaide-live" (error = MarkerSeverity.Error, warning = Warning), using startLineNumber/startColumn/endLineNumber/endColumn from the problem.
  Keep AI findings under their own owner (for example "jaide-ai"). Never clear one owner's markers when updating the other.
  Turn off Monaco's own JS/TS diagnostics (monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: true })) in setupMonaco.js, so there is exactly one source of red underlines. NOTE comment why.

- FileTree.jsx: a red badge with the error count (or an amber one for warnings only) next to each file; a folder shows a small red dot when anything inside it has errors.
- Tabs.jsx: tab name in red when that file has errors.
- StatusBar.jsx: "⛔ E  ⚠ W" (clicking toggles the Problems panel) and "Live check: on" (green) or "reconnecting" (amber).
- FindingsPanel.jsx: if the open file has syntax errors, show a small amber note above the Analyse button:
  "This file has N syntax errors. Fix them first for better AI results." The button still works.
- App start: open the stream once (in App.jsx with useEffect and cleanup), and also call getProblems() as a first fill.
- Keyboard: Ctrl+Shift+M toggles the Problems panel (the same shortcut as VS Code).
- docs/DEMO_SCRIPT.md: add a 45-second "Live check" step (see the test below) with what to say.
- README.md: add a short "Live Problems checker" section: what it checks, how it works (watcher -> checker -> SSE -> panel), and that it works without Ollama.
</build>
<test>
1. Open the app: the Problems panel and status bar show the same counts as GET /api/check.
2. Type "const x = ;" in an open file WITHOUT saving -> within about 1 second you see the red underline, a row in Problems, the red tab name, a red badge in the tree and the count going up. Delete it -> everything clears.
3. Use a variable that does not exist -> "no-undef" error. Add an unused variable -> a warning, not an error.
4. In services/..., rename an exported function and do not save yet -> the importing routes/ file (not even open) shows "not exported" in Problems. Click the row -> it opens and jumps to the import line. Undo it -> the error clears.
5. Edit a demo-project file in VS Code or Notepad and save -> JAIDE updates by itself, with no reload.
6. Break a .json file with a trailing comma -> a syntax error with the right line.
7. Stop the backend -> the status bar shows "reconnecting"; start it again -> it reconnects by itself and the counts come back.
8. Stop Ollama -> the live check still works; only the AI buttons are disabled.
9. Click Analyse on a file with a syntax error -> the amber note is shown and the AI still runs.
</test> 