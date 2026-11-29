# JAIDE (Demo Version)

JAIDE is a lightweight browser-based code editor with local AI integration, built as a college minor project demonstration.

## Setup

### 1. Database Setup (MySQL 8)
Ensure MySQL 8 is running locally:
```bash
mysql -u root -p < database/schema.sql
```

### 2. Local AI Setup (Ollama)
Ensure Ollama is installed and running, then pull the target model:
```bash
ollama serve
ollama pull qwen2.5-coder:3b
```

### 3. Server Setup
Navigate to the server directory, configure environment variables, install dependencies, and start development mode:
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### 4. Verify Health
Verify that both MySQL and Ollama are reachable:
```bash
curl http://127.0.0.1:4000/api/health
```
Expected output when healthy:
```json
{"status":"ok","mysql":true,"ollama":true,"model":"qwen2.5-coder:3b"}
```
