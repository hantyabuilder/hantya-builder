export interface EnvVar {
  key: string;
  value: string;
}

export type AIProvider = 'gemini' | 'llamacpp' | 'openai' | 'anthropic' | 'custom';

export interface GroundingSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface DeepResearchStep {
  id: string;
  stepName: string;
  query?: string;
  status: 'pending' | 'searching' | 'analyzing' | 'completed';
  findingsCount?: number;
  sources?: GroundingSource[];
  timestamp: number;
}

export interface DeepResearchReport {
  id: string;
  topic: string;
  summary: string;
  steps: DeepResearchStep[];
  sources: GroundingSource[];
  reportContent: string;
  createdAt: number;
}

export interface ArtifactVersion {
  id: string;
  code: string;
  timestamp: number;
  label: string;
  type?: 'initial' | 'batch_refactor' | 'single_refactor' | 'manual_edit' | 'rollback' | 'snapshot';
  changesSummary?: string;
  linesCount?: number;
}

export interface CodeArtifact {
  id: string;
  filename: string;
  language: string;
  code: string;
  previousCode?: string;
  refactorNote?: string;
  lastRefactorTimestamp?: number;
  versions?: ArtifactVersion[];
  isBranch?: boolean;
  branchName?: string;
  parentArtifactId?: string;
}

export interface CodeVariation {
  id: string;
  title: string;
  description: string;
  artifacts: CodeArtifact[];
  rawContent: string;
}

export interface TraceStep {
  id: string;
  agentName: string;
  agentRole: 'primary' | 'secondary' | 'critic' | 'tool';
  timestamp: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  thought: string;
  action?: string;
  details?: string;
  toolCalls?: {
    name: string;
    args: any;
    result?: any;
  }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  provider?: AIProvider;
  model?: string;
  thinkingProcess?: string[];
  groundingUrls?: GroundingSource[];
  artifacts?: CodeArtifact[];
  variations?: CodeVariation[];
  selectedVariationIndex?: number;
  imageAttachment?: string;
  status?: 'sending' | 'done' | 'error';
  errorMessage?: string;
  latencyMs?: number;
  executionTrace?: TraceStep[];
  tokensUsage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  reaction?: 'upvote' | 'downvote' | null;
  bookmarked?: boolean;
  isPinned?: boolean;
  sourceContext?: {
    type: 'artifact' | 'document';
    id: string;
    label: string;
    snippet?: string;
  }[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  provider: AIProvider;
  model: string;
  systemPrompt: string;
  pinned?: boolean;
  folderId?: string | null;
}

export interface AgentPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  provider: AIProvider;
  model: string;
  systemPrompt: string;
  samplePrompt: string;
  category: 'coding' | 'reasoning' | 'creative' | 'local-llamacpp' | 'indonesian' | 'custom';
  temperature?: number;
}

export interface PromptTemplate {
  id: string;
  title: string;
  description: string;
  category: 'coding' | 'design' | 'refactoring' | 'database' | 'writing' | 'indonesian' | 'data' | 'custom' | string;
  systemPrompt: string;
  samplePrompt?: string;
  tags?: string[];
  isCustom?: boolean;
  createdAt?: number;
}

export interface LlamaCppModelInfo {
  id: string;
  object?: string;
  owned_by?: string;
}

export interface LlamaCppStatus {
  online: boolean;
  baseUrl: string;
  models: LlamaCppModelInfo[];
  version?: string;
  error?: string;
}

export interface ModelConfig {
  temperature: number;
  topP: number;
  maxTokens: number;
  thinkingLevel: 'LOW' | 'HIGH' | 'MINIMAL';
  googleSearch: boolean;
}

export interface CustomProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ChatFolder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: number;
  isOpen?: boolean;
}

export interface AgentConflict {
  id: string;
  file: string;
  agentA: string;
  agentB: string;
  contentA: string;
  contentB: string;
  resolvedContent?: string;
  status: 'pending' | 'resolved';
}

export interface WorkspaceTheme {
  id: string;
  name: string;
  colors: {
    background: string;
    foreground: string;
    border: string;
    accent: string;
    accentForeground: string;
    terminalBg: string;
    terminalFg: string;
    terminalCursor: string;
    artifactBg: string;
    artifactHeader: string;
  };
  isCustom?: boolean;
}

