import readline from 'readline';
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import { CliLinterRunner } from './linter.js';
import { CliAgentEngine, type AgentPersona } from './agent.js';
import { CliTracingManager } from './tracing.js';
import { CliTaskQueueManager } from './taskQueue.js';
import { CliApprovalGate } from './gate.js';
import { initializeCliEnvironment } from './init.js';

function printBanner(hasKey: boolean = true) {
  console.clear();
  console.log();
  console.log(chalk.magenta(chalk.bold('  ┌────────────────────────────────────────────────────────────────────────┐')));
  console.log(chalk.magenta(chalk.bold('  │')) + chalk.cyan(chalk.bold('  🚀 SEMPATIN CLI (sempatincli) — PROFESSIONAL AI AGENT ORCHESTRATOR      ')) + chalk.magenta(chalk.bold('│')));
  console.log(chalk.magenta(chalk.bold('  │')) + chalk.dim('  Autonomous 5-Agent Swarm, LangGraph StateGraph, AST Linter & Tracing    ') + chalk.magenta(chalk.bold('│')));
  console.log(chalk.magenta(chalk.bold('  └────────────────────────────────────────────────────────────────────────┘')));
  console.log();

  if (!hasKey) {
    console.log(chalk.bgBlue.white.bold(' ⚠️ LLM CONNECTION REQUIRED '));
    console.log(chalk.yellow(' Please connect an LLM in the terminal to activate AI agent execution:'));
    console.log(chalk.gray('   • Set Gemini API Key : ') + chalk.cyan('/key <your_gemini_api_key>') + chalk.gray(' or export GEMINI_API_KEY=...'));
    console.log(chalk.gray('   • Or configure Llama : ') + chalk.cyan('export LLAMA_CPP_URL=http://localhost:8080'));
    console.log();
  }

  console.log(chalk.dim(' Type ') + chalk.cyan('/help') + chalk.dim(' for commands or type any natural language prompt for the AI agent.\n'));
}

function printHelp() {
  console.log();
  console.log(chalk.cyan.bold('  ╭──────────────────────────────────────────────────────────────────────╮'));
  console.log(chalk.cyan.bold('  │                       SEMPATIN CLI COMMAND MENU                      │'));
  console.log(chalk.cyan.bold('  ╰──────────────────────────────────────────────────────────────────────╯'));
  console.log();
  console.log(chalk.bold('   Core AI & Orchestrator:'));
  console.log(`    ${chalk.green('/swarm <prompt>')}      Execute full 5-agent swarm (Architect ➔ Coder ➔ Security ➔ AST ➔ CDP)`);
  console.log(`    ${chalk.green('/graph <prompt>')}      Execute task via LangGraph State Graph workflow`);
  console.log(`    ${chalk.green('/repair')} or ${chalk.green('/heal')}   Run autonomous AI project self-repair and code correction loop`);
  console.log();
  console.log(chalk.bold('   Project & AST Tools:'));
  console.log(`    ${chalk.green('/init')}                Initialize local state machines & CLI configuration`);
  console.log(`    ${chalk.green('/scan')} or ${chalk.green('/lint')}     Run AST linter and project syntax health diagnostics`);
  console.log(`    ${chalk.green('/fix')}                 Auto-clean unused imports across all source files`);
  console.log(`    ${chalk.green('/ls')}                  Display interactive project file structure tree`);
  console.log(`    ${chalk.green('/view <file>')}         Inspect source file contents with syntax formatting`);
  console.log(`    ${chalk.green('/write <path> <code>')} Create or overwrite source file directly`);
  console.log();
  console.log(chalk.bold('   Inspection & Governance:'));
  console.log(`    ${chalk.green('/trace')}               View sub-agent execution traces and provenance timings`);
  console.log(`    ${chalk.green('/tasks')}               View active and completed agent task queue`);
  console.log(`    ${chalk.green('/gate <on|off>')}       Toggle Approval Gate shield for file modifications`);
  console.log(`    ${chalk.green('/prune')}               Prune prompt context history to optimize token usage`);
  console.log(`    ${chalk.green('/persona <name>')}      Switch agent persona (Architect, Coder, ShieldGuardian, ASTCompiler)`);
  console.log(`    ${chalk.green('/key <api_key>')}       Configure or update Gemini API key session-wide`);
  console.log(`    ${chalk.green('/clear')}               Clear terminal screen and redraw banner`);
  console.log(`    ${chalk.green('/exit')} or ${chalk.green('/quit')}     Exit CLI application`);
  console.log();
}

