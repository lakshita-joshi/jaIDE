import os
import textwrap
import pymupdf

def create_presentation_pdf(output_paths):
    if isinstance(output_paths, str):
        output_paths = [output_paths]

    doc = pymupdf.open()

    # Slide dimensions: 16:9 widescreen (960 x 540 pt)
    w, h = 960, 540

    # Color palette
    bg_dark = (0.09, 0.09, 0.11)       # #17171c
    card_bg = (0.14, 0.14, 0.17)       # #24242b
    card_border = (0.22, 0.22, 0.27)   # #383845
    accent_blue = (0.12, 0.53, 0.90)   # #1e87e5
    accent_teal = (0.18, 0.80, 0.64)   # #2ecca3
    accent_amber = (0.95, 0.70, 0.15)  # #f2b326
    accent_red = (0.92, 0.30, 0.34)    # #eb4d56
    text_white = (0.95, 0.95, 0.97)
    text_muted = (0.65, 0.65, 0.72)
    text_dim = (0.45, 0.45, 0.52)

    def draw_slide_base(page, slide_num, total_slides, title, subtitle=None):
        # Background
        page.draw_rect(pymupdf.Rect(0, 0, w, h), color=None, fill=bg_dark)
        
        # Top banner line
        page.draw_rect(pymupdf.Rect(0, 0, w, 4), color=None, fill=accent_blue)
        
        # Header title
        page.insert_text(pymupdf.Point(50, 48), title, fontsize=22, fontname="helv", color=text_white)
        if subtitle:
            page.insert_text(pymupdf.Point(50, 68), subtitle, fontsize=12, fontname="helv", color=text_muted)
            
        # Footer
        footer_line_y = h - 35
        page.draw_line(pymupdf.Point(50, footer_line_y), pymupdf.Point(w - 50, footer_line_y), color=card_border, width=1)
        page.insert_text(pymupdf.Point(50, h - 18), "JAIDE - Just An AI Developer Environment | College Minor Project Demo", fontsize=10, fontname="helv", color=text_dim)
        page.insert_text(pymupdf.Point(w - 110, h - 18), f"Slide {slide_num} of {total_slides}", fontsize=10, fontname="helv", color=text_dim)

    # ── SLIDE 1: Title Slide ─────────────────────────────────────────────────
    p1 = doc.new_page(width=w, height=h)
    p1.draw_rect(pymupdf.Rect(0, 0, w, h), color=None, fill=bg_dark)
    p1.draw_rect(pymupdf.Rect(0, 0, w, 6), color=None, fill=accent_blue)

    # Accent decorative badge
    badge_rect = pymupdf.Rect(50, 95, 230, 122)
    p1.draw_rect(badge_rect, color=None, fill=card_bg, radius=0.04)
    p1.insert_text(pymupdf.Point(62, 114), "PROJECT PRESENTATION", fontsize=10.5, fontname="helv", color=accent_teal)

    p1.insert_text(pymupdf.Point(50, 175), "JAIDE", fontsize=48, fontname="helv", color=accent_blue)
    p1.insert_text(pymupdf.Point(50, 215), "Just An AI Developer Environment", fontsize=24, fontname="helv", color=text_white)
    p1.insert_text(pymupdf.Point(50, 248), "A Browser-Based Code Editor Powered by Local LLMs for Style Consistency & Defect Prevention", fontsize=13.5, fontname="helv", color=text_muted)

    # Info Cards
    card1 = pymupdf.Rect(50, 295, 470, 445)
    p1.draw_rect(card1, color=card_border, fill=card_bg, radius=0.03)
    p1.insert_text(pymupdf.Point(70, 325), "Key Architecture Pillars", fontsize=14, fontname="helv", color=text_white)
    p1.insert_text(pymupdf.Point(70, 355), "* 100% Offline Monaco Code Editor (Zero CDN dependencies)", fontsize=11, fontname="helv", color=text_muted)
    p1.insert_text(pymupdf.Point(70, 382), "* Local AI via Ollama (qwen2.5-coder:3b - Complete code privacy)", fontsize=11, fontname="helv", color=text_muted)
    p1.insert_text(pymupdf.Point(70, 410), "* Relational Audit Trail & Feedback Persistence (MySQL 8)", fontsize=11, fontname="helv", color=text_muted)

    card2 = pymupdf.Rect(495, 295, 910, 445)
    p1.draw_rect(card2, color=card_border, fill=card_bg, radius=0.03)
    p1.insert_text(pymupdf.Point(515, 325), "Demonstration Scope", fontsize=14, fontname="helv", color=text_white)
    p1.insert_text(pymupdf.Point(515, 355), "1. Safe File Explorer with Traversal Defense (safePath)", fontsize=11, fontname="helv", color=text_muted)
    p1.insert_text(pymupdf.Point(515, 382), "2. Automated Defect Diagnosis with Monaco Squiggly Markers", fontsize=11, fontname="helv", color=text_muted)
    p1.insert_text(pymupdf.Point(515, 410), "3. Style-Matched Code Generation with Node AST Syntax Checking", fontsize=11, fontname="helv", color=text_muted)

    p1.insert_text(pymupdf.Point(50, h - 25), "Prepared for College Minor Project Evaluation & Major Project Transition", fontsize=10, fontname="helv", color=text_dim)

    # ── SLIDE 2: System Architecture & Workflow ──────────────────────────────
    p2 = doc.new_page(width=w, height=h)
    draw_slide_base(p2, 2, 6, "1. System Architecture & End-to-End Workflow", "How Frontend, Express Backend, Ollama, and MySQL collaborate seamlessly")

    boxes = [
        ("Client (Browser)", "React 18 + Vite", [
            "- Monaco Editor (Self-hosted)",
            "- Zustand Reactive Store",
            "- Custom Dark Theme & Split Grid",
            "- Offline-ready (Local Workers)"
        ], 50, 100, 255, 435, accent_blue),
        ("Backend Server", "Node 20 + Express", [
            "- safePath() Directory Sandbox",
            "- Strict Zod Schema Validation",
            "- Evidence Rule & Deduplication",
            "- Child Process 'node --check'",
            "- Atomic MySQL Transactions"
        ], 268, 100, 473, 435, accent_teal),
        ("Local AI Engine", "Ollama (qwen2.5-coder)", [
            "- 100% Local (Zero Cloud API)",
            "- 8,192 Token Context Window",
            "- In-Context Style Injection",
            "- Dynamic 3-File Heuristics",
            "- One-Shot Auto-Repair Cycle"
        ], 486, 100, 691, 435, accent_amber),
        ("Database Layer", "MySQL 8 Store", [
            "- Relational InnoDB Schema",
            "- Project Path Registry",
            "- Analysis Runs & Latencies",
            "- Defect Audit Trail (Accept/Dismiss)",
            "- Generation Acceptance Logs"
        ], 704, 100, 910, 435, accent_red)
    ]

    for title, subtitle, items, x1, y1, x2, y2, color in boxes:
        r = pymupdf.Rect(x1, y1, x2, y2)
        p2.draw_rect(r, color=card_border, fill=card_bg, radius=0.03)
        p2.draw_rect(pymupdf.Rect(x1, y1, x2, y1 + 35), color=None, fill=(color[0]*0.2, color[1]*0.2, color[2]*0.2), radius=0.03)
        p2.insert_text(pymupdf.Point(x1 + 10, y1 + 22), title, fontsize=12, fontname="helv", color=color)
        p2.insert_text(pymupdf.Point(x1 + 10, y1 + 54), subtitle, fontsize=10.5, fontname="helv", color=text_white)
        
        y_text = y1 + 82
        for item in items:
            p2.insert_text(pymupdf.Point(x1 + 10, y_text), item, fontsize=8.8, fontname="helv", color=text_muted)
            y_text += 22

    # ── SLIDE 3: How Ollama Works (Inference vs Training) ────────────────────
    p3 = doc.new_page(width=w, height=h)
    draw_slide_base(p3, 3, 6, "2. How Local AI Operates: Inference vs. Training", "Demystifying what Ollama actually does and how JAIDE steers it")

    r_left = pymupdf.Rect(50, 100, 480, 460)
    p3.draw_rect(r_left, color=card_border, fill=card_bg, radius=0.03)
    p3.insert_text(pymupdf.Point(70, 130), "Inference vs. Training (Key Viva Distinction)", fontsize=14, fontname="helv", color=accent_amber)

    p3.insert_text(pymupdf.Point(70, 165), "[!] Common Misconception: 'Ollama is training on my code'", fontsize=11.5, fontname="helv", color=accent_red)
    p3.insert_text(pymupdf.Point(70, 188), "* Model weights are static read-only matrices; zero weight updates occur live.", fontsize=10, fontname="helv", color=text_muted)
    p3.insert_text(pymupdf.Point(70, 206), "* Live model training requires high-end GPU clusters, backpropagation & hours.", fontsize=10, fontname="helv", color=text_muted)

    p3.insert_text(pymupdf.Point(70, 240), "[OK] What Actually Happens: In-Context Local Inference", fontsize=11.5, fontname="helv", color=accent_teal)
    p3.insert_text(pymupdf.Point(70, 265), "1. Model Execution: Ollama loads pre-trained quantized weights (GGUF Q4)", fontsize=10, fontname="helv", color=text_white)
    p3.insert_text(pymupdf.Point(85, 283), "into system RAM/CPU cache using optimized AVX2 instructions.", fontsize=9.5, fontname="helv", color=text_muted)
    p3.insert_text(pymupdf.Point(70, 308), "2. In-Context Steering: JAIDE injects your project's .jaide/style.json rules", fontsize=10, fontname="helv", color=text_white)
    p3.insert_text(pymupdf.Point(85, 326), "directly into the system prompt alongside 3 reference codebase files.", fontsize=9.5, fontname="helv", color=text_muted)
    p3.insert_text(pymupdf.Point(70, 351), "3. Structured Output: Ollama enforces JSON mode with temperature 0.1,", fontsize=10, fontname="helv", color=text_white)
    p3.insert_text(pymupdf.Point(85, 369), "preventing chat chatter and ensuring parseable AST defect listings.", fontsize=9.5, fontname="helv", color=text_muted)
    p3.insert_text(pymupdf.Point(70, 394), "4. Evidence Verification: Backend drops hallucinated line numbers.", fontsize=10, fontname="helv", color=text_white)

    r_right = pymupdf.Rect(505, 100, 910, 460)
    p3.draw_rect(r_right, color=card_border, fill=card_bg, radius=0.03)
    p3.insert_text(pymupdf.Point(525, 130), "Prompt Construction Pipeline", fontsize=14, fontname="helv", color=accent_blue)

    steps = [
        ("Step 1: Code Numbering", "Pads file with line numbers ('  14 | const data = null;') so model cites exact lines."),
        ("Step 2: Style Injection", "Loads team style rules: camelCase naming, { success, message, data } envelopes."),
        ("Step 3: Example Extraction", "Scans directory for up to 3 similar .js files, trimmed to 1500 chars as reference."),
        ("Step 4: Ollama Chat Call", "Sends prompt to http://127.0.0.1:11434 with 90s abort timeout and single retry."),
        ("Step 5: Node AST Check", "Runs 'node --check' via child_process to verify syntax validity before showing user.")
    ]

    y_s = 165
    for title, desc in steps:
        p3.insert_text(pymupdf.Point(525, y_s), title, fontsize=11, fontname="helv", color=text_white)
        p3.insert_text(pymupdf.Point(525, y_s + 18), desc, fontsize=9.2, fontname="helv", color=text_muted)
        y_s += 45

    # ── SLIDE 4: Database Storage (Why & How) ────────────────────────────────
    p4 = doc.new_page(width=w, height=h)
    draw_slide_base(p4, 4, 6, "3. Database Storage: Why MySQL & How Data is Managed", "Relational schema designed for audit trails, human feedback, and analytics")

    r_why = pymupdf.Rect(50, 100, 440, 460)
    p4.draw_rect(r_why, color=card_border, fill=card_bg, radius=0.03)
    p4.insert_text(pymupdf.Point(70, 130), "Why Use a Relational Database (MySQL 8)?", fontsize=13.5, fontname="helv", color=accent_teal)

    reasons = [
        ("1. Human-in-the-Loop Feedback Loop", "The 'accepted' boolean records developer choices. This builds a supervised dataset for fine-tuning future models on what real devs accept vs reject."),
        ("2. Transactional Integrity (ACID)", "Runs and their findings are committed in ONE atomic transaction. If database insertion fails halfway, it rolls back cleanly with zero orphaned records."),
        ("3. Relational Foreign Key Cascades", "Deleting or archiving a project automatically cleans up historic runs, findings, and generations via ON DELETE CASCADE."),
        ("4. Performance & Query Audits", "Duration (ms) and model names are logged per run, allowing teams to benchmark model speed vs defect detection accuracy over time.")
    ]

    y_r = 162
    for title, desc in reasons:
        p4.insert_text(pymupdf.Point(70, y_r), title, fontsize=10.5, fontname="helv", color=text_white)
        wrapped_lines = textwrap.wrap(desc, width=54)
        line_offset = 16
        for line in wrapped_lines:
            p4.insert_text(pymupdf.Point(70, y_r + line_offset), line, fontsize=9, fontname="helv", color=text_muted)
            line_offset += 14
        y_r += 68

    r_schema = pymupdf.Rect(465, 100, 910, 460)
    p4.draw_rect(r_schema, color=card_border, fill=card_bg, radius=0.03)
    p4.insert_text(pymupdf.Point(485, 130), "Database Schema Structure", fontsize=13.5, fontname="helv", color=accent_blue)

    tables = [
        ("projects", "id (PK), name, root_path (UNIQUE), created_at", "Tracks opened workspace directories; upserted automatically on startup."),
        ("analysis_runs", "id (PK), project_id (FK), file_path, model, duration_ms, created_at", "Records every file analysis event, model version, and inference latency."),
        ("findings", "id (PK), run_id (FK), line, category, severity, message, fix, accepted", "Stores categorized defects (bug/security/style), suggested fixes, and user review status (NULL -> TRUE/FALSE)."),
        ("generated_files", "id (PK), project_id (FK), instruction, target_path, model, syntax_ok, accepted", "Logs AI code specifications, syntax checks, and whether the developer saved the file.")
    ]

    y_t = 162
    for t_name, fields, purpose in tables:
        p4.insert_text(pymupdf.Point(485, y_t), f"Table: {t_name}", fontsize=11, fontname="helv", color=accent_amber)
        p4.insert_text(pymupdf.Point(485, y_t + 16), f"Columns: {fields}", fontsize=8.5, fontname="courier", color=text_white)
        wrapped_p = textwrap.wrap(purpose, width=60)
        p_offset = 32
        for line in wrapped_p:
            p4.insert_text(pymupdf.Point(485, y_t + p_offset), line, fontsize=8.8, fontname="helv", color=text_muted)
            p_offset += 13
        y_t += 68

    # ── SLIDE 5: Security & Defect Handling ──────────────────────────────────
    p5 = doc.new_page(width=w, height=h)
    draw_slide_base(p5, 5, 6, "4. Security Architecture & Problem Detection", "How JAIDE isolates code execution and plants realistic test scenarios")

    sec_cards = [
        ("Path Traversal Protection", "fileService.safePath()", [
            "Resolves all requests against PROJECT_ROOT.",
            "Rejects any escape attempts (e.g. ../server/.env)",
            "with an explicit HTTP 400 BAD_REQUEST.",
            "Hides internal folders (.git, node_modules)."
        ], 50, 100, 465, 260, accent_red),
        ("Localhost Network Isolation", "127.0.0.1 Binding", [
            "The Express server and Ollama daemon listen",
            "strictly on 127.0.0.1, preventing unauthorized",
            "access across the local network/Wi-Fi.",
            "CORS is locked to the editor frontend."
        ], 495, 100, 910, 260, accent_teal),
        ("Evidence Rule (Zero Hallucination)", "analysisService.js", [
            "AI findings must prove evidence in the source code.",
            "Any finding whose line number exceeds the file",
            "or has an empty message is silently dropped",
            "before reaching the database or UI."
        ], 50, 280, 465, 450, accent_blue),
        ("Compiler Syntax Validation", "node --check Sandbox", [
            "Generated code is written to an isolated temp file",
            "and validated using Node's native AST parser.",
            "If syntax errors exist, JAIDE prompts the model",
            "once with error logs to auto-repair."
        ], 495, 280, 910, 450, accent_amber)
    ]

    for title, subtitle, lines, x1, y1, x2, y2, color in sec_cards:
        r = pymupdf.Rect(x1, y1, x2, y2)
        p5.draw_rect(r, color=card_border, fill=card_bg, radius=0.03)
        p5.insert_text(pymupdf.Point(x1 + 15, y1 + 25), title, fontsize=12.5, fontname="helv", color=color)
        p5.insert_text(pymupdf.Point(x1 + 15, y1 + 45), subtitle, fontsize=10, fontname="courier", color=text_white)
        
        y_b = y1 + 72
        for line in lines:
            p5.insert_text(pymupdf.Point(x1 + 15, y_b), line, fontsize=9.5, fontname="helv", color=text_muted)
            y_b += 20

    # ── SLIDE 6: Major Project Upgrade Path (TODO) ───────────────────────────
    p6 = doc.new_page(width=w, height=h)
    draw_slide_base(p6, 6, 6, "5. Major Project Roadmap: Scaling & Fixing Limitations", "Architectural upgrades transforming the minor demo into a desktop IDE")

    upgrades = [
        ("Current Limitation in Demo", "Planned Major Project Solution", "Implementation Strategy", accent_blue),
        ("Browser HTTP File API", "Electron Desktop Application", "Replace REST fileService with Electron IPC bridges (window.jaide.fs.*) for native OS file dialogs and zero latency.", accent_teal),
        ("Directory Name Heuristic Examples", "ChromaDB Vector Database", "Embed project files with CodeBERT embeddings in ChromaDB to retrieve semantically related code patterns across large codebases.", accent_amber),
        ("Hand-written .jaide/style.json", "Automated AST Style Profiler", "Build a static analysis parser using Babel/ESLint that automatically scans git repos and learns naming, quotes, and error patterns.", accent_blue),
        ("Generic Base Model (qwen2.5)", "LoRA Fine-Tuned Model Weights", "Use accepted/dismissed audit data from MySQL to train Low-Rank Adaptation (LoRA) weights customized to company code standards.", accent_red)
    ]

    y_u = 105
    for i, (col1, col2, col3, color) in enumerate(upgrades):
        is_header = (i == 0)
        bg = (0.2, 0.2, 0.25) if is_header else card_bg
        
        row_rect = pymupdf.Rect(50, y_u, 910, y_u + (35 if is_header else 60))
        p6.draw_rect(row_rect, color=card_border, fill=bg, radius=0.03)
        
        if is_header:
            p6.insert_text(pymupdf.Point(65, y_u + 22), col1, fontsize=11, fontname="helv", color=accent_amber)
            p6.insert_text(pymupdf.Point(320, y_u + 22), col2, fontsize=11, fontname="helv", color=accent_amber)
            p6.insert_text(pymupdf.Point(580, y_u + 22), col3, fontsize=11, fontname="helv", color=accent_amber)
            y_u += 42
        else:
            p6.insert_text(pymupdf.Point(65, y_u + 25), col1, fontsize=10.5, fontname="helv", color=color)
            p6.insert_text(pymupdf.Point(320, y_u + 25), col2, fontsize=11, fontname="helv", color=text_white)
            
            wrapped = textwrap.wrap(col3, width=54)
            offset = 20
            for line in wrapped:
                p6.insert_text(pymupdf.Point(580, y_u + offset), line, fontsize=9.2, fontname="helv", color=text_muted)
                offset += 14
            y_u += 68

    # Save to each destination
    for out_path in output_paths:
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        doc.save(out_path)
        print(f"Presentation PDF successfully created at: {out_path}")

    doc.close()

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    target_demo = os.path.join(base_dir, "docs", "JAIDE_Presentation.pdf")
    target_jaide = r"D:\coding\jaide\jaIDE\docs\JAIDE_Presentation.pdf"

    create_presentation_pdf([target_demo, target_jaide])
