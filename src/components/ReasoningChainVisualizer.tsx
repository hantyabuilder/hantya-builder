import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  CheckCircle2,
  Cpu,
  Sparkles,
  Code,
  Copy,
  Check,
  Terminal,
  FileJson,
  ShieldCheck,
  Search,
  ArrowRight,
  GitCommit,
  Wrench,
  FileCode,
  Layers,
  Database,
  GitFork,
  Camera
} from 'lucide-react';

export interface ReasoningNode {
  id: string;
  stepNumber: number;
  title: string;
  toolName: string; // e.g. 'view_file', 'edit_file', 'compile_applet', 'set_up_firebase'
  category: 'intent' | 'context_analysis' | 'architectural_check' | 'security' | 'code_generation' | 'tool_execution';
  description: string;
  status: 'completed' | 'processing' | 'pending' | 'skipped';
  confidenceScore: number; // 0 to 1
  timeTakenMs?: number;
  dependsOnNodeId?: string; // Dependency edge parent
  details?: string[];
  rawInputPayload?: Record<string, any> | string;
  rawOutputPayload?: Record<string, any> | string;
}

interface ReasoningChainVisualizerProps {
  nodes?: ReasoningNode[];
  isOpen?: boolean;
  onClose?: () => void;
}

const DEFAULT_NODES: ReasoningNode[] = [
  {
    id: 'node-1',
    stepNumber: 1,
    title: 'Intent & Constraint Extraction',
    toolName: 'gemini_intent_analyzer',
    category: 'intent',
    description: 'Extracted core goals, user preferences, and structural boundaries from active session prompt.',
    status: 'completed',
    confidenceScore: 0.98,
    timeTakenMs: 140,
    details: ['Parsed user prompt parameters', 'Checked heuristic tuning threshold', 'Applied single-view layout constraints'],
    rawInputPayload: {
      userQuery: 'Create a Reasoning Chain Visualizer with node dependencies and raw I/O logs',
      activeSessionId: 'session_7e851cbb',
      modelParams: { temp: 0.2, topP: 0.95 }
    },
    rawOutputPayload: {
      extractedIntent: 'REASONING_CHAIN_NODE_MAPPING',
      constraints: ['Visual dependency edges', 'Clickable node inspector', 'Raw JSON input/output logs'],
      confidence: 0.98
    }
  },
  {
    id: 'node-2',
    stepNumber: 2,
    title: 'Context Retrieval & Workspace Inspection',
    toolName: 'view_file',
    category: 'context_analysis',
    dependsOnNodeId: 'node-1',
    description: 'Read workspace files and active context memory map to determine component architecture.',
    status: 'completed',
    confidenceScore: 0.95,
    timeTakenMs: 220,
    details: ['Analyzed ReasoningChainVisualizer.tsx', 'Synthesized previous architectural decisions', 'Evaluated prop interfaces'],
    rawInputPayload: {
      path: '/src/components/ReasoningChainVisualizer.tsx',
      startLine: 1,
      endLine: 400
    },
    rawOutputPayload: {
      fileFound: true,
      bytesRead: 16274,
      synthesizedNodes: 5
    }
  },
  {
    id: 'node-3',
    stepNumber: 3,
    title: 'Security & Hydration Audit',
    toolName: 'lint_applet',
    category: 'security',
    dependsOnNodeId: 'node-2',
    description: 'Verified React 18 hydration safety, HTML valid tag hierarchy, and TypeScript interface integrity.',
    status: 'completed',
    confidenceScore: 0.99,
    timeTakenMs: 180,
    details: ['Checked div inside p/pre tags (Hydration Safe)', 'Verified standard imports', 'Validated clean error handling'],
    rawInputPayload: {
      componentsAudited: ['ReasoningChainVisualizer.tsx'],
      hydrationCheckPassed: true
    },
    rawOutputPayload: {
      vulnerabilitiesFound: 0,
      typeErrorsFound: 0,
      securityScore: '100/100'
    }
  },
  {
    id: 'node-4',
    stepNumber: 4,
    title: 'Agentic Code Mutation Execution',
    toolName: 'edit_file',
    category: 'code_generation',
    dependsOnNodeId: 'node-3',
    description: 'Executing clean code patch and injecting interactive dependency node visualizer.',
    status: 'completed',
    confidenceScore: 0.97,
    timeTakenMs: 310,
    details: ['Constructed JSX graph structure', 'Tailwind CSS utility styling applied', 'Updated node dependency handles'],
    rawInputPayload: {
      targetFile: 'src/components/ReasoningChainVisualizer.tsx',
      operation: 'UPDATE_DEPENDENCY_EDGES'
    },
    rawOutputPayload: {
      patchSuccess: true,
      linesModified: 145,
      backupCreated: true
    }
  },
  {
    id: 'node-5',
    stepNumber: 5,
    title: 'Build Verification & AST Compilation',
    toolName: 'compile_applet',
    category: 'tool_execution',
    dependsOnNodeId: 'node-4',
    description: 'Compiled applet and verified zero syntax errors in build pipeline.',
    status: 'completed',
    confidenceScore: 0.98,
    timeTakenMs: 450,
    details: ['Vite build execution completed', 'ESBuild backend bundle verified', 'Compilation time: 18.3s'],
    rawInputPayload: {
      command: 'npm run build',
      cwd: '.'
    },
    rawOutputPayload: {
      buildStatus: 'SUCCESS',
      compilationTimeMs: 18300,
      bundleDeltaKb: '+3.1kb'
    }
  }
];

