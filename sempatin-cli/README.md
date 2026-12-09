# 🚀 Sempatin CLI (`sempatin-cli`)

Standalone Professional AI Agent Orchestrator and CLI built with **Commander.js**, **Chalk**, and **Google Gemini / Llama.cpp**.

## Features

1. **Standalone CLI Engine**: Completely independent of any browser code or web interface.
2. **Commander.js & Interactive Shell**: Rich CLI commands (`swarm`, `graph`, `heal`, `trace`, `tasks`, `gate`, `ls`, `view`, `persona`, `key`).
3. **5-Agent Swarm & LangGraph StateGraph**: Autonomous multi-agent coordination (Architect ➔ Coder ➔ Security ➔ AST ➔ CDP).
4. **Custom Local Orchestrator**: Replicates full tool execution (file read/write, directory listing) and LLM streaming over Gemini or Llama.cpp.
5. **Sub-Agent Provenance & AST Linter**: Complete traceability logs (`.sempatin_tracing.json`) and syntax diagnostics.

## Installation & Usage

```bash
cd sempatin-cli
npm install
npm run build
npm start
```

Or globally via npm link:
```bash
npm link
sempatin-cli
```
