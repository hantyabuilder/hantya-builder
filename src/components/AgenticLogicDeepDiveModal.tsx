import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, AlertOctagon, RefreshCw, Zap, Clock, ShieldAlert, X, ChevronRight, Activity, Filter, Sparkles, Layers } from 'lucide-react';

export interface DeepDiveNode {
  id: string;
  toolName: string;
  stepTitle: string;
  tokenCost: number; // e.g. 1450
  latencyMs: number; // e.g. 1200
  isRecursiveLoop?: boolean;
  isHighLatency?: boolean;
  intensity: 'critical' | 'high' | 'medium' | 'low'; // heatmap category
  explanation: string;
}

interface AgenticLogicDeepDiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes?: DeepDiveNode[];
}

const DEFAULT_NODES: DeepDiveNode[] = [
  {
    id: 'dd-1',
    toolName: 'AST Code Parser',
    stepTitle: 'Full Dependency Graph Extraction',
    tokenCost: 1850,
    latencyMs: 1420,
    isHighLatency: true,
    intensity: 'critical',
    explanation: 'High latency detected: Parsing AST across 12 deeply nested TypeScript modules without caching.',
  },
  {
    id: 'dd-2',
    toolName: 'DOM Hydration Checker',
    stepTitle: 'Recursive Paragraph Tag Audit',
    tokenCost: 1200,
    latencyMs: 980,
    isRecursiveLoop: true,
    intensity: 'high',
    explanation: 'Recursive logic loop flagged: Evaluated React 18 paragraph nesting validation 4 times in a single pass.',
  },
  {
    id: 'dd-3',
    toolName: 'Security Scanner',
    stepTitle: 'Vulnerability Import Scan',
    tokenCost: 450,
    latencyMs: 220,
    intensity: 'medium',
    explanation: 'Standard execution: Validated external package imports against zero-trust policy.',
  },
  {
    id: 'dd-4',
    toolName: 'Contextizer',
    stepTitle: 'Vector RAG Search',
    tokenCost: 320,
    latencyMs: 180,
    intensity: 'low',
    explanation: 'Optimal execution: Retrieved top 3 memory nodes with 94% relevance match.',
  },
];

