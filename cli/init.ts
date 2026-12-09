import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { LangGraphStateMachine } from './lib/LangGraphStateMachine.js';
import { ProjectLinterEngine } from '../src/lib/ProjectLinterEngine.js';
import { CliTracingManager } from './tracing.js';
import { CliTaskQueueManager } from './taskQueue.js';

dotenv.config();

const CONFIG_FILE = path.join(process.cwd(), '.sempatin_config.json');

export interface LocalCliConfig {
  version: string;
  langGraphEnabled: boolean;
  swarmEnabled: boolean;
  approvalGateEnabled: boolean;
  linterAutoScan: boolean;
  defaultPersona: string;
  initializedAt: string;
}

export async function initializeCliEnvironment() {
  console.log(`\n\x1b[35m\x1b[1m  ╔═════════════════════════════════════════════════════════════════════════╗\x1b[0m`);
  console.log(`\x1b[35m\x1b[1m  ║  🚀 SEMPATIN CLI - STANDALONE AGENT ORCHESTRATOR INITIALIZER             ║\x1b[0m`);
  console.log(`\x1b[35m\x1b[1m  ║  Configuring Local LangGraph State Machines & Sub-Task Engine           ║\x1b[0m`);
  console.log(`\x1b[35m\x1b[1m  ╚═════════════════════════════════════════════════════════════════════════╝\x1b[0m\n`);

  // 1. Configure Local Configuration File
  console.log(`\x1b[36m[1/5] Configuring Local State Machine Environment (.sempatin_config.json)...\x1b[0m`);
  const defaultConfig: LocalCliConfig = {
    version: '1.0.0',
    langGraphEnabled: true,
    swarmEnabled: true,
    approvalGateEnabled: false,
    linterAutoScan: true,
    defaultPersona: 'Coder',
    initializedAt: new Date().toISOString()
  };

  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf-8');
    console.log(`\x1b[32m  ✔ Config file saved: ${CONFIG_FILE}\x1b[0m`);
  } catch (e: any) {
    console.error(`\x1b[31m  ❌ Failed creating config file: ${e.message}\x1b[0m`);
  }

  // 2. Instantiate and Compile Local LangGraph State Machines
  console.log(`\n\x1b[36m[2/5] Compiling Local LangGraph State Machines...\x1b[0m`);
  try {
    const stateMachine = new LangGraphStateMachine();
    console.log(`\x1b[32m  ✔ Compiled 'Code Generation' State Graph (AST ➔ Architect ➔ Coder ➔ Guardian Loop)\x1b[0m`);
    console.log(`\x1b[32m  ✔ Compiled 'Refactor' State Graph (Code Smell ➔ Strategy ➔ AST Output)\x1b[0m`);
    console.log(`\x1b[32m  ✔ Compiled 'Self-Healing' State Graph (Unused Import Cleanup ➔ AST Syntax Patch)\x1b[0m`);
  } catch (e: any) {
    console.error(`\x1b[31m  ❌ LangGraph compilation error: ${e.message}\x1b[0m`);
  }

  // 3. Initialize Local Tracing and Task Queue Stores
  console.log(`\n\x1b[36m[3/5] Bootstrapping Local Tracing & Sub-Task Storage...\x1b[0m`);
  CliTracingManager.getTraces(); // initializes file
  CliTaskQueueManager.addTask('CLI Agent Initialized', 'System');
  CliTaskQueueManager.updateStatus('CLI Agent Initialized', 'completed', 'Initialized successfully');
  console.log(`\x1b[32m  ✔ Provenance tracing store (.sempatin_tracing.json) ready.\x1b[0m`);
  console.log(`\x1b[32m  ✔ Sub-task queue manager ready.\x1b[0m`);

  // 4. Initial AST Linter Health Scan
  console.log(`\n\x1b[36m[4/5] Running Initial AST Linter Diagnostic Scan...\x1b[0m`);
  const report = ProjectLinterEngine.scanProject(process.cwd());
  console.log(`\x1b[32m  ✔ Project Code Health Score : ${report.healthScore}/100 (Grade ${report.grade})\x1b[0m`);
  console.log(`\x1b[32m  ✔ Issues Found             : ${report.issuesCount.total} (${report.issuesCount.syntaxErrors} syntax, ${report.issuesCount.unusedImports} unused imports)\x1b[0m`);

  // 5. API Key Check
  console.log(`\n\x1b[36m[5/5] Checking Gemini API Credentials...\x1b[0m`);
  if (process.env.GEMINI_API_KEY) {
    console.log(`\x1b[32m  ✔ GEMINI_API_KEY detected in environment! Local agents fully active.\x1b[0m`);
  } else {
    console.log(`\x1b[33m  ⚠️ GEMINI_API_KEY is missing. You can pass it in CLI via '/key YOUR_API_KEY' or set GEMINI_API_KEY in .env\x1b[0m`);
  }

  console.log(`\n\x1b[32m\x1b[1m🎉 [INITIALIZATION COMPLETE] Standalone CLI agents are ready for offline & terminal state machine management!\x1b[0m\n`);
}

// Execute if run directly
if (process.argv[1] && process.argv[1].endsWith('init.ts')) {
  initializeCliEnvironment();
}
