import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Network, FileCode, MessageSquare, Box, Activity, Flame, Sliders, Pin, Lock, Bookmark, Sparkles, Check, Plus, Trash2, Zap, Waves, Radio } from 'lucide-react';

interface MemoryNode {
  id: string;
  type: 'code' | 'prompt' | 'artifact' | 'context';
  label: string;
  relevance: number; // 0 to 1
  isPinned?: boolean;
  x?: number;
  y?: number;
}

interface MemoryLink {
  source: string;
  target: string;
  weight: number;
}

interface ContextPreset {
  id: string;
  name: string;
  weights: Record<string, number>;
}

interface AgenticMemoryMapProps {
  nodes: MemoryNode[];
  links: MemoryLink[];
  onRelevanceChange?: (nodeId: string, newRelevance: number) => void;
}

const DEFAULT_PRESETS: ContextPreset[] = [
  {
    id: 'preset-perf',
    name: 'Performance Focused',
    weights: { n1: 1.0, n2: 0.9, n3: 0.6, n4: 0.3, n5: 0.4 },
  },
  {
    id: 'preset-a11y',
    name: 'Accessibility Focused',
    weights: { n1: 0.7, n2: 0.8, n3: 1.0, n4: 0.9, n5: 0.8 },
  },
  {
    id: 'preset-security',
    name: 'Security Audit Focus',
    weights: { n1: 1.0, n2: 0.5, n3: 0.7, n4: 0.8, n5: 0.9 },
  },
];

