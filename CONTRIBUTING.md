# Contributing to Hantya Builder & Sempatin CLI

Thank you for your interest in contributing to **Hantya Builder**! This project is maintained as an open-source foundation initiative dedicated to providing free, accessible, and transparent AI-assisted software development tools for everyone.

---

## 🎯 Priority Contribution Areas

We welcome contributions from developers, educators, and technical writers of all skill levels, especially in the following areas:

1. **Local LLM Integration (Built-in GGUF Support):** Adding out-of-the-box support for running local open-weight models (`node-llama-cpp` / `llama.cpp` / Ollama) without complex manual configuration.
2. **Multi-Agent Orchestration (`shared/orchestrator` & `lib/agents`):** Improving task delegation, error recovery, context management, and tool-calling reliability across agents.
3. **Sempatin CLI (`sempatin-cli`):** Enhancing terminal UX, adding scaffolding commands, and improving cross-platform compatibility (Linux, Windows, macOS).
4. **Documentation & Learning Guides (`docs/`):** Writing step-by-step tutorials, architectural explanations, and beginner guides for students and non-profit communities.
5. **Code Cleanup & Testing:** Refactoring temporary patch scripts and adding automated unit/integration tests.

---

## 🛠️ Contribution Workflow

1. **Fork the Repository:** Click the **Fork** button at the top-right corner of this repository.
2. **Clone Your Fork Locally:**
   ```bash
   git clone https://github.com/<your-username>/hantya-builder.git
   cd hantya-builder
   bun install
   ```
3. **Create a New Branch:** Never commit directly to `main`. Use a clear, descriptive branch name:
   ```bash
   git checkout -b feat/your-feature-name
   # or for bug fixes:
   git checkout -b fix/issue-description
   ```
4. **Make Changes & Test Locally:** Ensure the web workspace and CLI run smoothly (`bun run dev`) and do not break existing functionality.
5. **Commit Using Clear Messages:** Follow the [Conventional Commits](https://conventionalcommits.org) standard:
   * `feat: add local OpenAI-compatible endpoint adapter`
   * `fix: resolve workspace sync issue on large files`
   * `docs: add beginner quickstart guide`
6. **Push & Open a Pull Request (PR):**
   ```bash
   git push origin feat/your-feature-name
   ```
   Navigate to the original repository on GitHub and click **Compare & pull request**. Provide a concise description of what you changed and why.

---

## 📋 Community Guidelines

* **Protect Credentials & Security:** Never commit API keys, secrets, tokens, or populated `.env` files. Always use `.env.example` as a template.
* **Constructive Communication:** Be respectful and welcoming to fellow contributors, students, and maintainers. Keep technical feedback constructive and solution-oriented.
* **License Compliance:** By submitting a Pull Request, you agree that your contributions will be licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** covering this repository.

---

If you discover a bug or want to propose a major feature before writing code, please open an **Issue** first so we can discuss it together!
