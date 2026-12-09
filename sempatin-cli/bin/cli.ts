#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import readline from 'readline';
import fs from 'fs';
import path from 'path';
import { StandaloneAgentEngine, AgentPersona } from '../src/agent.js';
import { CliTracingManager } from '../src/tracing.js';
import { CliTaskQueueManager } from '../src/taskQueue.js';
import { CliApprovalGate } from '../src/gate.js';
import { CliLinterRunner } from '../src/linter.js';
import { CliDoctor } from '../src/doctor.js';

const program = new Command();
const agent = new StandaloneAgentEngine();

program
  .name('sempatin-cli')
  .description('Standalone Professional AI Agent Orchestrator & CLI powered by Commander.js and Google Gemini / Llama.cpp')
  .version('1.0.0');

function printBanner() {
  console.clear();
  console.log();
  console.log(chalk.magenta.bold('  ┌────────────────────────────────────────────────────────────────────────┐'));
  console.log(chalk.magenta.bold('  │') + chalk.cyan.bold('  🚀 SEMPATIN CLI (sempatin-cli) — GEMINI-CLI ORCHESTRATOR               ') + chalk.magenta.bold('│'));
  console.log(chalk.magenta.bold('  │') + chalk.dim('  5-Agent Swarm, LangGraph StateGraph, AST Linter & Shell Boxes           ') + chalk.magenta.bold('│'));
  console.log(chalk.magenta.bold('  └────────────────────────────────────────────────────────────────────────┘'));
  console.log();

  if (!agent.hasApiKey()) {
    printShellBox('⚠️ LLM CONNECTION REQUIRED', [
      'Please connect an LLM in the terminal to enable AI agent execution:',
      ' • Set Gemini API Key : /key <api_key> or export GEMINI_API_KEY=...',
      ' • Or Llama.cpp URL   : export LLAMA_CPP_URL=http://localhost:8080'
    ].join('\n'), chalk.yellow);
    console.log();
  }

  console.log(chalk.dim(' Type ') + chalk.cyan('/help') + chalk.dim(' for interactive commands or pass arguments directly.\n'));
}

