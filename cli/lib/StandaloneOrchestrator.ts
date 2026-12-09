import { LangGraphStateMachine } from './LangGraphStateMachine.js';
import { SempatinAgenticSwarm } from '../swarm.js';
import { CliTracingManager } from '../tracing.js';
import { CliTaskQueueManager } from '../taskQueue.js';
import { CliApprovalGate } from '../gate.js';
import { CliContextPruner } from '../contextPruner.js';
import { ProjectLinterEngine } from '../../src/lib/ProjectLinterEngine.js';

export class StandaloneOrchestrator {
  private langGraphMachine: LangGraphStateMachine;
  private swarmEngine: SempatinAgenticSwarm;

  constructor(apiKey?: string) {
    this.langGraphMachine = new LangGraphStateMachine(apiKey);
    this.swarmEngine = new SempatinAgenticSwarm();
    if (apiKey) {
      this.swarmEngine.initAi(apiKey);
    }
  }

  public initKey(apiKey: string): boolean {
    const okLangGraph = this.langGraphMachine.initAi(apiKey);
    const okSwarm = this.swarmEngine.initAi(apiKey);
    return okLangGraph && okSwarm;
  }

  public runLangGraphWorkflow(
    workflowType: 'code_generation' | 'refactor' | 'self_healing',
    prompt: string,
    persona: string = 'Coder',
    onProgress?: (msg: string) => void
  ) {
    return this.langGraphMachine.runStateMachine(workflowType, prompt, persona, onProgress);
  }

  public runSwarmPipeline(prompt: string, onProgress?: (msg: string) => void) {
    return this.swarmEngine.executeSwarmPipeline(prompt, onProgress);
  }

  public autoHealProject(onProgress?: (msg: string) => void) {
    return this.langGraphMachine.runStateMachine('self_healing', 'Auto heal codebase', 'ASTCompiler', onProgress);
  }

  public getCodeHealthReport() {
    return ProjectLinterEngine.scanProject(process.cwd());
  }

  public getTraces() {
    return CliTracingManager.getTraces();
  }

  public getTaskQueue() {
    return CliTaskQueueManager.getTasks();
  }

  public setApprovalGate(enabled: boolean) {
    CliApprovalGate.setGateEnabled(enabled);
  }

  public pruneContext(history: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>) {
    return CliContextPruner.pruneHistory(history);
  }
}