export const AgenticLogicDeepDiveModal: React.FC<AgenticLogicDeepDiveModalProps> = ({
  isOpen,
  onClose,
  nodes = DEFAULT_NODES,
}) => {
  const [selectedNode, setSelectedNode] = useState<DeepDiveNode>(nodes[0]);
  const [filterMode, setFilterMode] = useState<'all' | 'bottlenecks'>('all');

  if (!isOpen) return null;

  const filteredNodes = nodes.filter((n) => {
    if (filterMode === 'bottlenecks') {
      return n.isHighLatency || n.isRecursiveLoop || n.intensity === 'critical';
    }
    return true;
  });

  const getHeatmapBg = (intensity: DeepDiveNode['intensity']) => {
    switch (intensity) {
      case 'critical':
        return 'bg-rose-950/80 border-rose-500/60 text-rose-300 shadow-rose-950/50';
      case 'high':
        return 'bg-amber-950/80 border-amber-500/60 text-amber-300 shadow-amber-950/50';
      case 'medium':
        return 'bg-indigo-950/80 border-indigo-500/60 text-indigo-300 shadow-indigo-950/50';
      default:
        return 'bg-zinc-900/80 border-zinc-800 text-zinc-400';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-[#0a0a10] border border-indigo-500/40 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[85vh] font-sans"
        >
          {/* Modal Header */}
          <div className="p-4 bg-gradient-to-r from-rose-950/60 via-zinc-900 to-zinc-950 border-b border-indigo-900/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400">
                <Flame className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                  Agentic Logic Deep-Dive
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Token Heatmap & Bottleneck Audit
                  </span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Flags recursive logic loops, token-heavy steps, and high-latency tool execution bottlenecks.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Controls Bar */}
          <div className="px-4 py-2.5 bg-zinc-950 border-b border-zinc-800/80 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-zinc-400">View Filter:</span>
              <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  All Logic Nodes ({nodes.length})
                </button>
                <button
                  onClick={() => setFilterMode('bottlenecks')}
                  className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 ${
                    filterMode === 'bottlenecks'
                      ? 'bg-rose-600 text-white font-bold'
                      : 'text-rose-400 hover:text-rose-200'
                  }`}
                >
                  <AlertOctagon className="w-3 h-3" />
                  <span>Bottlenecks Only ({nodes.filter((n) => n.isHighLatency || n.isRecursiveLoop).length})</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Critical (&gt;1.5k tok)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> High (&gt;1k tok)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500" /> Medium
              </span>
            </div>
          </div>

          {/* Modal Content Grid */}
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-800/80">
            {/* Heatmap Node Grid */}
            <div className="p-4 overflow-y-auto space-y-3">
              <span className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                Reasoning Chain Token Heatmap
              </span>

              <div className="grid grid-cols-1 gap-2.5">
                {filteredNodes.map((node) => {
                  const isSelected = selectedNode?.id === node.id;
                  return (
                    <motion.div
                      key={node.id}
                      whileHover={{ scale: 1.01 }}
                      onClick={() => setSelectedNode(node)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${getHeatmapBg(
                        node.intensity
                      )} ${isSelected ? 'ring-2 ring-indigo-400 scale-[1.01]' : 'hover:opacity-90'}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs font-mono">{node.toolName}</span>
                          {node.isRecursiveLoop && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-rose-500/30 text-rose-200 border border-rose-500/40 flex items-center gap-1">
                              <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Recursive Loop
                            </span>
                          )}
                          {node.isHighLatency && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-amber-500/30 text-amber-200 border border-amber-500/40 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" /> High Latency
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-300 font-sans truncate">{node.stepTitle}</p>
                      </div>

                      <div className="text-right shrink-0 font-mono text-xs">
                        <div className="font-bold">{node.tokenCost} tok</div>
                        <div className="text-[10px] text-zinc-400">{node.latencyMs}ms</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Selected Node Bottleneck Breakdown Panel */}
            <div className="p-4 bg-zinc-950/60 overflow-y-auto space-y-4 font-mono text-xs">
              <div className="border-b border-zinc-800 pb-2 flex items-center justify-between">
                <span className="text-indigo-300 font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  Bottleneck Audit & Recommendation
                </span>
                <span className="text-[10px] text-zinc-500">Node ID: {selectedNode.id}</span>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-zinc-500 text-[10px] uppercase block">Tool Execution</span>
                  <p className="text-sm font-bold text-zinc-100">{selectedNode.toolName}</p>
                  <p className="text-xs text-zinc-300 font-sans mt-0.5">{selectedNode.stepTitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1">
                    <span className="text-zinc-500 text-[10px] uppercase flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-400" /> Token Cost
                    </span>
                    <span className="text-lg font-bold text-amber-300">{selectedNode.tokenCost} tok</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1">
                    <span className="text-zinc-500 text-[10px] uppercase flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-400" /> Execution Latency
                    </span>
                    <span className="text-lg font-bold text-emerald-300">{selectedNode.latencyMs}ms</span>
                  </div>
                </div>

                {/* Explanation */}
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 space-y-1 font-sans">
                  <span className="text-[10px] font-mono uppercase font-bold text-rose-300 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Cause Analysis
                  </span>
                  <p className="text-xs text-zinc-200 leading-relaxed">{selectedNode.explanation}</p>
                </div>

                {/* Optimization Suggestion */}
                <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 space-y-1 font-sans">
                  <span className="text-[10px] font-mono uppercase font-bold text-indigo-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Optimization Action
                  </span>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {selectedNode.isRecursiveLoop
                      ? 'Cache DOM AST hierarchy prior to invocation to avoid repeated recursive graph traversals.'
                      : selectedNode.isHighLatency
                      ? 'Apply incremental diffing to process only changed code blocks rather than full-file AST re-parsing.'
                      : 'Step running optimally. No optimization required.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
