import React, { useState, useMemo, useEffect } from 'react';
import {
  Brain,
  Terminal,
  Wrench,
  FileCode2,
  Search,
  Filter,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Sparkles,
  Copy,
  Check,
  Download,
  Play,
  Pause,
  RefreshCw,
  Layers,
  GitCommit,
  Eye,
  ArrowUpRight,
  Cpu,
  Code2,
  ListFilter,
  HelpCircle,
  FileDiff,
  Activity,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ToolInvocation {
  id: string;
  toolName: string;
  timestamp: string;
  durationMs: number;
  status: 'success' | 'warning' | 'error';
  args: Record<string, unknown>;
  responseSummary: string;
}

export interface FileModificationReasoning {
  targetFile: string;
  action: 'edit' | 'create' | 'delete';
  linesChanged: { added: number; removed: number };
  justification: string;
  diffSnippet: string;
  impactScore: 'Low' | 'Medium' | 'High' | 'Critical';
}

export interface ReasoningStep {
  stepNumber: number;
  timestamp: string;
  phase: string;
  thoughtTrace: string;
  confidencePct: number;
  toolInvocations: ToolInvocation[];
  fileModifications: FileModificationReasoning[];
  decisionOutcome: string;
}

export interface AgentExecutionSession {
  agentId: string;
  agentName: string;
  agentRole: string;
  avatarColor: string;
  status: 'running' | 'completed' | 'failed' | 'paused';
  taskObjective: string;
  startedAt: string;
  totalTokensUsed: number;
  executionSteps: ReasoningStep[];
}

const SAMPLE_AGENTS: AgentExecutionSession[] = [
  {
    agentId: 'refactor_engine',
    agentName: 'AST Refactor Engine',
    agentRole: 'LLM Code Rewriter & Structural Transformer',
    avatarColor: 'bg-indigo-500',
    status: 'completed',
    taskObjective: 'Decompose monolithic Auth component into modular hooks and resolve re-render loops.',
    startedAt: '10:42:15 AM',
    totalTokensUsed: 14250,
    executionSteps: [
      {
        stepNumber: 1,
        timestamp: '10:42:16 AM',
        phase: 'Context Analysis',
        thoughtTrace:
          'Reading /src/components/Auth.tsx to inspect state handlers and identify unmemoized callback functions causing unnecessary child updates.',
        confidencePct: 98,
        toolInvocations: [
          {
            id: 'tool_101',
            toolName: 'view_file',
            timestamp: '10:42:16 AM',
            durationMs: 42,
            status: 'success',
            args: { AbsolutePath: '/src/components/Auth.tsx', StartLine: 1, EndLine: 180 },
            responseSummary: 'Loaded 180 lines from /src/components/Auth.tsx successfully.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Identified 3 state handlers lacking useCallback wrapper at lines 42, 68, and 94.',
      },
      {
        stepNumber: 2,
        timestamp: '10:42:18 AM',
        phase: 'Impact Radius Audit',
        thoughtTrace:
          'Searching workspace for references to Auth component props to verify if memoization breaks external contract or prop types.',
        confidencePct: 94,
        toolInvocations: [
          {
            id: 'tool_102',
            toolName: 'run_command',
            timestamp: '10:42:18 AM',
            durationMs: 110,
            status: 'success',
            args: { CommandLine: 'grep -rn "Auth" src/', Cwd: '.' },
            responseSummary: 'Found 4 call sites: App.tsx, Header.tsx, ChatWorkspace.tsx, Sidebar.tsx.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'No breaking prop contract modifications required. Proceeding with surgical edit.',
      },
      {
        stepNumber: 3,
        timestamp: '10:42:21 AM',
        phase: 'AST Transformation & Surgical Edit',
        thoughtTrace:
          'Applying useCallback hooks to handleLogin and handleLogout, extracting auth state types to /src/types.ts to enforce strict type checking.',
        confidencePct: 99,
        toolInvocations: [
          {
            id: 'tool_103',
            toolName: 'edit_file',
            timestamp: '10:42:21 AM',
            durationMs: 85,
            status: 'success',
            args: {
              TargetFile: '/src/components/Auth.tsx',
              Instruction: 'Wrap login state handlers in useCallback and import types from src/types.ts',
            },
            responseSummary: 'File updated cleanly without syntax conflicts.',
          },
        ],
        fileModifications: [
          {
            targetFile: '/src/components/Auth.tsx',
            action: 'edit',
            linesChanged: { added: 14, removed: 6 },
            justification:
              'Wrapped handleLogin and handleLogout in useCallback with primitive dependency arrays to eliminate infinite re-render triggers.',
            diffSnippet:
              '- const handleLogin = (e) => { ... }\n+ const handleLogin = useCallback((e: React.FormEvent) => { ... }, [userEmail]);',
            impactScore: 'High',
          },
        ],
        decisionOutcome: 'Refactoring successfully applied to Auth.tsx. Compilation verification pending.',
      },
      {
        stepNumber: 4,
        timestamp: '10:42:25 AM',
        phase: 'Verification & Static Analysis',
        thoughtTrace: 'Triggering TypeScript compiler and applet linter to guarantee zero broken type imports or syntax regressions.',
        confidencePct: 100,
        toolInvocations: [
          {
            id: 'tool_104',
            toolName: 'compile_applet',
            timestamp: '10:42:25 AM',
            durationMs: 840,
            status: 'success',
            args: {},
            responseSummary: 'Build succeeded - application compiled with 0 errors.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Task completed cleanly with full type verification.',
      },
    ],
  },
  {
    agentId: 'type_checker',
    agentName: 'Type Checker Agent',
    agentRole: 'TypeScript Compiler API & Type Diagnostics',
    avatarColor: 'bg-rose-500',
    status: 'running',
    taskObjective: 'Audit monorepo interface definitions and resolve implicit "any" types.',
    startedAt: '10:45:02 AM',
    totalTokensUsed: 8900,
    executionSteps: [
      {
        stepNumber: 1,
        timestamp: '10:45:03 AM',
        phase: 'Diagnostic Scan',
        thoughtTrace:
          'Invoking TypeScript compiler in --noEmit mode to collect diagnostic errors across /src directory.',
        confidencePct: 88,
        toolInvocations: [
          {
            id: 'tool_201',
            toolName: 'lint_applet',
            timestamp: '10:45:03 AM',
            durationMs: 620,
            status: 'warning',
            args: {},
            responseSummary: 'Found 2 type warnings in src/components/ArtifactViewer.tsx: implicit any in event handler.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Identified implicit any at src/components/ArtifactViewer.tsx line 782.',
      },
      {
        stepNumber: 2,
        timestamp: '10:45:08 AM',
        phase: 'Type Annotation Patch',
        thoughtTrace:
          'Replacing implicit event type with React.MouseEvent<HTMLButtonElement> and annotating payload with explicit interface.',
        confidencePct: 96,
        toolInvocations: [
          {
            id: 'tool_202',
            toolName: 'edit_file',
            timestamp: '10:45:08 AM',
            durationMs: 65,
            status: 'success',
            args: { TargetFile: '/src/components/ArtifactViewer.tsx' },
            responseSummary: 'Type annotation successfully added.',
          },
        ],
        fileModifications: [
          {
            targetFile: '/src/components/ArtifactViewer.tsx',
            action: 'edit',
            linesChanged: { added: 3, removed: 1 },
            justification:
              'Annotated event parameter with explicit React.MouseEvent type to satisfy strict null and implicit-any compiler rules.',
            diffSnippet: '- const handleClick = (e) => {\n+ const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {',
            impactScore: 'Medium',
          },
        ],
        decisionOutcome: 'Type annotation applied. Re-running compiler check.',
      },
    ],
  },
  {
    agentId: 'dep_resolver',
    agentName: 'Dependency & File Orchestrator',
    agentRole: 'Directory Scaffolder & FileSystem Orchestrator',
    avatarColor: 'bg-emerald-500',
    status: 'completed',
    taskObjective: 'Scaffold new Project Wizard modal and generate boilerplate configuration files.',
    startedAt: '10:38:00 AM',
    totalTokensUsed: 6400,
    executionSteps: [
      {
        stepNumber: 1,
        timestamp: '10:38:01 AM',
        phase: 'Scaffolding Check',
        thoughtTrace:
          'Checking existing directory layout under /src/components to avoid duplicate file creation.',
        confidencePct: 100,
        toolInvocations: [
          {
            id: 'tool_301',
            toolName: 'list_dir',
            timestamp: '10:38:01 AM',
            durationMs: 18,
            status: 'success',
            args: { DirectoryPath: '/src/components' },
            responseSummary: 'Listed 38 components in /src/components.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Confirmed ProjectWizard.tsx is required. Preparing file creation payload.',
      },
      {
        stepNumber: 2,
        timestamp: '10:38:04 AM',
        phase: 'Boilerplate Generation',
        thoughtTrace:
          'Generating /src/components/ProjectWizard.tsx with multi-step wizard UI, stack selectors (React, Next.js, Python), and directory scaffolding engine.',
        confidencePct: 97,
        toolInvocations: [
          {
            id: 'tool_302',
            toolName: 'create_file',
            timestamp: '10:38:04 AM',
            durationMs: 140,
            status: 'success',
            args: { TargetFile: '/src/components/ProjectWizard.tsx', Overwrite: false },
            responseSummary: 'File created successfully (208 lines).',
          },
        ],
        fileModifications: [
          {
            targetFile: '/src/components/ProjectWizard.tsx',
            action: 'create',
            linesChanged: { added: 208, removed: 0 },
            justification:
              'Created Project Wizard modal allowing user to specify project name and stack template with automatic file orchestration.',
            diffSnippet: 'export const ProjectWizard: React.FC = () => { ... }',
            impactScore: 'High',
          },
        ],
        decisionOutcome: 'Project Wizard component created and integrated into App navigation.',
      },
    ],
  },
  {
    agentId: 'a11y_linter',
    agentName: 'Accessibility Linter',
    agentRole: 'Professional UI/UX Accessibility Auditor (WCAG 2.1)',
    avatarColor: 'bg-amber-500',
    status: 'completed',
    taskObjective: 'Scan artifact code for missing ARIA attributes, color contrast issues, and keyboard navigation gaps.',
    startedAt: '11:15:20 PM',
    totalTokensUsed: 7800,
    executionSteps: [
      {
        stepNumber: 1,
        timestamp: '11:15:21 PM',
        phase: 'Semantic Structure Audit',
        thoughtTrace:
          'Parsing /src/components/Dashboard.tsx to identify interactive elements (buttons, links, inputs) missing explicit aria-labels or roles.',
        confidencePct: 96,
        toolInvocations: [
          {
            id: 'tool_401',
            toolName: 'view_file',
            timestamp: '11:15:21 PM',
            durationMs: 38,
            status: 'success',
            args: { AbsolutePath: '/src/components/Dashboard.tsx' },
            responseSummary: 'Loaded Dashboard.tsx. Detected 4 iconic buttons without text labels.',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Identified missing aria-label attributes on sidebar toggle and notification icons.',
      },
      {
        stepNumber: 2,
        timestamp: '11:15:24 PM',
        phase: 'Contrast Ratio Analysis',
        thoughtTrace:
          'Analyzing Tailwind color classes in /src/index.css and component files to verify WCAG AA (4.5:1) compliance for body text.',
        confidencePct: 92,
        toolInvocations: [
          {
            id: 'tool_402',
            toolName: 'run_command',
            timestamp: '11:15:24 PM',
            durationMs: 125,
            status: 'warning',
            args: { CommandLine: 'grep -rn "text-zinc-500" src/' },
            responseSummary: 'Found multiple instances of zinc-500 on dark backgrounds (Contrast ratio ~3.2:1).',
          },
        ],
        fileModifications: [],
        decisionOutcome: 'Flagged 12 instances of insufficient contrast. Recommending shift to zinc-400 for primary readability.',
      },
      {
        stepNumber: 3,
        timestamp: '11:15:28 PM',
        phase: 'A11y Remediation',
        thoughtTrace:
          'Injecting ARIA attributes and updating color tokens in Dashboard.tsx to meet professional accessibility standards.',
        confidencePct: 99,
        toolInvocations: [
          {
            id: 'tool_403',
            toolName: 'edit_file',
            timestamp: '11:15:28 PM',
            durationMs: 92,
            status: 'success',
            args: { TargetFile: '/src/components/Dashboard.tsx' },
            responseSummary: 'Surgically added aria-label and role attributes.',
          },
        ],
        fileModifications: [
          {
            targetFile: '/src/components/Dashboard.tsx',
            action: 'edit',
            linesChanged: { added: 8, removed: 0 },
            justification:
              'Added aria-labels to icon-only buttons to ensure screen readers can announce their function.',
            diffSnippet: '- <button onClick={toggleSidebar}>\n+ <button onClick={toggleSidebar} aria-label="Toggle Navigation Sidebar" role="button">',
            impactScore: 'High',
          },
        ],
        decisionOutcome: 'Accessibility patches successfully applied and verified via static audit.',
      },
    ],
  },
];

export const AgentExecutionLog: React.FC = () => {
  const [sessions, setSessions] = useState<AgentExecutionSession[]>(SAMPLE_AGENTS);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('refactor_engine');
  const [selectedStepNumber, setSelectedStepNumber] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logFilter, setLogFilter] = useState<'all' | 'reasoning' | 'tools' | 'file_changes'>('all');
  const [expandedToolId, setExpandedToolId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);

  // Get active selected agent session
  const activeAgent = useMemo(() => {
    return sessions.find((s) => s.agentId === selectedAgentId) || sessions[0];
  }, [sessions, selectedAgentId]);

  // Simulated live execution streaming
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isLiveStreaming && activeAgent.status === 'running') {
      interval = setInterval(() => {
        setSessions((prev) =>
          prev.map((agent) => {
            if (agent.agentId === 'type_checker') {
              const lastStep = agent.executionSteps[agent.executionSteps.length - 1];
              if (lastStep && lastStep.stepNumber < 3) {
                const newStep: ReasoningStep = {
                  stepNumber: 3,
                  timestamp: new Date().toLocaleTimeString(),
                  phase: 'Final Build Verification',
                  thoughtTrace:
                    'Re-evaluating compiler diagnostic pipeline to confirm zero type errors remaining in active project scope.',
                  confidencePct: 100,
                  toolInvocations: [
                    {
                      id: `tool_live_${Date.now()}`,
                      toolName: 'compile_applet',
                      timestamp: new Date().toLocaleTimeString(),
                      durationMs: 410,
                      status: 'success',
                      args: {},
                      responseSummary: 'Compilation clean - all type checks passed.',
                    },
                  ],
                  fileModifications: [],
                  decisionOutcome: 'Type diagnostics verified clean.',
                };
                return {
                  ...agent,
                  status: 'completed',
                  executionSteps: [...agent.executionSteps, newStep],
                };
              }
            }
            return agent;
          })
        );
      }, 3500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLiveStreaming, activeAgent]);

  // Filtered reasoning steps
  const filteredSteps = useMemo(() => {
    if (!activeAgent) return [];
    return activeAgent.executionSteps.filter((step) => {
      if (selectedStepNumber !== null && step.stepNumber !== selectedStepNumber) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesThought = step.thoughtTrace.toLowerCase().includes(query);
        const matchesPhase = step.phase.toLowerCase().includes(query);
        const matchesOutcome = step.decisionOutcome.toLowerCase().includes(query);
        const matchesTools = step.toolInvocations.some(
          (t) => t.toolName.toLowerCase().includes(query) || t.responseSummary.toLowerCase().includes(query)
        );
        const matchesFiles = step.fileModifications.some(
          (f) => f.targetFile.toLowerCase().includes(query) || f.justification.toLowerCase().includes(query)
        );
        if (!matchesThought && !matchesPhase && !matchesOutcome && !matchesTools && !matchesFiles) {
          return false;
        }
      }

      return true;
    });
  }, [activeAgent, selectedStepNumber, searchQuery]);

  // Copy helper
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Export trace
  const handleExportTrace = () => {
    const dataStr = JSON.stringify(activeAgent, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-trace-${activeAgent.agentId}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] text-zinc-100 font-sans overflow-hidden border border-zinc-800 rounded-2xl shadow-2xl select-none">
      {/* Top Header */}
      <div className="p-4 sm:p-6 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center shadow-lg shadow-purple-950/40">
            <Brain className="w-5 h-5 text-purple-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[9px] font-bold tracking-tight text-zinc-100">Agent Execution Log</h2>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-[9px] font-mono text-purple-300 font-bold uppercase tracking-wider">
                Reasoning Trace & Tool Audit
              </span>
            </div>
            <p className="text-[9px] text-zinc-400">
              Inspect internal agent monologues, tool call payloads, and contextual file modification justifications.
            </p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-bold transition-all ${
              isLiveStreaming
                ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300 shadow-md shadow-purple-950/30'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            {isLiveStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isLiveStreaming ? 'Live Streaming Active' : 'Resume Streaming'}</span>
          </button>

          <button
            onClick={handleExportTrace}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-[9px] font-bold transition-all"
            title="Export full reasoning trace log as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Trace</span>
          </button>
        </div>
      </div>

      {/* Main Container Grid */}
      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
        {/* Left Sidebar: Sub-Agent Selector & Summary */}
        <div className="p-4 space-y-4 bg-zinc-950/50 flex flex-col overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold font-mono text-zinc-400 uppercase tracking-wider">Active Sub-Agents</span>
            <span className="text-[9px] font-mono text-zinc-500">{sessions.length} registered</span>
          </div>

          <div className="space-y-2">
            {sessions.map((agent) => {
              const isSelected = agent.agentId === selectedAgentId;
              const isRunning = agent.status === 'running';

              return (
                <div
                  key={agent.agentId}
                  onClick={() => {
                    setSelectedAgentId(agent.agentId);
                    setSelectedStepNumber(null);
                  }}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-2.5 ${
                    isSelected
                      ? 'bg-purple-950/30 border-purple-500/60 shadow-lg shadow-purple-950/40'
                      : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${agent.avatarColor} ${isRunning ? 'animate-ping' : ''}`} />
                      <div>
                        <h3 className="text-[9px] font-bold text-zinc-100">{agent.agentName}</h3>
                        <p className="text-[9px] text-zinc-500 line-clamp-1">{agent.agentRole}</p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold border ${
                        isRunning
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      {agent.status}
                    </span>
                  </div>

                  <div className="text-[9px] text-zinc-400 bg-zinc-950/80 p-2 rounded-xl border border-zinc-800/60 line-clamp-2 italic">
                    "{agent.taskObjective}"
                  </div>

                  <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 pt-1 border-t border-zinc-800/40">
                    <span>{agent.executionSteps.length} Steps</span>
                    <span>{agent.totalTokensUsed.toLocaleString()} tokens</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Agent Meta Overview */}
          {activeAgent && (
            <div className="mt-auto p-3.5 bg-zinc-900/50 border border-zinc-800 rounded-2xl space-y-2 font-mono text-[9px]">
              <div className="flex items-center justify-between text-[9px] text-zinc-400 font-bold uppercase">
                <span>Execution Metrics</span>
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="space-y-1 text-[9px]">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Agent ID:</span>
                  <span className="text-zinc-200 font-bold">{activeAgent.agentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Started At:</span>
                  <span className="text-zinc-300">{activeAgent.startedAt}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Total Steps:</span>
                  <span className="text-purple-300 font-bold">{activeAgent.executionSteps.length}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center & Right Main Panel: Reasoning Trace & Tool Invocation Audit */}
        <div className="lg:col-span-3 flex flex-col h-full overflow-hidden bg-zinc-950">
          {/* Controls Bar: Search & Filter */}
          <div className="p-4 border-b border-zinc-800/80 bg-zinc-900/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter reasoning, tool calls, or file paths..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-1.5 text-[9px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-purple-500/50 font-mono"
                />
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-xl">
              {(['all', 'reasoning', 'tools', 'file_changes'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setLogFilter(filter)}
                  className={`px-3 py-1 rounded-lg text-[9px] font-mono font-medium transition-all capitalize ${
                    logFilter === filter
                      ? 'bg-purple-600 text-white shadow-sm font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {filter === 'file_changes' ? 'File Changes' : filter}
                </button>
              ))}
            </div>
          </div>

          {/* Reasoning Steps & Trace Timeline List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin scrollbar-thumb-zinc-800">
            {filteredSteps.length > 0 ? (
              filteredSteps.map((step) => {
                return (
                  <motion.div
                    key={step.stepNumber}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative pl-6 sm:pl-8 border-l-2 border-purple-500/30 space-y-4"
                  >
                    {/* Step Timeline Node Icon */}
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-zinc-950 border-2 border-purple-500 flex items-center justify-center text-[9px] font-mono font-bold text-purple-300 shadow-md shadow-purple-950/50">
                      {step.stepNumber}
                    </div>

                    {/* Step Card Header */}
                    <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-[9px] font-mono text-purple-300 font-bold uppercase tracking-wider">
                            {step.phase}
                          </span>
                          <span className="text-[9px] font-mono text-zinc-500">{step.timestamp}</span>
                        </div>

                        <div className="flex items-center gap-2 font-mono text-[9px]">
                          <span className="text-zinc-500 text-[9px] uppercase">Confidence:</span>
                          <span className="font-bold text-emerald-400">{step.confidencePct}%</span>
                        </div>
                      </div>

                      {/* Reasoning Trace Thought Block */}
                      {(logFilter === 'all' || logFilter === 'reasoning') && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5 text-[9px] font-bold font-mono text-purple-300 uppercase tracking-wider">
                            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                            <span>Internal Reasoning & Monologue</span>
                          </div>
                          <div className="p-3.5 bg-zinc-950/80 border border-purple-500/20 rounded-xl font-mono text-[9px] text-zinc-200 leading-relaxed shadow-inner">
                            {step.thoughtTrace}
                          </div>
                        </div>
                      )}

                      {/* Tool Invocations Section */}
                      {(logFilter === 'all' || logFilter === 'tools') && step.toolInvocations.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[9px] font-bold font-mono text-zinc-400 uppercase tracking-wider">
                            <div className="flex items-center gap-1.5">
                              <Wrench className="w-3.5 h-3.5 text-indigo-400" />
                              <span>Tool Invocation History ({step.toolInvocations.length})</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {step.toolInvocations.map((tool) => {
                              const isExpanded = expandedToolId === tool.id;

                              return (
                                <div
                                  key={tool.id}
                                  className="bg-zinc-950 border border-zinc-800/80 rounded-xl overflow-hidden text-[9px] font-mono"
                                >
                                  <div
                                    onClick={() => setExpandedToolId(isExpanded ? null : tool.id)}
                                    className="p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-zinc-900/50 transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 truncate">
                                      <Terminal className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                      <span className="font-bold text-indigo-300">{tool.toolName}</span>
                                      <span className="text-zinc-500 truncate text-[9px] max-w-sm sm:max-w-md">
                                        {tool.responseSummary}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <span className="text-[9px] text-zinc-500">{tool.durationMs}ms</span>
                                      <span
                                        className={`w-2 h-2 rounded-full ${
                                          tool.status === 'success'
                                            ? 'bg-emerald-500'
                                            : tool.status === 'warning'
                                            ? 'bg-amber-500'
                                            : 'bg-rose-500'
                                        }`}
                                      />
                                      <ChevronDown
                                        className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${
                                          isExpanded ? 'rotate-180' : ''
                                        }`}
                                      />
                                    </div>
                                  </div>

                                  {/* Expanded Tool Arguments & Payload Viewer */}
                                  <AnimatePresence>
                                    {isExpanded && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="border-t border-zinc-800 p-3 bg-zinc-900/60 space-y-2"
                                      >
                                        <div className="flex items-center justify-between text-[9px] text-zinc-400 uppercase">
                                          <span>Invocation Payload Arguments</span>
                                          <button
                                            onClick={() => handleCopyText(JSON.stringify(tool.args, null, 2), tool.id)}
                                            className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                                          >
                                            {copiedId === tool.id ? (
                                              <Check className="w-3 h-3 text-emerald-400" />
                                            ) : (
                                              <Copy className="w-3 h-3" />
                                            )}
                                            <span>{copiedId === tool.id ? 'Copied' : 'Copy JSON'}</span>
                                          </button>
                                        </div>
                                        <pre className="p-2.5 bg-zinc-950 border border-zinc-800/80 rounded-lg text-[9px] text-emerald-400 overflow-x-auto">
                                          {JSON.stringify(tool.args, null, 2)}
                                        </pre>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* File Modification Drill-Down ("Why this file change?") */}
                      {(logFilter === 'all' || logFilter === 'file_changes') && step.fileModifications.length > 0 && (
                        <div className="space-y-2 pt-1 border-t border-zinc-800/60">
                          <div className="flex items-center gap-1.5 text-[9px] font-bold font-mono text-emerald-400 uppercase tracking-wider">
                            <FileDiff className="w-3.5 h-3.5 text-emerald-400" />
                            <span>File Modification Drill-Down & Rationale</span>
                          </div>

                          <div className="space-y-3">
                            {step.fileModifications.map((mod, idx) => (
                              <div
                                key={idx}
                                className="p-3.5 bg-zinc-950/90 border border-emerald-500/30 rounded-xl space-y-2.5 text-[9px] font-mono shadow-md"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                                  <div className="flex items-center gap-2">
                                    <FileCode2 className="w-4 h-4 text-emerald-400" />
                                    <span className="font-bold text-zinc-100">{mod.targetFile}</span>
                                    <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      {mod.action}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-3 text-[9px]">
                                    <span className="text-emerald-400 font-bold">+{mod.linesChanged.added}</span>
                                    <span className="text-rose-400 font-bold">-{mod.linesChanged.removed}</span>
                                    <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 uppercase">
                                      Impact: {mod.impactScore}
                                    </span>
                                  </div>
                                </div>

                                {/* Justification / Rationale */}
                                <div className="space-y-1">
                                  <span className="text-[9px] font-bold text-zinc-400 uppercase">
                                    Agent Modification Justification:
                                  </span>
                                  <p className="text-zinc-200 text-[9px] leading-relaxed bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                                    {mod.justification}
                                  </p>
                                </div>

                                {/* Diff Snippet Preview */}
                                <div className="space-y-1">
                                  <span className="text-[9px] font-bold text-zinc-500 uppercase">Target Code Diff Snippet:</span>
                                  <pre className="p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-[9px] text-zinc-300 overflow-x-auto whitespace-pre">
                                    {mod.diffSnippet}
                                  </pre>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Decision Outcome Summary */}
                      <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-between text-[9px] font-mono">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                          <span className="text-zinc-300">
                            <strong>Step Outcome:</strong> {step.decisionOutcome}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="p-8 text-center border border-dashed border-zinc-800 rounded-2xl space-y-3 font-mono">
                <Brain className="w-8 h-8 text-zinc-600 mx-auto" />
                <div className="text-[9px] text-zinc-400 font-bold">No reasoning traces found matching filter query.</div>
                <p className="text-[9px] text-zinc-600">Try adjusting your search terms or phase filters.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
