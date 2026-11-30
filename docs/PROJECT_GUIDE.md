# JAIDE — Complete Project Guide & Architecture Explainer
> **Just An AI Developer Environment**  
> A simple, plain-English explanation of how JAIDE works, why we chose each technology, how data is handled, and our roadmap for the Major Project.

---

## 1. What is JAIDE in Simple Words?

Imagine you are working in a software company. Every company has its own coding style (like how to name variables, how to format responses, and how to handle errors). Also, companies have strict privacy rules: you cannot paste proprietary code into public cloud tools like ChatGPT or GitHub Copilot because that leaks private company data.

**JAIDE** solves both problems:
1. **100% Private & Local**: The AI model runs directly inside your laptop using Ollama. No code ever leaves your computer or goes to the internet.
2. **Style-Consistent**: It reads your team's style guide and existing files, so when it finds bugs or generates new code, it writes code that looks like *your team* wrote it.
3. **Built-in Editor**: It looks and feels like VS Code inside the browser, complete with syntax highlighting, an explorer sidebar, and problem underlines.

---

## 2. Why Are We Using Each Technology?

Here is why each component was chosen for the project:

| Technology | What it is | Why we chose it |
| :--- | :--- | :--- |
| **Monaco Editor** | The core code editor engine behind VS Code. | It gives us industry-grade syntax highlighting, line numbers, error squigglies, and keyboard shortcuts right inside the browser. We configured it with self-hosted web workers so it runs 100% offline without downloading anything from external CDNs. |
| **React 18 + Vite** | Modern frontend framework and ultra-fast build tool. | React allows modular UI components (file tree, tabs, editor, AI findings panel). Vite provides instant hot-reloading during development and clean production builds. |
| **Zustand** | Lightweight frontend state manager. | Much simpler than Redux. It manages open tabs, dirty files, selected files, findings, and analysis loading states in one predictable place. |
| **Node.js + Express** | Backend server runtime and REST API. | Fast, asynchronous, and easy to run on any machine. It serves project files safely, coordinates with Ollama, runs child processes, and writes to MySQL. |
| **Ollama (`qwen2.5-coder:3b`)** | Local Large Language Model runner. | Runs a lightweight 3-billion parameter coding model on ordinary laptop CPUs with low memory usage (~1.9 GB). Gives complete code privacy. |
| **MySQL 8** | Relational SQL database. | Keeps an audit log of every analysis run and code generation. Crucially, it stores whether the developer clicked **Accept** or **Dismiss** on AI suggestions to train better models later. |
| **Zod** | Schema validation library. | Guarantees that environment variables and incoming API payloads match exact types and rules before the backend runs any logic. |

---

## 3. How Ollama Works: Inference vs. Training

A very common question asked by examiners is:  
> *"Is the AI training on my code as I type?"*

### The Short Answer: No, it is not training. It is doing **Inference**.

Here is the difference explained simply:

### Training (What we are NOT doing)
- **Training** means changing the internal mathematical weights (brain connections) of the AI model.
- Training requires millions of lines of code, huge GPU clusters (Nvidia A100s costing thousands of dollars), and hours or days of time.
- Ollama **does not** train anything while running. The model file (`qwen2.5-coder:3b`) is **read-only**.

### Inference (What we ARE doing)
- **Inference** means taking a pre-trained model and asking it a question: *"Here is a file and our style guide. What bugs do you see?"*
- Ollama loads the static, 4-bit compressed (quantized) model weights into your laptop's RAM.
- When you click **Analyse this file**, the backend sends a prompt to Ollama.
- Ollama reads the prompt and calculates the most probable next words to output a structured JSON response.
- Once finished, the weights remain unchanged.

### How does JAIDE make the AI follow your style without training?
We use a technique called **In-Context Steering (Prompt Engineering)**:
1. JAIDE reads `.jaide/style.json` (naming conventions, response shapes, quote rules).
2. It picks up to 3 existing `.js` files from the same folder as examples.
3. It bundles the style rules, the examples, and your active code into the prompt.
4. The model sees the examples in its prompt and automatically imitates the exact structure.

---

## 4. Why We Need MySQL and What We Store

Many AI tools just answer in a chat window and forget everything. JAIDE stores structured data in MySQL for four critical reasons:

