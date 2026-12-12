# Hantya Builder & Sempatin CLI

**An open-source, agentic AI App Builder powered by multi-agent orchestration — built to democratize software creation for everyone.**

[![License: AGPL v3](https://shields.io)](https://gnu.org)
[![Status: Proof of Work v0.1](https://shields.io)]()

---

## 🌟 Vision & Mission (Visi & Misi Yayasan)

**Hantya Builder** is an official open-source initiative developed under our foundation to provide free, accessible, and transparent AI-assisted software development tools. 

Inspired by modern agentic development environments (such as Google Antigravity), Hantya Builder combines a visual web workspace with a standalone command-line interface (**Sempatin CLI**) so students, educators, non-profits, and independent developers can turn ideas into working applications without expensive proprietary lock-in.

> **Hantya Builder** adalah inisiatif perangkat lunak sumber terbuka (*open-source*) dari yayasan kami untuk memperluas akses pembuatan aplikasi berbasis AI secara gratis dan transparan bagi pelajar, pendidik, pegiat sosial, serta pengembang mandiri.

---

## ✨ Key Features (Fitur Utama)

*   **Multi-Agent Orchestration (`shared/orchestrator` & `lib/agents`):** Breaks down user prompts into structured tasks coordinated across specialized AI agents.
*   **Visual Chat Workspace & Live Artifacts (`src/`):** Interactive web interface to plan, generate, preview, and auto-sync application code in real time.
*   **Sempatin CLI (`sempatin-cli`):** Standalone terminal agent for scaffolding, editing, and managing local projects directly from the command line.
*   **Project Workspace & Persistence:** Built-in local project workspace (`projects/`) with optional Firebase/Firestore integration for state and configuration management.

---

## 🏗️ Project Architecture

```text
hantya-builder/
├── cli/                  # Core CLI utilities
├── sempatin-cli/         # Standalone Sempatin CLI agent
├── shared/orchestrator/  # Multi-agent task orchestration engine
├── lib/agents/           # Specialized AI agent definitions
├── src/                  # Web UI (Chat Workspace, Artifact Preview, Settings)
├── server.ts             # Backend server & workspace bridge
└── projects/             # Generated application workspaces
```

---

## 🚀 Getting Started (Cara Menjalankan)

### Prerequisites
*   [Bun](https://bun.sh) (recommended) or Node.js 18+
*   An AI API Key (e.g., Gemini API) or a local OpenAI-compatible LLM endpoint

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd hantya-builder
   ```

2. **Install dependencies:**
   ```bash
   bun install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your API credentials:
   ```bash
   cp .env.example .env
   ```

4. **Run the development server:**
   ```bash
   bun run dev
   ```

---

## 🗺️ Roadmap & Future Development

This release serves as our foundation and **Proof of Work (v0.1)**. We welcome volunteer developers and contributors to help build the next milestones:

- [x] Web-based Chat Workspace & Artifact Preview
- [x] Standalone **Sempatin CLI** with multi-agent orchestration
- [ ] **Built-in Local GGUF Support:** Run local open-weight models (via `node-llama-cpp` / `llama.cpp`) out-of-the-box without external setup
- [ ] **Integrated Browser Verification:** Automated visual testing for generated web apps
- [ ] **One-Click Desktop Installer:** Packaged builds for Linux (`.AppImage`/`.deb`) and Windows (`.exe`)

---

## 🤝 Contributing (Kontribusi)

As a foundation-backed open-source project, community contributions are warmly welcomed! Whether you are fixing bugs, improving documentation, or adding local LLM adapters:

1. Fork this repository
2. Create a new feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a **Pull Request**

---

## 📄 License

Distributed under the **AGPL-3.0 License** (or update to `MIT` if preferred). See `LICENSE` for more information.