export interface CodeReviewSuggestion {
  id: string;
  type: 'architecture' | 'security' | 'readability';
  comment: string;
  originalCode?: string;
  suggestedCode?: string;
  status?: 'pending' | 'accepted' | 'rejected';
}

export interface CodeReview {
  filePath: string;
  readability: string[];
  technicalDebt: string[];
  architecture: string[];
  security: string[];
  suggestions: CodeReviewSuggestion[];
  summary: string;
  score: number;
  timestamp: number;
}

export interface LintIssue {
  line: number;
  message: string;
  severity: 'error' | 'warning';
  fix?: string;
  type: 'syntax' | 'dependency' | 'logic';
}

export interface LintResult {
  filePath: string;
  errors: LintIssue[];
  summary: string;
  timestamp: number;
}

export interface DeploymentLog {
  message: string;
  status: 'info' | 'success' | 'error';
  timestamp: number;
}

export interface DeploymentSession {
  id: string;
  environment: 'staging' | 'production';
  status: 'idle' | 'building' | 'deploying' | 'completed' | 'failed';
  logs: DeploymentLog[];
  startTime?: number;
}

export interface SubAgentStep {
  agentId: string;
  agentName: string;
  role: string;
  action: string;
  status: 'success' | 'warning' | 'in_progress' | 'failed';
  durationMs: number;
  timestamp: number;
  details?: string;
  inputSnippet?: string;
  outputSnippet?: string;
}

export interface TracingRecord {
  tracingId: string;
  filename: string;
  timestamp: number;
  timeString: string;
  summary: string;
  initiatorRole: string;
  agentChain: SubAgentStep[];
  linesChanged?: number;
  diffPreview?: string;
  status?: 'completed' | 'in_progress' | 'verified';
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'blocked';

export interface SubTask {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  targetArtifactFilename?: string; // Links task directly to a code artifact (e.g., App.tsx)
  createdAt: number;
  completedAt?: number;
  assignedRole?: string; // e.g. 'frontend' | 'backend' | 'database' | 'qa'
}

export interface ProjectMilestone {
  id: string;
  sessionId?: string;
  title: string;
  description: string;
  targetDate?: string;
  subTasks: SubTask[];
  status: 'active' | 'completed' | 'archived';
  isPinned?: boolean; // When pinned, kept in high-priority AI context window
  tokenEstimate?: number;
  createdAt: number;
  updatedAt: number;
}

export interface AISuggestionItem {
  id: string;
  label: string;
  prompt: string;
  category?: 'architecture' | 'testing' | 'refactor' | 'security' | 'feature' | 'optimization';
  iconType?: string;
  reasoning?: string;
  priority?: TaskPriority;
  assignedRole?: string;
  targetArtifact?: string;
  estimatedEffort?: 'quick_fix' | 'standard' | 'deep_refactor';
  codeActionType?: 'optimize_component' | 'add_documentation' | 'extract_subcomponent' | 'add_types' | 'secure_input' | 'add_unit_test' | 'refactor';
  granularActionLabel?: string;
}

export interface AgenticSprintPlan {
  milestoneTitle: string;
  milestoneDescription: string;
  rationale: string;
  subTasks: {
    title: string;
    description: string;
    priority: TaskPriority;
    assignedRole: string;
    targetArtifactFilename?: string;
    promptToExecute: string;
  }[];
}

// Document Knowledge Base (RAG) Types
export interface DocumentChunk {
  id: string;
  text: string;
  tokensEstimate?: number;
  chunkIndex: number;
}

export interface KnowledgeDocument {
  id: string;
  filename: string;
  fileType: 'pdf' | 'markdown' | 'txt' | 'json';
  sizeBytes: number;
  content: string;
  chunks: DocumentChunk[];
  uploadedAt: number;
  isActive: boolean;
  tags?: string[];
  description?: string;
}

// Visual Agent Topology Types
export type AgentRoleType = 'primary' | 'critic' | 'reviewer' | 'researcher' | 'security' | 'architect' | 'accessibility' | 'custom';

export interface AgentTopologyNode {
  id: string;
  name: string;
  role: AgentRoleType;
  model: string;
  temperature: number;
  systemPrompt: string;
  position: { x: number; y: number };
  status?: 'idle' | 'running' | 'evaluating' | 'completed' | 'error';
  color: string;
  outputSnippet?: string;
  score?: number;
}

export type DataFlowType = 'evaluation' | 'review_refine' | 'security_audit' | 'knowledge_rag' | 'pipeline_next';

export interface AgentTopologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  dataFlowType: DataFlowType;
  condition?: string;
}