### 1. Human-in-the-Loop Feedback Loop (Supervised Learning Dataset)
Whenever JAIDE detects a problem or generates a file, the user can click **Accept** or **Dismiss**.  
We store this decision in the `accepted` column:
- `accepted = TRUE`: The human developer agreed that this was a real bug or useful code.
- `accepted = FALSE`: The human developer rejected the AI suggestion (e.g., false positive).

Over months of development, this table becomes a golden dataset: you can export it to train or fine-tune custom AI models on what real developers actually accept.

### 2. ACID Transactions (No Broken Data)
When analyzing a file, the AI might return 5 to 10 defects.  
In `src/db/queries/analysis.js`, we use `connection.beginTransaction()`. The analysis run and all its findings are inserted together in **one atomic operation**. If the database crashes halfway through, everything rolls back. You never get orphan findings.

### 3. Cascading Cleanups
Because we use relational Foreign Keys with `ON DELETE CASCADE`:
- If you delete a project, MySQL automatically cleans up all associated runs, findings, and generated file history without leaving leftover garbage.

### 4. Performance & Telemetry Auditing
We log `duration_ms` for every single analysis run. This lets you compare how fast different models run (e.g., 3B vs 7B) on different hardware.

### MySQL Schema Summary

```
projects
  ├── id (Primary Key)
  ├── name (e.g. "Library API Demo")
  └── root_path (Absolute path to project folder)
        │
        ├── analysis_runs (One record per analysis click)
        │     ├── id
        │     ├── file_path, model, duration_ms
        │     └── findings (The individual issues found)
        │           ├── line, category, severity, message, fix
        │           └── accepted (NULL -> TRUE when accepted, FALSE when dismissed)
        │
        └── generated_files (Files created with "New file in my style")
              ├── instruction, target_path, model, syntax_ok
              └── accepted (TRUE when saved to disk, FALSE when discarded)
```

---

## 5. Step-by-Step: How JAIDE Works Under the Hood

### Flow A: Opening and Editing Files
```
1. Browser requests: GET /api/files/tree
2. Backend checks safePath('') -> scans project folder -> returns directory tree.
3. User clicks "routes/books.js".
4. Browser requests: GET /api/files/read?path=routes/books.js.
5. Backend verifies path is inside project root -> reads file -> sends text.
6. Monaco Editor loads the code and syntax highlights it.
7. User presses Ctrl+S -> Browser sends PUT /api/files/save -> Backend writes file to disk.
```

### Flow B: Analysing a File for Bugs ("Analyse this file")
```
1. User clicks "Analyse this file" in the AI Analysis panel.
2. Frontend sets loading state ("Analysing file... can take up to a minute").
3. Backend reads demo-project/.jaide/style.json.
4. Backend numbers the code lines ("  14 | const book = null;").
5. Backend constructs the prompt and calls Ollama at http://127.0.0.1:11434/api/chat.
6. Ollama runs inference and returns a strict JSON array of issues.
7. Backend validates the response using Zod.
8. Evidence Rule: Backend verifies that reported line numbers actually exist in the file.
9. Backend saves run + findings into MySQL in ONE transaction.
10. Frontend receives findings:
    - Lists them in the right panel grouped by High / Medium / Low.
    - Draws squiggly problem markers in Monaco Editor.
    - Clicking an issue smoothly jumps the editor cursor to that exact line.
11. User clicks "Accept" or "Dismiss" -> PATCH /api/findings/:id updates MySQL.
```

### Flow C: Generating a New File in Project Style
```
1. User clicks "New file in my style" button.
2. Dialog opens. User enters: "Create services/memberService.js with getAllMembers and getMemberById".
3. Backend picks up to 3 existing JavaScript files from the target directory as style examples.
4. Backend prompts Ollama with: Style rules + Example code + User instruction.
5. Ollama generates the code.
6. Syntax Check Sandbox:
   - Backend writes the generated code to a temporary file.
   - Runs "node --check <tempfile>" using child_process.
   - If syntax fails, backend sends the error log back to Ollama once to auto-fix itself!
   - Deletes the temporary file.
7. Returns preview code + "Syntax OK" badge + list of example files used.
8. User clicks "Accept":
   - Code is written to disk (POST /api/files/create).
   - MySQL records accepted = true.
   - File tree refreshes and the new file opens in a tab.
```

---

## 6. Security Features (Why JAIDE is Safe)

1. **Path Traversal Defense (`safePath`)**:  
   A malicious request like `GET /api/files/read?path=../../server/.env` is immediately blocked. The server resolves all paths against `PROJECT_ROOT` and verifies that the resulting path begins with the project folder. If someone tries to escape, it returns HTTP 400 Bad Request.
