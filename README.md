# JAIDE (Just An AI Developer Environment) - Demo Version

> A lightweight, browser-based code editor with private, local AI integration and live whole-project diagnostics built as a college minor project demonstration. Architected to upgrade cleanly into a full Electron desktop IDE for the final major project.

---

## 🏗️ Architecture Overview

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        JAIDE Frontend (React 18 + Vite)                                │
│  ┌──────────────────┐  ┌─────────────────────────┐  ┌────────────────┐  ┌────────────┐ │
│  │   File Explorer  │  │   Monaco Editor (Local) │  │ Problems Panel │  │AI Assistant│ │
│  │ (Badges & Tree)  │  │ (Live Markers + AI Squig)│ │(SSE Diagnostics│  │(Analyse/Gen│ │
│  └─────────┬────────┘  └────────────┬────────────┘  └────────┬───────┘  └──────┬─────┘ │
└────────────┼────────────────────────┼────────────────────────┼─────────────────┼───────┘
             │                        │                        │                 │
             ▼                        ▼                        ▼                 ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        JAIDE Backend (Express 4 API + SSE)                             │
│  ┌──────────────────────┐  ┌─────────────────────────┐  ┌────────────────────────────┐ │
│  │     fileService      │  │      checkService       │  │   analysis / generation    │ │
│  │   (safePath sandbox) │  │  (Espree/ESLint/Imports)│  │   (Ollama / node --check)  │ │
│  └──────────┬───────────┘  └────────────┬────────────┘  └──────────────┬─────────────┘ │
└─────────────┼───────────────────────────┼──────────────────────────────┼───────────────┘
              │                           │                              │
              ▼                           ▼                              ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌──────────────────────────┐
│      Target Codebase      │ │       watchService        │ │      MySQL 8 Store       │
│  (demo-project / college) │ │(fs.watch -> SSE Broadcast)│ │(projects, runs, findings)│
└───────────────────────────┘ └───────────────────────────┘ └──────────────────────────┘
```

---

## ⚡ Live Problems Checker

JAIDE includes an instant, whole-project diagnostics checker that catches syntax errors, common lint flaws, and broken cross-file imports in real time:

* **Real-Time As-You-Type Checking**: Typing in any open tab debounces by 500 ms and verifies unsaved buffers in memory via `POST /api/check` without writing to disk.
* **Disk Watcher & SSE Broadcast**: `watchService` uses `fs.watch(PROJECT_ROOT, { recursive: true })` (debounced at 300 ms). Whenever any file changes on disk (saved in JAIDE or edited in another editor like VS Code or Notepad), the server re-checks the project and broadcasts updates to the browser via Server-Sent Events (`/api/check/stream`).
* **Cross-File Import Validation**:
  - Detects missing relative imports (`Cannot find './x.js': no such file in the project`).
  - Detects unexported named imports (`'getBook' is not exported by services/bookService.js`).
* **Performance Caching**: Unchanged files are cached by SHA-1 hash, ensuring checks execute in **under 10 ms**.
* **Zero AI Dependency**: The live checker runs completely offline using Espree and ESLint Node APIs; it operates even when Ollama is stopped or unavailable.

---

## 📁 Repository Structure

```text
jaide-demo/
├── package.json              # Root npm workspaces configuration
├── README.md                 # Complete system documentation
├── database/
│   └── schema.sql            # MySQL database schema (projects, findings, generations)
├── docs/
│   ├── DEMO_BUGS.md          # Reference table of planted bugs (presenter only)
│   ├── DEMO_SCRIPT.md        # Live presentation walkthrough & viva Q&A
│   ├── PROJECT_GUIDE.md      # Plain-English architectural deep-dive & viva primer
│   └── JAIDE_Presentation.pdf# 6-slide landscape presentation deck
├── demo-project/             # Sample Express college library codebase opened by JAIDE
│   ├── .jaide/style.json     # Team architectural and code style profile
│   ├── index.js              # Demo project entrypoint
│   ├── models/               # bookModel.js, memberModel.js
│   ├── routes/               # books.js, members.js
│   └── services/             # authService.js, bookService.js, memberService.js
├── server/                   # Backend Express application
│   ├── package.json          # Node.js dependencies (express, eslint, espree, globals, mysql2, zod, ollama)
│   ├── .env.example          # Environment variable template
│   └── src/
│       ├── index.js          # HTTP server listener & watcher bootstrap
│       ├── app.js            # Express app configuration & middleware
│       ├── config/env.js     # Zod-validated environment config
│       ├── db/               # Connection pool & query modules
│       ├── middleware/       # asyncHandler, errorHandler, validate
│       ├── routes/           # health, files, analyse, findings, generate, check
│       ├── services/         # fileService, checkService, watchService, aiService, analysisService, generationService
│       ├── prompts/          # analyse.v1.js, generate.v1.js
│       └── mocks/            # analyse.json, generate.json (offline fallback)
└── client/                   # Frontend React + Monaco workspace
    ├── package.json          # Vite + React 18 + Monaco + Zustand
    ├── vite.config.js        # Vite dev server with unbuffered /api SSE proxy
    └── src/
        ├── main.jsx          # App entrypoint with offline Monaco worker registration
        ├── App.jsx           # Root layout with shortcuts (Ctrl+S, Ctrl+W, Ctrl+Shift+M)
        ├── api/client.js     # Centralized HTTP & SSE request client
        ├── store/useAppStore.js # Global Zustand store with debounced live checker
        ├── editor/setupMonaco.js# Monaco setup with single-source diagnostic options
        ├── components/       # Layout, FileTree, Tabs, CodeEditor, ProblemsPanel, FindingsPanel, NewFileDialog, StatusBar
        └── styles/           # theme.css (variables), app.css (dark theme & problems styling)
```

---

## 🚀 Setup & Installation

### Prerequisites
* **Node.js 20+** installed.
* **MySQL 8** server running locally.
* **Ollama** installed with `qwen2.5-coder:3b` pulled.

### 1. Database Setup
Initialize the database and relational tables:
```powershell
Get-Content database/schema.sql | mysql -u root -p
```

### 2. Local AI Setup
Ensure Ollama is running and download the coding model:
```bash
ollama serve
ollama pull qwen2.5-coder:3b
```

### 3. Server Configuration & Install
```bash
cd server
copy .env.example .env
npm install
cd ..
```

### 4. Client Install
```bash
cd client
npm install
cd ..
```

---

## 💻 Running the Application

### Option A: Run Both Concurrently (Recommended)
From the repository root:
```bash
npm run dev
```

### Option B: Run in Separate Terminals
* **Terminal 1 (Backend):**
  ```bash
  cd server
  npm run dev
  ```
* **Terminal 2 (Frontend):**
  ```bash
  cd client
  npm run dev
  ```

Open your browser at: **`http://localhost:5173`**

---

## 🎯 How to Run the Demo Features

### 1. File Explorer, Editor & Shortcuts
* Browse the `demo-project` file hierarchy in the left sidebar.
* Click files to open in tabs.
* Make edits and press **`Ctrl+S`** to save.
* Press **`Ctrl+W`** to close active tabs.
* Press **`Ctrl+Shift+M`** to toggle the bottom Problems panel.

### 2. Live Problems Checker (Real-Time AST & Import Diagnostics)
* Open any file and type `const x = ;` without saving: within ~1 second, see red squigglies, a red tab title, a red tree badge, and an error row in the bottom Problems panel.
* Delete the broken code: the error clears immediately.
* Rename an exported function in `services/bookService.js`: the importing `routes/books.js` immediately flags an unexported import error. Clicking the problem jumps directly to the import statement.

### 3. "Analyse This File" (Static Code Analysis)
* Open `services/memberService.js` or `routes/books.js`.
* Click **`⚡ Analyse this file`** in the right panel.
* Findings appear categorized into **High**, **Medium**, and **Low** priority.
* Click any finding to jump directly to the defect line in Monaco.
* Click **`Accept`** or **`Dismiss`** to record human review feedback in MySQL.

### 4. "New File in My Style" (Style-Matched Generation)
* Click **`✨ New file in my style`** in the right panel.
* Enter instruction: `Create services/authService.js with login and register functions checking memberModel`.
* Target path pre-fills based on the active folder.
* Click **`Generate File`** to review code in a read-only Monaco preview.
* Inspect the green **`● Syntax OK`** badge (verified via `node --check`).
* Click **`Accept & Save`** to write the file and open it immediately in a tab.

---

## 🔧 Troubleshooting Guide

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| `[HEALTH] MySQL unreachable at 127.0.0.1:3306` | MySQL service stopped or credentials incorrect. | Start MySQL service via Windows Services (`services.msc`) or XAMPP; verify `MYSQL_PASSWORD` in `server/.env`. |
| `[HEALTH] Ollama unreachable at http://127.0.0.1:11434` | Ollama background service is not running. | Launch Ollama from Start Menu or run `ollama serve` in a new terminal. |
| `Ollama is running but model 'qwen2.5-coder:3b' is not pulled` | Model weights missing. | Run `ollama pull qwen2.5-coder:3b`. |
| `bind: Only one usage of each socket address is normally permitted` | Ollama or server port is already bound. | Ollama is already running in background (system tray). Kill existing node processes if port 4000 is occupied: `Get-Process node \| Stop-Process`. |
| AI analysis takes too long on CPU | CPU inference throttling during presentation. | Set `USE_AI_MOCKS=true` in `server/.env` for instant offline responses. Live checker remains 100% functional. |

---

## 🔮 Major Project Upgrade Path (TODO)

This demo is explicitly structured for seamless graduation into the major project:
1. **Desktop Shell:** Replace HTTP `fileService` with Electron IPC channels (`window.jaide.fs.*`).
2. **In-Process Engine:** Move the ESLint + Espree + `fs.watch` checker inside the Electron main process, plus add Ruff for Python files. // TODO(major)
3. **Semantic Context Retrieval:** Replace directory heuristic example picker with a **ChromaDB vector database** using embedding similarity.
4. **Automated Style Profiling:** Replace hand-written `.jaide/style.json` with an automatic AST pattern extractor.
5. **Specialized Model:** Switch base Ollama model to a fine-tuned LoRA model trained specifically on project codebases.