export interface MultiAgentPipelineResult {
  nodeId: string;
  nodeName: string;
  role: AgentRoleType;
  output: string;
  score?: number;
  durationMs: number;
  passed?: boolean;
  feedback?: string;
}

// Real-Time Collaborative Workspace Types
export interface CollabUser {
  id: string;
  name: string;
  email?: string;
  avatarColor: string;
  joinedAt: number;
  lastActive: number;
  isHost?: boolean;
}

export interface CollabSessionInfo {
  token: string;
  sessionId: string;
  session: ChatSession;
  createdAt: number;
  updatedAt: number;
  hostId: string;
  collaborators: CollabUser[];
  activeUsersCount: number;
  shareUrl: string;
  isReadOnly?: boolean;
}

export interface CollabSyncEvent {
  type: 'workspace_update' | 'collaborators_updated' | 'user_joined' | 'user_left' | 'ping';
  token: string;
  senderId?: string;
  senderName?: string;
  session?: ChatSession;
  collaborators?: CollabUser[];
  eventType?: 'chat_message' | 'system_prompt' | 'model_change' | 'title_change' | 'session_reset';
  timestamp: number;
}

// Batch Refactor Agent Types
export type RefactorPresetCategory = 'security' | 'style' | 'performance' | 'typescript' | 'custom';

export interface BatchRefactorFileItem {
  filename: string;
  originalCode: string;
  language?: string;
}

export interface RefactoredFileResult {
  filename: string;
  originalCode: string;
  refactoredCode: string;
  language?: string;
  explanation: string;
  applied: boolean;
  changesSummary?: string;
  heatmap?: {
    line: number;
    type: 'breaking' | 'performance' | 'feature' | 'security' | 'style';
    description: string;
  }[];
}

export interface BatchRefactorResponse {
  success: boolean;
  preset: RefactorPresetCategory;
  refactoredFiles: RefactoredFileResult[];
  globalSummary: string;
  error?: string;
}

// ==========================================
// AGENTIC PROMPT CHAIN TYPES & EVALUATION GATES
// ==========================================
export type ChainEvaluationCriterionType =
  | 'contains'
  | 'not_contains'
  | 'regex_match'
  | 'numeric_score'
  | 'llm_judge'
  | 'json_field';

export type BranchActionType = 'next' | 'jump_to_step' | 'terminate_success' | 'terminate_fail';

export interface ChainBranchCondition {
  id: string;
  name: string;
  criterionType: ChainEvaluationCriterionType;
  targetValue: string; // Keyword, regex, score threshold (e.g. "80"), JSON path, or LLM question
  operator?: '>=' | '<=' | '==' | '!=' | 'includes' | 'not_includes';
  onTrueAction: BranchActionType;
  onTrueTargetStepId?: string;
  onFalseAction: BranchActionType;
  onFalseTargetStepId?: string;
}

export interface PromptChainStep {
  id: string; // unique variable identifier, e.g. "step_1", "security_audit"
  name: string;
  description?: string;
  provider: AIProvider;
  model: string;
  systemInstruction?: string;
  promptTemplate: string; // Supports dynamic variables like {{input}}, {{step_1.output}}, etc.
  temperature?: number;
  outputFormat?: 'raw_text' | 'json' | 'code_blocks' | 'evaluation_score';
  conditions?: ChainBranchCondition[];
  fallbackStepId?: string;
  icon?: string;
  colorTheme?: 'indigo' | 'purple' | 'emerald' | 'amber' | 'cyan' | 'rose' | 'teal';
}

export interface PromptChain {
  id: string;
  name: string;
  description: string;
  category: 'code_review' | 'refactor' | 'architecture' | 'qa_testing' | 'content' | 'indonesian' | 'custom';
  steps: PromptChainStep[];
  defaultInput?: string;
  createdAt: number;
  updatedAt: number;
  isPreset?: boolean;
}