export const ReasoningChainVisualizer: React.FC<ReasoningChainVisualizerProps> = ({
  nodes = DEFAULT_NODES,
  isOpen = true,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(nodes[0]?.id || null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'stepper' | 'tree'>('stepper');
  const [activeTab, setActiveTab] = useState<'traces' | 'summary' | 'input_json' | 'output_json'>('summary');
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [snapshots, setSnapshots] = useState<Array<{ id: string; nodeId: string; title: string; timestamp: number }>>([]);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);

  const handleCaptureSnapshot = (node: ReasoningNode) => {
    const newSnapshot = {
      id: `snap-${Date.now()}`,
      nodeId: node.id,
      title: `${node.toolName} Snapshot`,
      timestamp: Date.now(),
    };
    setSnapshots((prev) => [...prev, newSnapshot]);
    setActiveBranchId(newSnapshot.id);
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0];
  const hoveredNode = nodes.find((n) => n.id === hoveredNodeId);

  const filteredNodes = nodes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.toolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getToolIcon = (toolName: string) => {
    if (toolName.includes('view') || toolName.includes('edit')) return <FileCode className="w-3.5 h-3.5 text-indigo-400" />;
    if (toolName.includes('compile') || toolName.includes('build')) return <Cpu className="w-3.5 h-3.5 text-emerald-400" />;
    if (toolName.includes('firebase') || toolName.includes('sql')) return <Database className="w-3.5 h-3.5 text-cyan-400" />;
    if (toolName.includes('security') || toolName.includes('lint')) return <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />;
    return <Wrench className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const getCategoryBadge = (cat: ReasoningNode['category']) => {
    switch (cat) {
      case 'intent':
        return { label: 'Intent', color: 'bg-blue-500/10 text-blue-400 border-blue-500/30' };
      case 'context_analysis':
        return { label: 'Context', color: 'bg-purple-500/10 text-purple-400 border-purple-500/30' };
      case 'security':
        return { label: 'Security', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'architectural_check':
        return { label: 'Architecture', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
      case 'code_generation':
        return { label: 'CodeGen', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      default:
        return { label: 'Tool Exec', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
    }
  };

  const handleCopyPayload = (payload: any) => {
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
    navigator.clipboard.writeText(text);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="bg-[#0a0a0f] border border-zinc-800/90 rounded-2xl p-4 shadow-2xl space-y-4 font-mono text-xs">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
              Reasoning Chain Visualizer Dashboard
              <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-indigo-500/20 text-indigo-300 font-normal">
                {nodes.length} Tool Execution Nodes
              </span>
            </h3>
            <p className="text-[11px] text-zinc-400 font-sans">
              Node decision map & dependency flow for active session tool executions
            </p>
          </div>
        </div>

        {/* Filter Search & View Mode Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-0.5 rounded-lg">
            <button
              onClick={() => setViewMode('stepper')}
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
                viewMode === 'stepper' ? 'bg-indigo-600 text-white font-bold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Stepper Flow
            </button>
            <button
              onClick={() => setViewMode('tree')}
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
                viewMode === 'tree' ? 'bg-indigo-600 text-white font-bold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Node Tree View
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Filter tool execution..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-200 focus:outline-none focus:border-indigo-500/60 placeholder:text-zinc-600"
            />
          </div>
        </div>
      </div>

      {/* Nodes Stepper / Tree View Chain with Dependency Edges */}
      <div className="relative flex items-center justify-between gap-2 overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-zinc-800">
        {filteredNodes.map((node, index) => {
          const isSelected = node.id === selectedNodeId;
          const isHovered = node.id === hoveredNodeId;
          const badge = getCategoryBadge(node.category);

          return (
            <React.Fragment key={node.id}>
              {/* Tool Execution Node Card */}
              <button
                onClick={() => setSelectedNodeId(node.id)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                className={`flex-1 min-w-[170px] p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                  isSelected
                    ? 'bg-zinc-900 border-indigo-500 ring-1 ring-indigo-500/50 shadow-lg shadow-indigo-500/10'
                    : isHovered
                    ? 'bg-zinc-900/90 border-indigo-500/60 shadow-md'
                    : 'bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-[9px] font-mono font-bold text-zinc-400 flex items-center gap-1">
                    {getToolIcon(node.toolName)}
                    {node.toolName}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-mono border ${badge.color}`}>
                    {badge.label}
                  </span>
                </div>

                <h4 className="text-xs font-semibold text-zinc-200 truncate mb-1">{node.title}</h4>

                <div className="flex items-center justify-between text-[9.5px] text-zinc-400 font-mono pt-1">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    {(node.confidenceScore * 100).toFixed(0)}%
                  </span>
                  {node.timeTakenMs && <span>{node.timeTakenMs}ms</span>}
                </div>

                {/* Dependency Edge Indicator Tag */}
                {node.dependsOnNodeId && (
                  <div className="mt-1.5 pt-1 border-t border-zinc-800/60 flex items-center gap-1 text-[8.5px] text-indigo-400 font-mono">
                    <ArrowRight className="w-2.5 h-2.5" />
                    <span>Depends on: {node.dependsOnNodeId}</span>
                  </div>
                )}

                {/* Hover JSON Preview Card Tooltip */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.95 }}
                      className="absolute bottom-full left-0 mb-2 w-72 p-3 bg-zinc-950 border border-indigo-500/60 rounded-xl shadow-2xl z-50 pointer-events-none font-mono text-[9.5px] space-y-2 backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between text-indigo-300 font-bold border-b border-zinc-800 pb-1">
                        <span className="flex items-center gap-1">
                          <FileJson className="w-3 h-3 text-indigo-400" />
                          Hover Raw JSON Preview
                        </span>
                        <span className="text-zinc-500">{node.toolName}</span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-zinc-400 uppercase font-semibold text-[8.5px]">Input JSON Preview:</span>
                        <pre className="p-1.5 rounded bg-[#040406] border border-zinc-900 text-indigo-300 overflow-hidden text-ellipsis whitespace-nowrap max-h-12">
                          <code>
                            {typeof node.rawInputPayload === 'string'
                              ? node.rawInputPayload
                              : JSON.stringify(node.rawInputPayload || {})}
                          </code>
                        </pre>
                      </div>

                      <div className="space-y-1">
                        <span className="text-zinc-400 uppercase font-semibold text-[8.5px]">Output JSON Preview:</span>
                        <pre className="p-1.5 rounded bg-[#040406] border border-zinc-900 text-emerald-300 overflow-hidden text-ellipsis whitespace-nowrap max-h-12">
                          <code>
                            {typeof node.rawOutputPayload === 'string'
                              ? node.rawOutputPayload
                              : JSON.stringify(node.rawOutputPayload || {})}
                          </code>
                        </pre>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>

              {/* Visual Dependency Arrow Connector */}
              {index < filteredNodes.length - 1 && (
                <div className="shrink-0 flex items-center text-zinc-600 px-1">
                  <ArrowRight className="w-4 h-4 text-indigo-500/60" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Selected Node Inspector Drawer (Raw Input/Output Logs) */}
      {selectedNode && (
        <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-4 space-y-3">
          {/* Node Header & View Tabs */}
          <div className="flex items-center justify-between text-zinc-300 border-b border-zinc-800/60 pb-3 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span className="font-bold text-indigo-300 text-sm">
                  Tool Node: {selectedNode.toolName} ({selectedNode.title})
                </span>
              </div>

              {/* Snapshot & Branch Button */}
              <button
                onClick={() => handleCaptureSnapshot(selectedNode)}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer shadow"
                title="Capture full agentic state snapshot (tool logs, context weights, temperature) and branch alternative reasoning flow"
              >
                <Camera className="w-3 h-3 text-emerald-400" />
                <span>Capture Snapshot & Branch</span>
              </button>
            </div>

            {/* Drill-down Payload View Tabs */}
            <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('summary')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                  activeTab === 'summary'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Reasoning Summary ("Why")</span>
              </button>

              <button
                onClick={() => setActiveTab('traces')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                  activeTab === 'traces'
                    ? 'bg-indigo-600 text-white font-bold shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Terminal className="w-3 h-3" />
                <span>Traces</span>
              </button>

              <button
                onClick={() => setActiveTab('input_json')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                  activeTab === 'input_json'
                    ? 'bg-indigo-600 text-white font-bold shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <FileJson className="w-3 h-3" />
                <span>Raw Input Payload</span>
              </button>

              <button
                onClick={() => setActiveTab('output_json')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                  activeTab === 'output_json'
                    ? 'bg-indigo-600 text-white font-bold shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Code className="w-3 h-3" />
                <span>Raw Output Payload</span>
              </button>
            </div>
          </div>

          {/* Tab 0: High-Level Natural Language Reasoning Summary */}
          {activeTab === 'summary' && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-950/40 via-zinc-900/60 to-zinc-950 border border-indigo-500/30 space-y-3 font-sans text-xs">
              <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
                <span className="font-mono text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Synthesized Agentic Decision Rationale ("Why")
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Synthesized across {nodes.length} logic nodes
                </span>
              </div>

              <p className="text-zinc-200 leading-relaxed font-sans">
                <strong>Executive Decision Synthesis:</strong> The AI agent executed a sequential, safety-first refactoring strategy across {nodes.length} logic steps. First, it analyzed prompt intent and retrieved the active memory context. Then, it audited React 18 DOM hierarchy and TypeScript interfaces before applying AST code mutations. Finally, it verified complete applet compilation to ensure zero runtime hydration errors.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] pt-1">
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                  <span className="text-indigo-400 font-bold block">1. Intent Alignment</span>
                  <p className="text-zinc-400 text-[10px] font-sans">Preserved single-view layout boundaries and strict scope discipline.</p>
                </div>
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                  <span className="text-purple-400 font-bold block">2. Security & Hydration</span>
                  <p className="text-zinc-400 text-[10px] font-sans">Verified non-nesting of block tags inside paragraph elements before patching.</p>
                </div>
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                  <span className="text-emerald-400 font-bold block">3. Build Verification</span>
                  <p className="text-zinc-400 text-[10px] font-sans">Confirmed zero-error Vite build execution and CommonJS backend bundle.</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 1: Execution Traces */}
          {activeTab === 'traces' && (
            <div className="space-y-3">
              <p className="text-zinc-300 font-sans leading-relaxed text-xs">{selectedNode.description}</p>

              {selectedNode.details && selectedNode.details.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">
                    Step Execution Traces:
                  </span>
                  <ul className="space-y-1">
                    {selectedNode.details.map((detail, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-zinc-300 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400/80" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Raw Input Payload */}
          {activeTab === 'input_json' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Intermediate Tool Input Payload</span>
                <button
                  onClick={() => handleCopyPayload(selectedNode.rawInputPayload)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                >
                  {copiedPayload ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <pre className="p-3 rounded-lg bg-[#040406] border border-zinc-900 text-[11px] text-indigo-300 overflow-x-auto leading-relaxed">
                <code>
                  {typeof selectedNode.rawInputPayload === 'string'
                    ? selectedNode.rawInputPayload
                    : JSON.stringify(selectedNode.rawInputPayload || {}, null, 2)}
                </code>
              </pre>
            </div>
          )}

          {/* Tab 3: Raw Output Payload */}
          {activeTab === 'output_json' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Intermediate Tool Output Result Payload</span>
                <button
                  onClick={() => handleCopyPayload(selectedNode.rawOutputPayload)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                >
                  {copiedPayload ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <pre className="p-3 rounded-lg bg-[#040406] border border-zinc-900 text-[11px] text-emerald-300 overflow-x-auto leading-relaxed">
                <code>
                  {typeof selectedNode.rawOutputPayload === 'string'
                    ? selectedNode.rawOutputPayload
                    : JSON.stringify(selectedNode.rawOutputPayload || {}, null, 2)}
                </code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
