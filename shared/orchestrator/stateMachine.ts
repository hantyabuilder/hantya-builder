import { StateGraph, START, END, Annotation } from '@langchain/langgraph';
import { GoogleGenAI } from '@google/genai';
import { ProjectLinterEngine } from './linter.js';
import { AgentPersona, PERSONA_SYSTEM_INSTRUCTIONS } from './definitions.js';
import fs from 'fs';
import path from 'path';

export const AgentStateAnnotation = Annotation.Root({
  taskName: Annotation<string>(),
  userPrompt: Annotation<string>(),
  persona: Annotation<string>(),
  workflowType: Annotation<'code_generation' | 'refactor' | 'self_healing'>(),
  linterReport: Annotation<any>(),
  architectPlan: Annotation<string>(),
  coderOutput: Annotation<string>(),
  guardianAudit: Annotation<string>(),
  finalResult: Annotation<string>(),
  iterationCount: Annotation<number>(),
  isClean: Annotation<boolean>()
});

export type AgentState = typeof AgentStateAnnotation.State;

export class SharedAgentOrchestrator {
  private ai: GoogleGenAI | null = null;
  private codeGenGraph: any;
  private refactorGraph: any;
  private selfHealingGraph: any;

  constructor(apiKey?: string) {
    this.initAi(apiKey);
    this.buildGraphs();
  }