export interface ChainStepExecutionResult {
  stepId: string;
  stepName: string;
  status: 'pending' | 'running' | 'completed' | 'skipped' | 'failed' | 'branched';
  inputPrompt: string;
  rawOutput: string;
  extractedData?: any;
  evaluatedConditionId?: string;
  conditionMet?: boolean;
  branchDecisionSummary?: string;
  latencyMs?: number;
  tokensUsed?: number;
  error?: string;
  timestamp: number;
}

export interface ChainExecutionRun {
  id: string;
  chainId: string;
  chainName: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'paused';
  initialInput: string;
  stepResults: Record<string, ChainStepExecutionResult>;
  executionPath: string[]; // Step IDs executed in order
  currentStepId?: string;
  finalOutput?: string;
  totalLatencyMs?: number;
  totalTokensUsed?: number;
  startedAt?: number;
  finishedAt?: number;
}

// Code Contextizer Types
export interface CodeDependency {
  name: string;
  type: 'external' | 'internal' | 'built-in';
  importPath: string;
  isUsed: boolean;
}

export interface CodeContextSummary {
  filename: string;
  language: string;
  imports: CodeDependency[];
  exports: string[];
  hooks: string[];
  componentName?: string;
  complexityScore: number;
  linesOfCode: number;
  description?: string;
  lastUpdated: number;
}

export interface AgentPerformanceMetric {
  agentId: string;
  agentName: string;
  latency: number;
  tokens: {
    prompt: number;
    completion: number;
    total: number;
  };
  timestamp: number;
  status: 'success' | 'failure';
  endpoint?: string;
}

// ==========================================
// AGENTIC WORKFLOW ORCHESTRATOR TYPES
// ==========================================
export type WorkflowNodeType = 
  | 'trigger'
  | 'security_scanner'
  | 'accessibility_linter'
  | 'batch_refactor'
  | 'test_generator'
  | 'approval_gate'
  | 'reporter';

export type WorkflowExecutionState = 'idle' | 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'skipped';

export interface WorkflowNodeSecurityConfig {
  minSeverity: 'all' | 'medium' | 'high' | 'critical';
  autoApplyFixes: boolean;
  deepAiScan: boolean;
}

export interface WorkflowNodeA11yConfig {
  wcagLevel: 'wcag21_aa' | 'wcag21_aaa' | 'section508';
  checkAria: boolean;
  checkContrast: boolean;
  checkKeyboard: boolean;
  autoFixSafeIssues: boolean;
}

export interface WorkflowNodeRefactorConfig {
  preset: RefactorPresetCategory;
  customInstruction: string;
  targetFiles: 'all' | 'only_vulnerable' | 'custom';
  customFileList?: string[];
}

export interface WorkflowNodeTestGenConfig {
  framework: 'vitest' | 'jest';
  testType: 'unit' | 'integration' | 'edge_cases';
  generateCoverageExpectation: boolean;
  customInstruction?: string;
}

export interface WorkflowNodeApprovalConfig {
  requireApproval: boolean;
  message: string;
  timeoutSeconds?: number;
}

export interface WorkflowNodeTriggerConfig {
  triggerType: 'manual' | 'artifact_change' | 'pre_commit' | 'schedule';
  label: string;
}

export interface WorkflowNodeReporterConfig {
  includeDiffs: boolean;
  includeRawJson: boolean;
  exportFormat: 'markdown' | 'chat_message' | 'json';
}

export type WorkflowNodeConfig = 
  | { type: 'trigger'; trigger: WorkflowNodeTriggerConfig }
  | { type: 'security_scanner'; security: WorkflowNodeSecurityConfig }
  | { type: 'accessibility_linter'; a11y: WorkflowNodeA11yConfig }
  | { type: 'batch_refactor'; refactor: WorkflowNodeRefactorConfig }
  | { type: 'test_generator'; testGen: WorkflowNodeTestGenConfig }
  | { type: 'approval_gate'; approval: WorkflowNodeApprovalConfig }
  | { type: 'reporter'; reporter: WorkflowNodeReporterConfig };

export interface WorkflowNodeOutputData {
  summary?: string;
  vulnerabilitiesFound?: number;
  vulnerabilitiesFixed?: number;
  vulnerabilitiesList?: any[];
  accessibilityIssuesCount?: number;
  accessibilityIssuesFixed?: number;
  accessibilityList?: any[];
  refactoredFiles?: RefactoredFileResult[];
  testsGenerated?: { filename: string; testCode: string; explanation: string }[];
  reportMarkdown?: string;
  qualityScore?: number;
  passed?: boolean;
  error?: string;
  latencyMs?: number;
}

