import { StateGraph, START, END, Annotation } from '@langchain/langgraph';
import { GoogleGenAI } from '@google/genai';
import { ProjectLinterEngine } from '../src/lib/ProjectLinterEngine.js';
import { AgentPersona, PERSONA_SYSTEM_INSTRUCTIONS } from '../src/lib/agents/definitions.js';
import fs from 'fs';
import path from 'path';

// Define the LangGraph State Schema using Annotation.Root
export const AgentStateAnnotation = Annotation.Root({
  userPrompt: Annotation<string>(),
  persona: Annotation<string>(),
  linterReport: Annotation<any>(),
  architectPlan: Annotation<string>(),
  coderOutput: Annotation<string>(),
  guardianAudit: Annotation<string>(),
  finalResponse: Annotation<string>(),
  iterationCount: Annotation<number>(),
  isClean: Annotation<boolean>()
});

export type AgentState = typeof AgentStateAnnotation.State;

export class SempatinLangGraphOrchestrator {
  private ai: GoogleGenAI | null = null;
  private graph: any;

  constructor() {
    this.initAi();
    this.buildGraph();
  }

  public initAi(customKey?: string) {
    const apiKey = customKey || process.env.GEMINI_API_KEY;
    if (apiKey) {
      process.env.GEMINI_API_KEY = apiKey;
      this.ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build-cli-langgraph'
          }
        }
      });
      return true;
    }
    return false;
  }

  private buildGraph() {
    const workflow = new StateGraph(AgentStateAnnotation)
      // 1. AST Linter Node
      .addNode('linterNode', async (state: AgentState) => {
        const report = ProjectLinterEngine.scanProject(process.cwd());
        const isClean = report.issuesCount.total === 0;
        return {
          linterReport: report,
          isClean
        };
      })
      // 2. Architect Strategy & Planning Node
      .addNode('architectNode', async (state: AgentState) => {
        if (!this.ai) {
          return { architectPlan: 'No API Key provided.' };
        }
        const issuesSummary = state.linterReport
          ? `Health Score: ${state.linterReport.healthScore}/100. Issues: ${state.linterReport.issuesCount.total}`
          : 'Linter not run';

        const prompt = `System Architect Node: User Request: "${state.userPrompt}". Current Persona: ${state.persona}. Linter State: ${issuesSummary}. Directives: Formulate a concise code implementation plan.`;

        try {
          const res = await this.ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
          });
          return { architectPlan: res.text || '' };
        } catch (e: any) {
          return { architectPlan: `Architect Node error: ${e.message}` };
        }
      })
      // 3. Coder Implementation Node
      .addNode('coderNode', async (state: AgentState) => {
        if (!this.ai) {
          return { coderOutput: 'No API Key provided.' };
        }
        const prompt = `Coder Node (Persona: ${state.persona}):\nPlan: ${state.architectPlan}\nUser Prompt: ${state.userPrompt}\nIf writing or modifying code, output file code blocks with '// filepath: relative/path/filename.ts' at the top of each code block.`;

        try {
          const res = await this.ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
          });
          const output = res.text || '';
          this.extractAndSaveCodeBlocks(output);
          return {
            coderOutput: output,
            iterationCount: (state.iterationCount || 0) + 1
          };
        } catch (e: any) {
          return { coderOutput: `Coder Node error: ${e.message}` };
        }
      })
      // 4. ShieldGuardian Quality & Audit Node
      .addNode('guardianNode', async (state: AgentState) => {
        const postReport = ProjectLinterEngine.scanProject(process.cwd());
        const auditMessage = `Guardian Audit: Post-code health score: ${postReport.healthScore}/100. Issues remaining: ${postReport.issuesCount.total}`;
        
        return {
          guardianAudit: auditMessage,
          linterReport: postReport,
          isClean: postReport.issuesCount.total === 0,
          finalResponse: `${state.coderOutput}\n\n🛡️ [LangGraph Orchestrator Audit]: ${auditMessage}`
        };
      })
      // Define Graph Connections & Transitions
      .addEdge(START, 'linterNode')
      .addEdge('linterNode', 'architectNode')
      .addEdge('architectNode', 'coderNode')
      .addEdge('coderNode', 'guardianNode')
      .addConditionalEdges('guardianNode', (state: AgentState) => {
        if (!state.isClean && (state.iterationCount || 0) < 2) {
          return 'coderNode'; // Self-correction loop via LangGraph!
        }
        return END;
      });

    this.graph = workflow.compile();
  }

  public async runGraphOrchestrator(
    userPrompt: string,
    persona: string = 'Coder',
    onProgress?: (step: string) => void
  ): Promise<string> {
    if (!this.ai) {
      return `⚠️ Gemini API Key is missing. Set GEMINI_API_KEY or use '/key <KEY>'.`;
    }

    onProgress?.('🕸️ [LangGraph] Initializing State Graph workflow execution...');

    const initialState: Partial<AgentState> = {
      userPrompt,
      persona,
      iterationCount: 0,
      isClean: false
    };

    try {
      onProgress?.('🕸️ [LangGraph Step 1/4] Executing linterNode...');
      const result = await this.graph.invoke(initialState);
      onProgress?.('🕸️ [LangGraph Step 4/4] Finalizing State Graph workflow...');
      return result.finalResponse || result.coderOutput || 'LangGraph execution finished.';
    } catch (err: any) {
      return `❌ LangGraph Orchestrator Error: ${err.message}`;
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
          console.log(`\n\x1b[32m✔ [LangGraph Exec] Auto-wrote to file: ${filePathComment.trim()}\x1b[0m`);
        } catch (err: any) {
          console.error(`\x1b[31m❌ [LangGraph Exec] Error writing to file ${filePathComment}: ${err.message}\x1b[0m`);
        }
      }
    }
  }
}