  public initAi(customKey?: string): boolean {
    const key = customKey || process.env.GEMINI_API_KEY;
    if (key) {
      if (typeof process !== 'undefined' && process.env) {
        process.env.GEMINI_API_KEY = key;
      }
      this.ai = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'sempatin-shared-orchestrator'
          }
        }
      });
      return true;
    }
    return false;
  }

  private buildGraphs() {
    // 1. Code Generation Graph
    const codeGenWorkflow = new StateGraph(AgentStateAnnotation)
      .addNode('astScanNode', async (state: AgentState) => {
        const report = ProjectLinterEngine.scanProject(process.cwd());
        return { linterReport: report, isClean: report.issuesCount.total === 0 };
      })
      .addNode('architectPlanNode', async (state: AgentState) => {
        if (!this.ai) return { architectPlan: 'Missing Gemini API Key' };
        const prompt = `[Architect State Node] Plan implementation for prompt: "${state.userPrompt}". Current health: ${state.linterReport?.healthScore || 100}/100. Provide concise structure.`;
        try {
          const res = await this.ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
          });
          return { architectPlan: res.text || '' };
        } catch (e: any) {
          return { architectPlan: `Error: ${e.message}` };
        }
      })
      .addNode('coderExecuteNode', async (state: AgentState) => {
        if (!this.ai) return { coderOutput: 'Missing Gemini API Key' };
        const prompt = `[Coder State Node] Plan: ${state.architectPlan}\nRequest: ${state.userPrompt}\nFormat outputs with '// filepath: relative/path/file.ts' in code blocks.`;
        try {
          const res = await this.ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
          });
          const output = res.text || '';
          this.extractAndSaveCodeBlocks(output);
          return { coderOutput: output, iterationCount: (state.iterationCount || 0) + 1 };
        } catch (e: any) {
          return { coderOutput: `Error: ${e.message}` };
        }
      })
      .addNode('guardianAuditNode', async (state: AgentState) => {
        const postReport = ProjectLinterEngine.scanProject(process.cwd());
        const isClean = postReport.issuesCount.total === 0;
        return {
          linterReport: postReport,
          isClean,
          finalResult: `${state.coderOutput}\n\n🛡️ [Shared LangGraph Audit]: Score ${postReport.healthScore}/100, Issues: ${postReport.issuesCount.total}`
        };
      })
      .addEdge(START, 'astScanNode')
      .addEdge('astScanNode', 'architectPlanNode')
      .addEdge('architectPlanNode', 'coderExecuteNode')
      .addEdge('coderExecuteNode', 'guardianAuditNode')
      .addConditionalEdges('guardianAuditNode', (state: AgentState) => {
        if (!state.isClean && (state.iterationCount || 0) < 2) {
          return 'coderExecuteNode';
        }
        return END;
      });

    this.codeGenGraph = codeGenWorkflow.compile();

    // 2. Refactor Graph
    const refactorWorkflow = new StateGraph(AgentStateAnnotation)
      .addNode('scanCodeSmells', async (state: AgentState) => {
        const report = ProjectLinterEngine.scanProject(process.cwd());
        return { linterReport: report };
      })
      .addNode('refactorPlan', async (state: AgentState) => {
        if (!this.ai) return { architectPlan: 'No API Key' };
        const res = await this.ai.models.generateContent({
          model: 'gemini-flash-latest',
          contents: [{ role: 'user', parts: [{ text: `Refactor strategy for: ${state.userPrompt}` }] }]
        });
        return { architectPlan: res.text || '' };
      })
      .addNode('applyRefactor', async (state: AgentState) => {
        if (!this.ai) return { coderOutput: 'No API Key' };
        const res = await this.ai.models.generateContent({
          model: 'gemini-flash-latest',
          contents: [{ role: 'user', parts: [{ text: `Apply refactor plan:\n${state.architectPlan}\nOutput code blocks with '// filepath: relative/path/to/file.ts'.` }] }]
        });
        const text = res.text || '';
        this.extractAndSaveCodeBlocks(text);
        return { coderOutput: text, finalResult: text };
      })
      .addEdge(START, 'scanCodeSmells')
      .addEdge('scanCodeSmells', 'refactorPlan')
      .addEdge('refactorPlan', 'applyRefactor')
      .addEdge('applyRefactor', END);

    this.refactorGraph = refactorWorkflow.compile();

    // 3. Self-Healing Graph
    const selfHealingWorkflow = new StateGraph(AgentStateAnnotation)
      .addNode('detectIssues', async (state: AgentState) => {
        const report = ProjectLinterEngine.scanProject(process.cwd());
        if (report.issuesCount.unusedImports > 0) {
          for (const imp of report.unusedImports) {
            ProjectLinterEngine.fixUnusedImports(process.cwd(), imp.file, imp.symbol);
          }
        }
        const cleanReport = ProjectLinterEngine.scanProject(process.cwd());
        return { linterReport: cleanReport, isClean: cleanReport.issuesCount.total === 0 };
      })
      .addNode('patchBrokenFiles', async (state: AgentState) => {
        if (state.isClean || !this.ai) {
          return { finalResult: 'Codebase already 100% clean.' };
        }
        const prompt = `Repair AST syntax errors:\n${JSON.stringify(state.linterReport.syntaxErrors, null, 2)}\nProvide corrected code blocks with '// filepath: path/file.ts'.`;
        const res = await this.ai.models.generateContent({
          model: 'gemini-flash-latest',
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        });
        const text = res.text || '';
        this.extractAndSaveCodeBlocks(text);
        const postReport = ProjectLinterEngine.scanProject(process.cwd());
        return { finalResult: `Self-healing completed. New Health Score: ${postReport.healthScore}/100` };
      })
      .addEdge(START, 'detectIssues')
      .addEdge('detectIssues', 'patchBrokenFiles')
      .addEdge('patchBrokenFiles', END);

    this.selfHealingGraph = selfHealingWorkflow.compile();
  }

  public async runWorkflow(
    workflowType: 'code_generation' | 'refactor' | 'self_healing',
    userPrompt: string,
    persona: string = 'Coder',
    onProgress?: (msg: string) => void
  ): Promise<string> {
    if (!this.ai) {
      return `⚠️ Gemini API Key is missing. Please set GEMINI_API_KEY environment variable.`;
    }

    onProgress?.(`⚙️ [Shared Orchestrator] Executing workflow: ${workflowType} with persona ${persona}...`);

    const initialState: Partial<AgentState> = {
      taskName: `SHARED-${workflowType.toUpperCase()}`,
      userPrompt,
      persona,
      workflowType,
      iterationCount: 0,
      isClean: false
    };

    let targetGraph = this.codeGenGraph;
    if (workflowType === 'refactor') targetGraph = this.refactorGraph;
    if (workflowType === 'self_healing') targetGraph = this.selfHealingGraph;

    try {
      const res = await targetGraph.invoke(initialState);
      return res.finalResult || res.coderOutput || 'Workflow execution completed successfully.';
    } catch (e: any) {
      return `❌ Shared Orchestrator Error: ${e.message}`;
    }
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
          console.log(`\n\x1b[32m✔ [Shared Orchestrator] Auto-wrote file: ${filePathComment.trim()}\x1b[0m`);
        } catch (err: any) {
          console.error(`\x1b[31m❌ [Shared Orchestrator] Error writing file ${filePathComment}: ${err.message}\x1b[0m`);
        }
      }
    }
  }
}
