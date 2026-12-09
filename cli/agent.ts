import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { CliLinterRunner } from './linter.js';
import { ProjectLinterEngine } from '../src/lib/ProjectLinterEngine.js';
import { SempatinLangGraphOrchestrator } from './orchestrator.js';
import { SempatinAgenticSwarm } from './swarm.js';
import { CliContextPruner } from './contextPruner.js';

dotenv.config();

import { AgentPersona, PERSONA_SYSTEM_INSTRUCTIONS } from '../src/lib/agents/definitions.js';
export type { AgentPersona };
export { PERSONA_SYSTEM_INSTRUCTIONS };

export class CliAgentEngine {
  private ai: GoogleGenAI | null = null;
  private currentPersona: AgentPersona = 'Coder';
  private chatHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  private langGraphOrchestrator: SempatinLangGraphOrchestrator;
  private agenticSwarm: SempatinAgenticSwarm;

  constructor() {
    this.langGraphOrchestrator = new SempatinLangGraphOrchestrator();
    this.agenticSwarm = new SempatinAgenticSwarm();
    this.initAi();
  }

  public initAi(customKey?: string) {
    const apiKey = customKey || process.env.GEMINI_API_KEY;
    if (apiKey) {
      process.env.GEMINI_API_KEY = apiKey;
      this.ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build-cli'
          }
        }
      });
      this.langGraphOrchestrator.initAi(apiKey);
      this.agenticSwarm.initAi(apiKey);
      return true;
    }
    return false;
  }

  public processPromptWithLangGraph(userPrompt: string, onProgress?: (msg: string) => void): Promise<string> {
    return this.langGraphOrchestrator.runGraphOrchestrator(userPrompt, this.currentPersona, onProgress);
  }

  public processPromptWithSwarm(userPrompt: string, onProgress?: (msg: string) => void): Promise<string> {
    return this.agenticSwarm.executeSwarmPipeline(userPrompt, onProgress);
  }

  public pruneChatHistory(): number {
    const beforeCount = this.chatHistory.length;
    this.chatHistory = CliContextPruner.pruneHistory(this.chatHistory);
    return beforeCount - this.chatHistory.length;
  }

  public setPersona(persona: AgentPersona) {
    this.currentPersona = persona;
  }

  public getPersona(): AgentPersona {
    return this.currentPersona;
  }

  public hasApiKey(): boolean {
    return !!process.env.GEMINI_API_KEY && !!this.ai;
  }

  public async processPrompt(userPrompt: string, onChunk?: (text: string) => void): Promise<string> {
    if (!this.ai) {
      const msg = `⚠️ LLM Not Connected: Please connect an LLM in the terminal by setting your Gemini API key (run '/key <api_key>' or export GEMINI_API_KEY=...) or configuring your Llama.cpp connection (export LLAMA_CPP_URL=http://localhost:8080).`;
      if (onChunk) onChunk(msg);
      return msg;
    }

    // Include local codebase context overview
    const fileTreeSummary = this.getLocalCodebaseContext();
    const systemInstruction = `${PERSONA_SYSTEM_INSTRUCTIONS[this.currentPersona]}\n\nProject Directory Snapshot:\n${fileTreeSummary}`;

    try {
      this.chatHistory.push({
        role: 'user',
        parts: [{ text: userPrompt }]
      });

      const responseStream = await this.ai.models.generateContentStream({
        model: 'gemini-flash-latest',
        contents: [
          { role: 'user', parts: [{ text: systemInstruction }] },
          ...this.chatHistory
        ],
        config: {
          temperature: 0.7,
        }
      });

      let fullResponse = '';
      for await (const chunk of responseStream) {
        const text = chunk.text || '';
        fullResponse += text;
        if (onChunk) {
          onChunk(text);
        }
      }

      this.chatHistory.push({
        role: 'model',
        parts: [{ text: fullResponse }]
      });

      // Auto-extract any code blocks with file path targets and offer auto-write
      this.extractAndSaveCodeBlocks(fullResponse);

      return fullResponse;
    } catch (err: any) {
      return `❌ AI Error: ${err.message || err}`;
    }
  }

  public async autoRepairProject(onProgress?: (msg: string) => void): Promise<string> {
    if (!this.ai) {
      return `⚠️ Gemini API Key is missing. Run '/key YOUR_API_KEY' first.`;
    }

    onProgress?.('🔍 Running AST Linter scan to identify project issues...');
    const report = ProjectLinterEngine.scanProject(process.cwd());

    if (report.issuesCount.total === 0) {
      return `✨ Codebase is 100% clean! Health score: ${report.healthScore}/100. No repair required.`;
    }

    onProgress?.(`🚨 Identified ${report.issuesCount.total} issue(s) (${report.issuesCount.syntaxErrors} syntax, ${report.issuesCount.unusedImports} unused imports, ${report.issuesCount.circularDependencies} circular loops).`);

    // First auto-clean unused imports using Linter Engine
    if (report.issuesCount.unusedImports > 0) {
      onProgress?.('🛠️ Auto-cleaning unused imports...');
      for (const imp of report.unusedImports) {
        ProjectLinterEngine.fixUnusedImports(process.cwd(), imp.file, imp.symbol);
      }
    }

    // Re-scan after import cleanup
    const updatedReport = ProjectLinterEngine.scanProject(process.cwd());
    if (updatedReport.issuesCount.syntaxErrors === 0 && updatedReport.issuesCount.circularDependencies === 0) {
      return `🎉 Auto-repair completed! Unused imports cleaned. Final health score: ${updatedReport.healthScore}/100.`;
    }

    // Pass remaining syntax errors/circular loops to AI Agent for autonomous repair
    onProgress?.('🤖 Invoking AI Agent to repair complex syntax or circular dependency errors...');
    const prompt = `The project AST Linter reported the following issues that require fix:\n\n` +
      `Syntax Errors: ${JSON.stringify(updatedReport.syntaxErrors, null, 2)}\n\n` +
      `Circular Loops: ${JSON.stringify(updatedReport.circularDependencies, null, 2)}\n\n` +
      `Please provide the exact fixed file content for each broken file. Include '// filepath: relative/path/to/file.ts' at the top of each code block.`;

    const repairResult = await this.processPrompt(prompt, (chunk) => {
      // Stream response
    });

    return `\n🎉 Autonomous repair run finished! Current Health Score: ${ProjectLinterEngine.scanProject(process.cwd()).healthScore}/100.`;
  }

  private extractAndSaveCodeBlocks(response: string) {
    const codeBlockRegex = /```(?:typescript|ts|javascript|js|json|css|html)?\n(?:\/\/ filepath: ([^\n]+)\n)?([\s\S]*?)```/g;
    let match;
    while ((match = codeBlockRegex.exec(response)) !== null) {
      const filePathComment = match[1];
      const codeContent = match[2];

      if (filePathComment) {
        try {
          const targetPath = path.resolve(process.cwd(), filePathComment.trim());
          const dir = path.dirname(targetPath);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
          fs.writeFileSync(targetPath, codeContent, 'utf-8');
          console.log(`\n\x1b[32m✔ [CLI Auto-Write] Successfully updated target file: ${filePathComment.trim()}\x1b[0m`);
        } catch (err: any) {
          console.error(`\x1b[31m❌ [CLI Auto-Write] Failed writing to file ${filePathComment}: ${err.message}\x1b[0m`);
        }
      }
    }
  }

  private getLocalCodebaseContext(): string {
    try {
      const files: string[] = [];
      const traverse = (dir: string, depth = 0) => {
        if (depth > 3) return;
        const items = fs.readdirSync(dir);
        for (const item of items) {
          if (['node_modules', '.git', 'dist', 'build', '.next'].includes(item)) continue;
          const fullPath = path.join(dir, item);
          const relPath = path.relative(process.cwd(), fullPath).replace(/\\/g, '/');
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            traverse(fullPath, depth + 1);
          } else if (['.ts', '.tsx', '.js', '.jsx', '.json', '.md'].some(ext => item.endsWith(ext))) {
            files.push(relPath);
          }
        }
      };
      traverse(process.cwd());
      return files.slice(0, 30).join('\n') + (files.length > 30 ? `\n...and ${files.length - 30} more files` : '');
    } catch (e) {
      return 'Unable to scan directory context.';
    }
  }

  public clearHistory() {
    this.chatHistory = [];
  }
}
