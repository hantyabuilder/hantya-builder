import { SharedAgentOrchestrator, AgentPersona, PERSONA_SYSTEM_INSTRUCTIONS, ProjectLinterEngine } from '../../shared/orchestrator/index.js';

export class LangGraphStateMachine {
  private sharedOrchestrator: SharedAgentOrchestrator;

  constructor(apiKey?: string) {
    this.sharedOrchestrator = new SharedAgentOrchestrator(apiKey);
  }

  public initAi(customKey?: string): boolean {
    return this.sharedOrchestrator.initAi(customKey);
  }

  public async runStateMachine(
    workflowType: 'code_generation' | 'refactor' | 'self_healing',
    userPrompt: string,
    persona: string = 'Coder',
    onProgress?: (msg: string) => void
  ): Promise<string> {
    return this.sharedOrchestrator.runWorkflow(workflowType, userPrompt, persona, onProgress);
  }
}