2. **Localhost Network Isolation**:  
   The server binds strictly to `127.0.0.1`. It does not listen on `0.0.0.0` or expose open ports to the local Wi-Fi network.
3. **Evidence Rule (Hallucination Defense)**:  
   AI models sometimes invent fake line numbers. JAIDE checks every reported finding against the actual line count of the file. If an issue points to line 999 in a 50-line file, it is automatically discarded.
4. **Child Process Sandboxing**:  
   `node --check` only performs static parsing (AST syntax checking). It does not execute the code, so malicious code cannot run during validation.

---

## 7. Major Project Roadmap: How We Will Scale JAIDE

For the **Minor Project**, we built a functional, end-to-end web prototype demonstrating the core concept.  
For the **Major Project**, we will upgrade every component to enterprise desktop grade:

```
┌─────────────────────────────────┬─────────────────────────────────┐
│ Minor Project (Demo Version)    │ Major Project (Production IDE)  │
├─────────────────────────────────┼─────────────────────────────────┤
│ Web Browser + Express Server    │ Desktop App using Electron      │
│ Folder-based Example Heuristics │ ChromaDB Vector Search (RAG)    │
│ Manual .jaide/style.json file   │ Automated AST Style Profiler    │
│ Generic Pre-trained Base Model  │ LoRA Fine-Tuned Custom Model    │
└─────────────────────────────────┴─────────────────────────────────┘
```

### 1. Web to Desktop via Electron
- **Current Limitation**: Files are loaded over HTTP requests (`fetch`), which requires a local web server and browser tab.
- **Major Project Solution**: Wrap the frontend in **Electron**. Replace HTTP calls with Electron IPC (`window.jaide.fs.*`). This allows native OS file dialogs, instant zero-latency file reading, and a desktop icon.

### 2. ChromaDB Vector Database (Semantic Retrieval / RAG)
- **Current Limitation**: Currently, JAIDE grabs up to 3 files from the *same folder* to use as style examples.
- **Major Project Solution**: We will integrate **ChromaDB** with CodeBERT embeddings. When you ask to create an authentication service, ChromaDB performs vector similarity search across the entire project to find other authentication and security files, even if they are in different directories.

### 3. Automated AST Style Profiler
- **Current Limitation**: The `.jaide/style.json` file is written manually by the team lead.
- **Major Project Solution**: Build a static analysis engine using Babel and ESLint AST parsers. When a project is opened, it automatically scans the git history to learn naming conventions (camelCase vs snake_case), quote styles (single vs double), and response wrappers automatically.

### 4. LoRA Fine-Tuning on Accepted Suggestions
- **Current Limitation**: The base model (`qwen2.5-coder:3b`) is a general coding model.
- **Major Project Solution**: Export the MySQL `findings` table where `accepted = true`. Use Low-Rank Adaptation (LoRA) to fine-tune the model weights on company-specific patterns, making the model faster and even more accurate over time.

---

## 8. Common Viva / Presentation Questions & Answers

**Q1: Why did you choose Ollama instead of calling OpenAI or Claude APIs?**  
> *"In enterprise software engineering, privacy and compliance are mandatory. Sending proprietary code to third-party cloud APIs risks intellectual property leakage. Ollama runs completely offline on local hardware, ensuring 100% data sovereignty and zero cloud subscription costs."*

**Q2: What happens if the AI suggests code that has syntax errors?**  
> *"JAIDE includes an automated compiler check sandbox. Before showing generated code to the user, the backend writes it to a temporary file and runs `node --check` using a child process. If syntax errors exist, JAIDE feeds the compiler error back into the AI once to auto-repair itself before displaying it."*

**Q3: Can the AI overwrite my files without my permission?**  
> *"No. JAIDE enforces Human-in-the-Loop design. All generated code is shown in a read-only Monaco preview dialog. Nothing is written to disk until the developer explicitly clicks the 'Accept' button."*

**Q4: How does the editor work if my internet goes down?**  
> *"JAIDE is 100% offline-capable. Monaco Editor web workers are bundled locally with the Vite build (not loaded from CDNs), the backend runs on localhost (127.0.0.1), and Ollama runs locally on CPU/RAM."*

---

*Document created for JAIDE College Minor Project Evaluation & Major Project Transition.*