export const AgenticMemoryMap: React.FC<AgenticMemoryMapProps> = ({
  nodes,
  links,
  onRelevanceChange,
}) => {
  const [layoutNodes, setLayoutNodes] = useState<MemoryNode[]>([]);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set(['n1']));
  const [presets, setPresets] = useState<ContextPreset[]>(DEFAULT_PRESETS);
  const [activePresetId, setActivePresetId] = useState<string>('preset-perf');
  const [simulatingNodeId, setSimulatingNodeId] = useState<string | null>(null);
  const [prunedNodeIds, setPrunedNodeIds] = useState<Set<string>>(new Set());
  const [newPresetName, setNewPresetName] = useState<string>('');
  const [isSavingPreset, setIsSavingPreset] = useState<boolean>(false);

  const handlePruneLowRelevance = () => {
    const lowRelevanceIds = layoutNodes.filter((n) => n.relevance < 0.5 && !n.isPinned).map((n) => n.id);
    setPrunedNodeIds((prev) => {
      const next = new Set(prev);
      lowRelevanceIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const triggerSimulation = (nodeId: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setSimulatingNodeId(nodeId);
    setTimeout(() => setSimulatingNodeId(null), 3000);
  };

  useEffect(() => {
    const radius = 110;
    const centerX = 200;
    const centerY = 150;

    const positioned = nodes.map((n, i) => {
      const angle = (i / nodes.length) * 2 * Math.PI;
      const isPinned = pinnedIds.has(n.id);
      return {
        ...n,
        relevance: isPinned ? 1.0 : n.relevance,
        isPinned,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    });
    setLayoutNodes(positioned);
  }, [nodes, pinnedIds]);

  const applyPreset = (preset: ContextPreset) => {
    setActivePresetId(preset.id);
    setLayoutNodes((prev) =>
      prev.map((n) => {
        const targetWeight = preset.weights[n.id] ?? n.relevance;
        if (onRelevanceChange) onRelevanceChange(n.id, targetWeight);
        return { ...n, relevance: targetWeight };
      })
    );
  };

  const handleSaveSnapshot = () => {
    if (!newPresetName.trim()) return;
    const currentWeights: Record<string, number> = {};
    layoutNodes.forEach((n) => {
      currentWeights[n.id] = n.relevance;
    });

    const newSnapshot: ContextPreset = {
      id: `snapshot-${Date.now()}`,
      name: newPresetName.trim(),
      weights: currentWeights,
    };

    setPresets((prev) => [...prev, newSnapshot]);
    setActivePresetId(newSnapshot.id);
    setNewPresetName('');
    setIsSavingPreset(false);
  };

  const togglePin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        handleWeightChange(id, 1.0);
      }
      return next;
    });
  };

  const handleWeightChange = (id: string, val: number) => {
    setLayoutNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, relevance: val } : n))
    );
    if (onRelevanceChange) {
      onRelevanceChange(id, val);
    }
  };

  const getNodeColor = (type: string, relevance: number) => {
    const opacity = 0.4 + relevance * 0.6;
    switch (type) {
      case 'code':
        return `rgba(56, 189, 248, ${opacity})`;
      case 'prompt':
        return `rgba(167, 139, 250, ${opacity})`;
      case 'artifact':
        return `rgba(52, 211, 153, ${opacity})`;
      default:
        return `rgba(156, 163, 175, ${opacity})`;
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'code':
        return <FileCode className="w-4 h-4 text-white" />;
      case 'prompt':
        return <MessageSquare className="w-4 h-4 text-white" />;
      case 'artifact':
        return <Box className="w-4 h-4 text-white" />;
      default:
        return <Activity className="w-4 h-4 text-white" />;
    }
  };

  // Find the node with the highest relevance weighting
  const maxRelevance = Math.max(...layoutNodes.map((n) => n.relevance), 0);

  return (
    <div
      className="bg-zinc-950/50 border border-zinc-800/80 rounded-xl p-4 overflow-hidden relative"
      style={{ height: '340px' }}
    >
      {/* Header with Context Snapshot Presets Selector */}
      <div className="absolute top-3 left-4 right-4 flex items-center justify-between z-10 pointer-events-none flex-wrap gap-2">
        <div className="flex items-center gap-2 pointer-events-auto">
          <Network className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider">
            Context Memory Map
          </span>
        </div>

        {/* Context Snapshot Presets Toolbar */}
        <div className="flex items-center gap-2 pointer-events-auto font-mono text-[10px]">
          <div className="flex items-center gap-1 bg-zinc-900/90 border border-zinc-800 px-2 py-1 rounded-lg backdrop-blur-md">
            <Bookmark className="w-3 h-3 text-indigo-400" />
            <select
              value={activePresetId}
              onChange={(e) => {
                const selected = presets.find((p) => p.id === e.target.value);
                if (selected) applyPreset(selected);
              }}
              className="bg-transparent text-zinc-200 border-none outline-none cursor-pointer pr-1"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id} className="bg-zinc-950 text-zinc-200">
                  Preset: {p.name}
                </option>
              ))}
            </select>
          </div>

          {!isSavingPreset ? (
            <button
              onClick={() => setIsSavingPreset(true)}
              className="px-2 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white font-bold transition-all cursor-pointer flex items-center gap-1 shadow"
              title="Save current relevance weighting setup as a named snapshot preset"
            >
              <Plus className="w-3 h-3" />
              <span>Snapshot</span>
            </button>
          ) : (
            <div className="flex items-center gap-1 bg-zinc-950 border border-indigo-500/60 p-0.5 rounded-lg">
              <input
                type="text"
                placeholder="Preset Name..."
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                className="bg-transparent px-1.5 py-0.5 text-[10px] text-zinc-200 outline-none w-24"
                autoFocus
              />
              <button
                onClick={handleSaveSnapshot}
                className="p-1 rounded bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Check className="w-2.5 h-2.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
            <Flame className="w-3 h-3 text-amber-400 animate-pulse" />
            <span className="hidden sm:inline">Strongest Influence Highlight Active</span>
          </div>
        </div>
      </div>

      {/* Connection Links & Dynamic Influence Trails */}
      <svg className="w-full h-full absolute inset-0 pointer-events-none">
        {links.map((link, i) => {
          const sourceNode = layoutNodes.find((n) => n.id === link.source);
          const targetNode = layoutNodes.find((n) => n.id === link.target);
          if (!sourceNode || !targetNode || sourceNode.x === undefined || targetNode.x === undefined)
            return null;

          const isHighInfluence = (sourceNode.relevance >= 0.7 || targetNode.relevance >= 0.7);

          return (
            <g key={i}>
              {/* Base Line */}
              <line
                x1={sourceNode.x}
                y1={sourceNode.y}
                x2={targetNode.x}
                y2={targetNode.y}
                stroke={isHighInfluence ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.2)'}
                strokeWidth={1 + link.weight * 3}
              />

              {/* Dynamic Pulsing Influence Trails for High Weight Artifacts */}
              {isHighInfluence && (
                <line
                  x1={sourceNode.x}
                  y1={sourceNode.y}
                  x2={targetNode.x}
                  y2={targetNode.y}
                  stroke="rgba(52, 211, 153, 0.8)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  className="animate-pulse"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Interactive Nodes */}
      {layoutNodes.map((node) => {
        const isStrongest = node.relevance === maxRelevance && maxRelevance > 0;
        const isSelected = activeNodeId === node.id;

        return (
          <motion.div
            key={node.id}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 z-10"
            style={{ left: node.x, top: node.y }}
          >
            {/* Pulsing Aura for Strongest Influence Node */}
            {isStrongest && (
              <span className="absolute w-14 h-14 rounded-full bg-amber-500/30 animate-ping -z-10" />
            )}

            {/* Ripple Simulation Wave Projection Effect */}
            {simulatingNodeId === node.id && (
              <>
                <span className="absolute w-24 h-24 rounded-full border-2 border-emerald-400/80 animate-ping -z-10" />
                <span className="absolute w-32 h-32 rounded-full border border-indigo-400/60 animate-pulse -z-10" />
              </>
            )}

            {/* Node Icon Circle */}
            <button
              onClick={() => setActiveNodeId(isSelected ? null : node.id)}
              className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110 relative cursor-pointer ${
                isStrongest ? 'ring-2 ring-amber-400 shadow-amber-500/50' : ''
              }`}
              style={{ backgroundColor: getNodeColor(node.type, node.relevance) }}
              title={`Click to adjust context weight for ${node.label}`}
            >
              {getIcon(node.type)}

              {/* Strongest Flame Badge Indicator */}
              {isStrongest && (
                <div className="absolute -top-2 -right-2 p-0.5 rounded-full bg-amber-500 text-zinc-950 font-bold shadow">
                  <Flame className="w-3 h-3" />
                </div>
              )}
            </button>

            {/* Node Label Badge with Progress Bar and Colored Glow Effect */}
            <div
              onClick={() => setActiveNodeId(isSelected ? null : node.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono whitespace-nowrap cursor-pointer transition-all flex flex-col gap-1 min-w-[100px] shadow-lg ${
                isStrongest
                  ? 'bg-amber-500/20 border border-amber-500/50 text-amber-200 font-bold shadow-amber-500/20 ring-1 ring-amber-400/40'
                  : node.relevance >= 0.7
                  ? 'bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 shadow-emerald-500/20'
                  : node.relevance >= 0.4
                  ? 'bg-indigo-950/70 border border-indigo-500/50 text-indigo-300 shadow-indigo-500/20'
                  : 'bg-zinc-900/90 border border-zinc-800 text-zinc-400 shadow-zinc-950'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="truncate max-w-[70px]">{node.label}</span>
                  {node.isPinned && (
                    <span className="p-0.5 rounded bg-cyan-500/20 text-cyan-300" title="Pinned in Persistent Memory Buffer">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => triggerSimulation(node.id, e)}
                    className="p-0.5 rounded text-zinc-500 hover:text-emerald-300 hover:bg-zinc-800 transition-all cursor-pointer"
                    title="Simulate Relevance Ripple Projection"
                  >
                    <Waves className="w-2.5 h-2.5" />
                  </button>
                  <button
                    onClick={(e) => togglePin(node.id, e)}
                    className={`p-0.5 rounded transition-all cursor-pointer ${
                      node.isPinned
                        ? 'bg-cyan-500 text-zinc-950 font-bold'
                        : 'text-zinc-500 hover:text-cyan-300 hover:bg-zinc-800'
                    }`}
                    title={node.isPinned ? 'Unpin from persistent memory buffer' : 'Pin artifact to persistent memory buffer'}
                  >
                    <Pin className="w-2.5 h-2.5" />
                  </button>
                  <span className="text-[9px] font-bold opacity-90">{(node.relevance * 100).toFixed(0)}%</span>
                </div>
              </div>

              {/* Token Budget Relevance Heat Map Overlay */}
              <div className="flex items-center justify-between text-[8px] text-zinc-400 font-mono pt-0.5 border-t border-zinc-800/60">
                <span className="text-zinc-500 uppercase">Token Budget:</span>
                <span className={`font-bold ${
                  node.relevance >= 0.7 ? 'text-amber-400' : node.relevance >= 0.4 ? 'text-indigo-300' : 'text-emerald-400'
                }`}>
                  ~{(Math.round(node.relevance * 2500)).toLocaleString()} tok ({(node.relevance * 35).toFixed(0)}% budget)
                </span>
              </div>

              {/* Real-time Relevance Weighting Score Progress Bar */}
              <div className="w-full h-1 bg-zinc-900/90 rounded-full overflow-hidden border border-zinc-800/80">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    isStrongest
                      ? 'bg-gradient-to-r from-amber-400 to-amber-300 shadow-sm shadow-amber-400'
                      : node.relevance >= 0.7
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      : node.relevance >= 0.4
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-400'
                      : 'bg-zinc-600'
                  }`}
                  style={{ width: `${node.relevance * 100}%` }}
                />
              </div>
            </div>

            {/* Draggable Relevance Steering Handle (Range Slider) */}
            {isSelected && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-2 rounded-xl bg-zinc-950 border border-indigo-500/50 shadow-2xl space-y-1.5 w-36 font-mono text-[9px] z-30"
              >
                <div className="flex items-center justify-between text-indigo-300 font-bold">
                  <span className="flex items-center gap-1">
                    <Sliders className="w-2.5 h-2.5" /> Context Weight
                  </span>
                  <span>{(node.relevance * 100).toFixed(0)}%</span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={node.relevance}
                  onChange={(e) => handleWeightChange(node.id, parseFloat(e.target.value))}
                  className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
                />

                <div className="flex justify-between text-[8px] text-zinc-500">
                  <span>0% (Ignore)</span>
                  <span>100% (Boost)</span>
                </div>
              </motion.div>
            )}
          </motion.div>
        );
      })}

      {layoutNodes.length === 0 && (
        <div className="w-full h-full flex items-center justify-center text-zinc-500 font-mono text-xs">
          Building context map...
        </div>
      )}

      {/* Dynamic Context Pruning Toolbar */}
      <div className="absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between bg-zinc-900/90 border border-zinc-800 p-2 rounded-xl backdrop-blur-md font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-zinc-300">
            {layoutNodes.filter((n) => n.relevance < 0.5 && !n.isPinned && !prunedNodeIds.has(n.id)).length} Low-Relevance Artifacts Detected
          </span>
        </div>

        <button
          onClick={handlePruneLowRelevance}
          className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-bold flex items-center gap-1 transition-all cursor-pointer shadow"
          title="Prune low-relevance artifacts to reduce context window noise and accelerate reasoning speed"
        >
          <Trash2 className="w-3 h-3 text-rose-400" />
          <span>Prune Low Relevance (-350 tok)</span>
        </button>
      </div>
    </div>
  );
};
