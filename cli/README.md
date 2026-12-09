# 🚀 SEMPATIN CLI (`sempatincli`) - Standalone Terminal AI Agent Engine

The **Sempatin CLI** is a complete, standalone command-line application that runs independently in your terminal without requiring any browser web server. It equips you with autonomous multi-agent orchestration, real-time code generation, AST health linter scanning, auto-repair loops, and direct file editing.

---

## ⚡ How to Run

You can run `sempatincli` directly from anywhere in your terminal:

```bash
# Executable globally anywhere in terminal
sempatincli

# Initialize CLI LangGraph State Machines & local config
npm run init:cli

# Or via npm script
npm run sempatincli

# Or via tsx direct execution
npx tsx cli/index.ts
```

---

## 🛠️ Standalone Capabilities & Features

1. **🐝 5-SubAgent Swarm Pipeline (`/swarm <prompt>`)**
   Executes a full 5-agent pipeline sequentially: `ArchitectAgent` (systems planning) ➔ `CoderAgent` (type-safe code generation) ➔ `ShieldGuardianAgent` (security & secret audit) ➔ `ASTCompilerAgent` (AST syntax verification & health score) ➔ `CDPPlaybackAgent` (E2E execution simulation & trace provenance recording).

2. **🕸️ LangGraph StateGraph Orchestration (`/graph <prompt>`)**
   Uses `@langchain/langgraph` to construct stateful multi-node workflows (`linterNode` ➔ `architectNode` ➔ `coderNode` ➔ `guardianNode` with conditional repair loops).

3. **📜 Sub-Agent Provenance & Execution Tracing (`/trace`)**
   Tracks and logs sub-agent step execution histories, time spent per agent (ms), status, lines changed, and input/output snippets.

4. **📋 Agent Task Queue Manager (`/tasks`)**
   Manages background agent task queues, status badges (Queued, Running, Completed, Failed), and health score outputs.

5. **🛡️ Approval Gate Shield (`/gate on` | `/gate off`)**
   Enables interactive user approval gates in CLI before writing or editing files on disk.

6. **🧹 Context Pruner (`/prune`)**
   Optimizes prompt token usage by removing duplicate or redundant code blocks in chat history.

7. **🤖 Multi-Agent AI Personas (`/persona <name>`)**
   Switch between active AI agent personas in real-time (`Architect`, `Coder`, `ShieldGuardian`, `ASTCompiler`, `CDPPlayback`).

8. **🛠️ Autonomous Project Self-Repair Loop (`/repair` or `/heal`)**
   Runs AST linter scans, cleans unused imports, and invokes AI repair loops to fix syntax errors & circular import loops.

9. **🔍 Standalone AST & Code Health Linter (`/scan` or `/lint`)**
   Scans bracket matching, duplicate semicolons, unused imports, and circular import chains with health scores (0–100).

---

## 📋 Complete Command List

| Command | Description |
| :--- | :--- |
| `/help` | Displays interactive CLI command menu |
| `/swarm <prompt>` | Executes full 5-subagent swarm pipeline (Architect ➔ Coder ➔ Security ➔ AST ➔ CDP) |
| `/graph <prompt>` | Executes state graph task via LangGraph Orchestrator |
| `/repair` or `/heal` | Runs autonomous AI project self-repair loop |
| `/trace` | Displays recent sub-agent execution traces & provenance timings |
| `/tasks` | Displays active & past agent task queue status |
| `/gate <on|off>` | Toggles Approval Gate shield for file modifications |
| `/prune` | Prunes prompt context history to optimize token usage |
| `/scan` or `/lint` | Scans codebase for AST syntax errors, unused imports, circular loops |
| `/fix` | Auto-removes unused imports across all project files |
| `/key <api_key>` | Sets or updates Gemini API key in current session |
| `/write <path> <code>` | Creates or overwrites a file directly |
| `/persona <name>` | Switches active persona (`Architect`, `Coder`, `ShieldGuardian`, `ASTCompiler`, `CDPPlayback`) |
| `/ls` | Displays project file tree |
| `/view <file>` | Inspects file content in terminal |
| `/clear` | Clears terminal screen and re-prints banner |
| `/exit` or `/quit` | Exits the CLI tool |