async function main() {
  const agent = new CliAgentEngine();
  printBanner(agent.hasApiKey());

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const promptUser = () => {
    const persona = agent.getPersona();
    const personaBadge = chalk.bgMagenta.white.bold(` ${persona} `);
    const gateStatus = CliApprovalGate.getGateEnabled() ? chalk.green('🛡️ Shielded') : chalk.yellow('⚡ Auto');
    
    rl.question(`\n${personaBadge} ${gateStatus} ${chalk.cyan('sempatincli >')} `, async (input) => {
      const trimmed = input.trim();

      if (!trimmed) {
        promptUser();
        return;
      }

      const args = trimmed.split(' ');
      const command = args[0].toLowerCase();

      switch (command) {
        case '/help':
          printHelp();
          promptUser();
          break;

        case '/init':
          await initializeCliEnvironment();
          promptUser();
          break;

        case '/swarm':
          const swarmPrompt = args.slice(1).join(' ');
          if (!swarmPrompt) {
            console.log(chalk.red('❌ Please provide a prompt for Swarm, e.g. /swarm Build a responsive Navbar component in src/components/Navbar.tsx'));
          } else {
            console.log();
            console.log(chalk.magenta.bold('🐝 Executing 5-SubAgent Swarm Pipeline...'));
            console.log();
            const swarmResult = await agent.processPromptWithSwarm(swarmPrompt, (progress) => {
              console.log(chalk.gray(`  • ${progress}`));
            });
            console.log();
            console.log(chalk.green(swarmResult));
            console.log();
          }
          promptUser();
          break;

        case '/graph':
          const graphPrompt = args.slice(1).join(' ');
          if (!graphPrompt) {
            console.log(chalk.red('❌ Please provide a prompt for LangGraph, e.g. /graph Refactor App.tsx state management'));
          } else {
            console.log();
            console.log(chalk.magenta.bold('🕸️ Executing LangGraph State Graph Workflow...'));
            console.log();
            const graphResult = await agent.processPromptWithLangGraph(graphPrompt, (progress) => {
              console.log(chalk.gray(`  • ${progress}`));
            });
            console.log();
            console.log(chalk.green(graphResult));
            console.log();
          }
          promptUser();
          break;

        case '/trace':
          console.log();
          console.log(CliTracingManager.formatTraceSummary());
          console.log();
          promptUser();
          break;

        case '/tasks':
          console.log();
          console.log(CliTaskQueueManager.formatTaskQueue());
          console.log();
          promptUser();
          break;

        case '/gate':
          if (args[1]) {
            const mode = args[1].toLowerCase();
            if (mode === 'on' || mode === 'enable' || mode === 'true') {
              CliApprovalGate.setGateEnabled(true);
              console.log(chalk.green('✔ Approval Gate Shield ENABLED. User confirmation required before disk writes.'));
            } else if (mode === 'off' || mode === 'disable' || mode === 'false') {
              CliApprovalGate.setGateEnabled(false);
              console.log(chalk.yellow('⚠️ Approval Gate Shield DISABLED. Auto-write enabled.'));
            } else {
              console.log(chalk.red('❌ Usage: /gate on  OR  /gate off'));
            }
          } else {
            console.log(chalk.cyan(`Approval Gate status: ${CliApprovalGate.getGateEnabled() ? 'ENABLED (Shielded)' : 'DISABLED (Auto-write)'}`));
          }
          promptUser();
          break;

        case '/prune':
          agent.pruneChatHistory();
          console.log(chalk.green('✔ Context Pruner executed. Cleaned duplicate history records.'));
          promptUser();
          break;

        case '/repair':
        case '/heal':
          console.log();
          console.log(chalk.magenta.bold('🛠️ Starting Autonomous AI Project Repair Loop...'));
          console.log();
          const msg = await agent.autoRepairProject((progress) => {
            console.log(chalk.gray(`  • ${progress}`));
          });
          console.log();
          console.log(chalk.green.bold(msg));
          console.log();
          promptUser();
          break;

        case '/scan':
        case '/lint':
          CliLinterRunner.runScan(process.cwd());
          promptUser();
          break;

        case '/fix':
          CliLinterRunner.fixAllUnusedImports(process.cwd());
          promptUser();
          break;

        case '/key':
          if (args[1]) {
            const key = args[1].trim();
            const ok = agent.initAi(key);
            if (ok) {
              console.log(chalk.green('✔ Gemini API Key set successfully! Agent active.'));
            } else {
              console.log(chalk.red('❌ Failed setting API key.'));
            }
          } else {
            console.log(chalk.yellow(`API Key status: ${agent.hasApiKey() ? 'Connected' : 'Missing'}`));
          }
          promptUser();
          break;

        case '/write':
          if (args.length >= 3) {
            const filePath = args[1];
            const content = args.slice(2).join(' ');
            try {
              const absPath = path.resolve(process.cwd(), filePath);
              const dir = path.dirname(absPath);
              if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
              }
              fs.writeFileSync(absPath, content, 'utf-8');
              console.log(chalk.green(`✔ File created/written: ${filePath}`));
            } catch (e: any) {
              console.log(chalk.red(`❌ Write failed: ${e.message}`));
            }
          } else {
            console.log(chalk.red('❌ Usage: /write <relative_file_path> <file_content>'));
          }
          promptUser();
          break;

        case '/persona':
          if (args[1]) {
            const validPersonas: AgentPersona[] = ['Architect', 'Coder', 'ShieldGuardian', 'ASTCompiler', 'CDPPlayback'];
            const matched = validPersonas.find(p => p.toLowerCase() === args[1].toLowerCase());
            if (matched) {
              agent.setPersona(matched);
              console.log(chalk.green(`✔ Active persona switched to: `) + chalk.bold(matched));
            } else {
              console.log(chalk.red(`❌ Unknown persona. Choose from: ${validPersonas.join(', ')}`));
            }
          } else {
            console.log(chalk.yellow(`Current persona: ${agent.getPersona()}`));
          }
          promptUser();
          break;

        case '/ls':
          console.log();
          console.log(chalk.cyan.bold('📁 PROJECT FILE STRUCTURE:'));
          const listFiles = (dir: string, indent = '  ') => {
            const items = fs.readdirSync(dir);
            for (const item of items) {
              if (['node_modules', '.git', 'dist', 'build', '.next', '.sempatin_tracing.json', '.sempatin_config.json'].includes(item)) continue;
              const fullPath = path.join(dir, item);
              const stat = fs.statSync(fullPath);
              if (stat.isDirectory()) {
                console.log(`${indent}${chalk.blue.bold('📂 ' + item + '/')}`);
                listFiles(fullPath, indent + '  ');
              } else {
                console.log(`${indent}${chalk.gray('📄 ' + item)}`);
              }
            }
          };
          listFiles(process.cwd());
          console.log();
          promptUser();
          break;

        case '/view':
          const targetFile = args[1];
          if (!targetFile) {
            console.log(chalk.red('❌ Please specify a relative file path, e.g. /view src/App.tsx'));
          } else {
            const fullPath = path.resolve(process.cwd(), targetFile);
            if (fs.existsSync(fullPath) && !fs.statSync(fullPath).isDirectory()) {
              const content = fs.readFileSync(fullPath, 'utf-8');
              console.log();
              console.log(chalk.yellow(`┌── ${targetFile} ──────────────────────────────────────┐`));
              console.log(content);
              console.log(chalk.yellow(`└────────────────────────────────────────────────────────┘`));
              console.log();
            } else {
              console.log(chalk.red(`❌ File not found: ${targetFile}`));
            }
          }
          promptUser();
          break;

        case '/clear':
          printBanner(agent.hasApiKey());
          promptUser();
          break;

        case '/exit':
        case '/quit':
          console.log();
          console.log(chalk.magenta.bold('👋 Goodbye! Thank you for using Sempatin CLI.'));
          console.log();
          rl.close();
          process.exit(0);
          break;

        default:
          // Natural language AI prompt
          console.log();
          console.log(chalk.magenta.bold(`🤖 [${agent.getPersona()}] Thinking...`));
          console.log();
          let hasStreamed = false;
          const result = await agent.processPrompt(trimmed, (chunk) => {
            hasStreamed = true;
            process.stdout.write(chunk);
          });
          if (!hasStreamed && result) {
            console.log(result);
          }
          console.log('\n');
          promptUser();
          break;
      }
    });
  };

  promptUser();
}

main();