export interface OrchestratorNode {
  id: string;
  type: WorkflowNodeType;
  title: string;
  subtitle: string;
  position: { x: number; y: number };
  status: WorkflowExecutionState;
  config: WorkflowNodeConfig;
  outputData?: WorkflowNodeOutputData;
  logs?: string[];
  lastStartedAt?: number;
  lastFinishedAt?: number;
}

export interface OrchestratorEdge {
  id: string;
  source: string;
  target: string;
  condition?: 'always' | 'on_success' | 'on_warning' | 'on_failure';
  label?: string;
  animated?: boolean;
}

export interface OrchestratorWorkflow {
  id: string;
  name: string;
  description: string;
  nodes: OrchestratorNode[];
  edges: OrchestratorEdge[];
  createdAt: number;
  updatedAt: number;
  isTemplate?: boolean;
  category?: 'security' | 'quality' | 'full_pipeline' | 'custom';
}

export interface WorkflowExecutionRun {
  id: string;
  workflowId: string;
  workflowName: string;
  startedAt: number;
  finishedAt?: number;
  status: 'running' | 'completed' | 'failed' | 'paused' | 'cancelled';
  currentNodeId?: string;
  logs: {
    timestamp: number;
    nodeId: string;
    nodeTitle: string;
    level: 'info' | 'warn' | 'error' | 'success';
    message: string;
  }[];
  nodeOutputs: Record<string, WorkflowNodeOutputData>;
  finalSummary?: string;
}

// ==========================================
// AGENTIC IMPACT TREND & BOTTLENECK TYPES
// ==========================================
export interface AgenticImpactMetricPoint {
  id: string;
  agentId: string;
  agentName: string;
  artifactFilename: string;
  linesOfCode: number;
  complexityScore: number; // 1-100 AST / Cyclomatic metric
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  efficiencyRatio: number; // Tokens per ms / complexity
  isBottleneck: boolean;
  bottleneckReason?: string;
  timestamp: number;
}

// ==========================================
// BATCH REFACTOR ARCHITECTURAL PRINCIPLES
// ==========================================
export interface ArchitecturalPrinciple {
  id: string;
  name: string;
  category: 'architecture' | 'solid' | 'performance' | 'safety' | 'maintainability';
  description: string;
  impactScore: number; // 1 - 10 scale
  codeExamples?: { before: string; after: string };
  badgeColor: string;
}

export interface BatchRefactorReasoningReport {
  id: string;
  timestamp: number;
  preset: RefactorPresetCategory;
  intentSummary: string;
  appliedPrinciples: ArchitecturalPrinciple[];
  architecturalDecisions: {
    title: string;
    rationale: string;
    impact: 'critical' | 'high' | 'medium';
  }[];
  metricsDelta: {
    filesCount: number;
    linesAdded: number;
    linesRemoved: number;
    complexityBefore: number;
    complexityAfter: number;
  };
  targetFilenames: string[];
}

// ==========================================
// DEPENDENCY RELATIONSHIP & CO-EDIT MAP
// ==========================================
export interface ArtifactCoEditEdge {
  source: string;
  target: string;
  coEditCount: number;
  couplingScore: number; // 0 - 100%
  dependencyType: 'direct_import' | 'shared_state' | 'temporal_coedit' | 'type_consumer';
}

export interface SuggestedRefactorGroup {
  id: string;
  groupName: string;
  description: string;
  suggestedPreset: RefactorPresetCategory;
  filenames: string[];
  couplingStrength: number; // 0 - 100%
  primaryReason: string;
}

// ==========================================
// CONTEXT MEMORY MANAGER TYPES
// ==========================================
export interface ContextMemoryBreakdown {
  totalBudgetTokens: number;
  consumedTokens: number;
  percentageUsed: number;
  systemPromptTokens: number;
  pinnedMilestonesTokens: number;
  activeArtifactsTokens: number;
  chatHistoryTokens: number;
  groundingRagTokens: number;
  pinnedMilestonesCount: number;
  totalMilestonesCount: number;
}