function printShellBox(title: string, content: string, borderColor = chalk.cyan) {
  const lines = content.split('\n');
  const maxWidth = Math.max(76, ...lines.map(l => l.replace(/\u001b\[[0-9;]*m/g, '').length));
  const topBar = '┌─ ' + title + ' ' + '─'.repeat(Math.max(0, maxWidth - title.length - 3)) + '┐';
  const bottomBar = '└' + '─'.repeat(maxWidth + 2) + '┘';

  console.log(borderColor(topBar));
  for (const line of lines) {
    const rawLen = line.replace(/\u001b\[[0-9;]*m/g, '').length;
    const padding = ' '.repeat(Math.max(0, maxWidth - rawLen));
    console.log(borderColor('│ ') + line + padding + borderColor(' │'));
  }
  console.log(borderColor(bottomBar));
}

program
  .command('interactive')
  .alias('i')
  .description('Start interactive standalone CLI shell session')
  .action(() => {
    printBanner();
    startInteractiveShell();
  });

program
  .command('swarm <prompt>')
  .description('Execute full 5-agent swarm pipeline')
  .action(async (prompt) => {
    printShellBox('🐝 SWARM PIPELINE', `Prompt: ${prompt}\n\nExecuting 5-SubAgent Swarm...`, chalk.magenta);
    const res = await agent.processPromptWithSwarm(prompt, (p) => console.log(chalk.gray(`  • ${p}`)));
    printShellBox('🐝 SWARM RESULT', res, chalk.green);
  });

program
  .command('graph <prompt>')
  .description('Execute LangGraph state graph workflow')
  .action(async (prompt) => {
    printShellBox('🕸️ LANGGRAPH WORKFLOW', `Prompt: ${prompt}\n\nExecuting State Graph...`, chalk.magenta);
    const res = await agent.processPromptWithLangGraph(prompt, (p) => console.log(chalk.gray(`  • ${p}`)));
    printShellBox('🕸️ LANGGRAPH RESULT', res, chalk.green);
  });

program
  .command('heal')
  .alias('repair')
  .description('Run autonomous project repair and AST lint loop')
  .action(async () => {
    printShellBox('🛠️ AUTONOMOUS REPAIR', 'Scanning workspace & linting AST...', chalk.magenta);
    const res = await agent.autoRepairProject((p) => console.log(chalk.gray(`  • ${p}`)));
    printShellBox('🛠️ REPAIR RESULT', res, chalk.green);
  });

program
  .command('trace')
  .description('View execution traces and provenance timings')
  .action(() => {
    printShellBox('🔍 EXECUTION TRACES', CliTracingManager.formatTraceSummary(), chalk.blue);
  });

program
  .command('tasks')
  .description('View active and completed task queue status')
  .action(() => {
    printShellBox('📋 TASK QUEUE', CliTaskQueueManager.formatTaskQueue(), chalk.blue);
  });

program
  .command('doctor')
  .description('Scan system dependencies and build environment health')
  .action(() => {
    printShellBox('🩺 SYSTEM DOCTOR', CliDoctor.formatDoctorReport(), chalk.cyan);
  });

// Default action when no command is provided
if (process.argv.length <= 2) {
  printBanner();
  startInteractiveShell();
} else {
  program.parse(process.argv);
}

function startInteractiveShell() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const promptUser = () => {
    const persona = agent.getPersona();
    const gateStatus = CliApprovalGate.getGateEnabled() ? chalk.green('🛡️ Shielded') : chalk.yellow('⚡ Auto');

    console.log();
    console.log(chalk.cyan('┌── [SEMPATIN AI AGENT CONSOLE] ' + '─'.repeat(42) + '┐'));
    console.log(chalk.cyan('│ ') + chalk.bgMagenta.white.bold(` Persona: ${persona} `) + ' ' + gateStatus + chalk.cyan('                                 │'));
    console.log(chalk.cyan('└────────────────────────────────────────────────────────────────────────┘'));
    rl.question(chalk.cyan('  💬 Enter prompt or /help > '), async (input) => {
      const trimmed = input.trim();
      if (!trimmed) {
        promptUser();
        return;
      }

      const args = trimmed.split(' ');
      const cmd = args[0].toLowerCase();

      switch (cmd) {
        case '/help':
          printHelpMenu();
          promptUser();
          break;

        case '/swarm':
          const swarmPrompt = args.slice(1).join(' ');
          if (!swarmPrompt) {
            printShellBox('❌ ERROR', 'Please provide a prompt, e.g. /swarm Build a user dashboard', chalk.red);
          } else {
            printShellBox('🐝 SWARM PIPELINE', `Prompt: ${swarmPrompt}\n\nExecuting 5-SubAgent Swarm...`, chalk.magenta);
            const res = await agent.processPromptWithSwarm(swarmPrompt, (p) => console.log(chalk.gray(`  • ${p}`)));
            printShellBox('🐝 SWARM RESULT', res, chalk.green);
          }
          promptUser();
          break;

        case '/graph':
          const graphPrompt = args.slice(1).join(' ');
          if (!graphPrompt) {
            printShellBox('❌ ERROR', 'Please provide a prompt for LangGraph', chalk.red);
          } else {
            printShellBox('🕸️ LANGGRAPH WORKFLOW', `Prompt: ${graphPrompt}\n\nExecuting State Graph...`, chalk.magenta);
            const res = await agent.processPromptWithLangGraph(graphPrompt, (p) => console.log(chalk.gray(`  • ${p}`)));
            printShellBox('🕸️ LANGGRAPH RESULT', res, chalk.green);
          }
          promptUser();
          break;

        case '/trace':
          printShellBox('🔍 EXECUTION TRACES', CliTracingManager.formatTraceSummary(), chalk.blue);
          promptUser();
          break;

        case '/tasks':
          printShellBox('📋 TASK QUEUE', CliTaskQueueManager.formatTaskQueue(), chalk.blue);
          promptUser();
          break;

        case '/doctor':
          printShellBox('🩺 SYSTEM DOCTOR', CliDoctor.formatDoctorReport(), chalk.cyan);
          promptUser();
          break;

        case '/gate':
          if (args[1]) {
            const mode = args[1].toLowerCase();
            if (['on', 'enable', 'true'].includes(mode)) {
              CliApprovalGate.setGateEnabled(true);
              printShellBox('🛡️ APPROVAL GATE', 'Approval Gate Shield ENABLED.', chalk.green);
            } else {
              CliApprovalGate.setGateEnabled(false);
              printShellBox('🛡️ APPROVAL GATE', 'Approval Gate Shield DISABLED.', chalk.yellow);
            }
          } else {
            printShellBox('🛡️ APPROVAL GATE', `Approval Gate status: ${CliApprovalGate.getGateEnabled() ? 'ENABLED (Shielded)' : 'DISABLED (Auto-write)'}`, chalk.cyan);
          }
          promptUser();
          break;

        case '/prune':
          agent.pruneChatHistory();
          printShellBox('✂️ PRUNER', 'Context Pruner executed. Cleaned duplicate history records.', chalk.green);
          promptUser();
          break;

        case '/heal':
        case '/repair':
          printShellBox('🛠️ AUTONOMOUS REPAIR', 'Scanning workspace & linting AST...', chalk.magenta);
          const healMsg = await agent.autoRepairProject((p) => console.log(chalk.gray(`  • ${p}`)));
          printShellBox('🛠️ REPAIR RESULT', healMsg, chalk.green);
          promptUser();
          break;

        case '/key':
          if (args[1]) {
            const ok = agent.initAi(args[1].trim());
            if (ok) {
              printShellBox('🔑 API KEY', 'Gemini API Key set successfully! Agent active.', chalk.green);
            } else {
              printShellBox('❌ API KEY', 'Failed setting API key.', chalk.red);
            }
          } else {
            printShellBox('🔑 API KEY', `API Key status: ${agent.hasApiKey() ? 'Connected' : 'Missing'}`, chalk.yellow);
          }
          promptUser();
          break;

        case '/persona':
          if (args[1]) {
            const valid: AgentPersona[] = ['Architect', 'Coder', 'ShieldGuardian', 'ASTCompiler'];
            const matched = valid.find(p => p.toLowerCase() === args[1].toLowerCase());
            if (matched) {
              agent.setPersona(matched);
              printShellBox('👤 PERSONA', `Active persona switched to: ${matched}`, chalk.green);
            } else {
              printShellBox('❌ PERSONA', `Unknown persona. Choose: ${valid.join(', ')}`, chalk.red);
            }
          } else {
            printShellBox('👤 PERSONA', `Current persona: ${agent.getPersona()}`, chalk.yellow);
          }
          promptUser();
          break;

        case '/ls':
          let fileTreeText = '';
          const walk = (d: string, indent = '  ') => {
            const items = fs.readdirSync(d);
            for (const item of items) {
              if (['node_modules', '.git', 'dist', 'build', '.next', '.sempatin_tracing.json', '.sempatin_config.json'].includes(item)) continue;
              const fp = path.join(d, item);
              if (fs.statSync(fp).isDirectory()) {
                fileTreeText += `${indent}📂 ${item}/\n`;
                walk(fp, indent + '  ');
              } else {
                fileTreeText += `${indent}📄 ${item}\n`;
              }
            }
          };
          walk(process.cwd());
          printShellBox('📁 PROJECT FILE STRUCTURE', fileTreeText.trim(), chalk.cyan);
          promptUser();
          break;

        case '/view':
          const target = args[1];
          if (!target) {
            printShellBox('❌ ERROR', 'Usage: /view <file_path>', chalk.red);
          } else {
            const fp = path.resolve(process.cwd(), target);
            if (fs.existsSync(fp)) {
              printShellBox(`📄 FILE: ${target}`, fs.readFileSync(fp, 'utf-8'), chalk.yellow);
            } else {
              printShellBox('❌ ERROR', `File not found: ${target}`, chalk.red);
            }
          }
          promptUser();
          break;

        case '/clear':
          printBanner();
          promptUser();
          break;

        case '/exit':
        case '/quit':
          printShellBox('👋 GOODBYE', 'Thank you for using sempatin-cli!', chalk.magenta);
          rl.close();
          process.exit(0);
          break;

        default:
          let actualPrompt = trimmed;
          const taskMap: Record<string, string> = {
            '1': 'Review dan Optimasi AST Code dengan linter',
            '2': 'Jalankan Autonomous Project Repair & AST Linting',
            '3': 'Eksekusi Pipeline 5-Agent Swarm untuk Fitur Lanjutan',
            '4': 'Buat Unit Test dan Validasi Build Proyek'
          };
          
          if (taskMap[trimmed]) {
            actualPrompt = taskMap[trimmed];
            printShellBox(`🕸️ LANGGRAPH ORCHESTRATOR`, `Selected Task: ${actualPrompt}\n\nTriggering local LangGraph StateGraph workflow...`, chalk.magenta);
            const graphRes = await agent.processPromptWithLangGraph(actualPrompt, (p) => console.log(chalk.gray(`  • ${p}`)));
            printShellBox(`🕸️ LANGGRAPH TASK LIST & RESULT`, graphRes, chalk.green);
          } else {
            printShellBox(`🤖 AI AGENT [${agent.getPersona()}]`, `Prompt: ${actualPrompt}\n\nThinking...`, chalk.magenta);
            let streamed = false;
            let outputBuffer = '';
            const result = await agent.processPrompt(actualPrompt, (chunk) => {
              streamed = true;
              process.stdout.write(chunk);
              outputBuffer += chunk;
            });
            if (!streamed && result) {
              outputBuffer = result;
              console.log(result);
            }
            printShellBox(`🤖 RESPONSE [${agent.getPersona()}]`, outputBuffer, chalk.green);
          }

          console.log();
          console.log(chalk.cyan('┌── [SUGESTI TASK BERIKUTNYA] ' + '─'.repeat(45) + '┐'));
          console.log(chalk.cyan('│ ') + chalk.yellow('[1]') + ' Review dan Optimasi AST Code dengan linter' + ' '.repeat(26) + chalk.cyan('│'));
          console.log(chalk.cyan('│ ') + chalk.yellow('[2]') + ' Jalankan Autonomous Project Repair & AST Linting' + ' '.repeat(19) + chalk.cyan('│'));
          console.log(chalk.cyan('│ ') + chalk.yellow('[3]') + ' Eksekusi Pipeline 5-Agent Swarm untuk Fitur Lanjutan' + ' '.repeat(16) + chalk.cyan('│'));
          console.log(chalk.cyan('│ ') + chalk.yellow('[4]') + ' Buat Unit Test dan Validasi Build Proyek' + ' '.repeat(27) + chalk.cyan('│'));
          console.log(chalk.cyan('└────────────────────────────────────────────────────────────────────────┘'));
          console.log(chalk.dim(' Ketik angka [1-4] untuk memilih task, atau masukkan prompt baru.\n'));
          promptUser();
          break;
      }
    });
  };

  promptUser();
}

function printHelpMenu() {
  const helpText = [
    'Core AI & Orchestrator:',
    '  /swarm <prompt>      Execute 5-agent swarm pipeline',
    '  /graph <prompt>      Execute LangGraph state graph workflow',
    '  /heal                Run autonomous project repair & AST lint',
    '',
    'Project & AST Tools:',
    '  /ls                  Display project file structure tree',
    '  /view <file>         Inspect source file contents',
    '  /heal                Autonomous project repair loop',
    '',
    'Inspection & Governance:',
    '  /trace               View sub-agent execution traces',
    '  /tasks               View task queue status',
    '  /doctor              Run system diagnostic & dependency check',
    '  /gate <on|off>       Toggle Approval Gate shield',
    '  /persona <name>      Switch agent persona',
    '  /key <api_key>       Configure Gemini API key session-wide',
    '  /clear               Clear terminal screen & banner',
    '  /exit                Exit CLI application'
  ].join('\n');

  printShellBox('📖 SEMPATIN-CLI COMMAND MENU', helpText, chalk.cyan);
}
