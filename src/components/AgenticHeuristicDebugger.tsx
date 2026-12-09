import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sliders, Gauge, Cpu, Brain, Flame, Sparkles, X, RotateCcw, Zap, Check, ShieldAlert } from 'lucide-react';

interface HeuristicConfig {
  aggressivenessWeight: number; // 0 to 100
  contextThreshold: number; // 0.1 to 1.0
  temperature: number; // 0.0 to 1.0
  maxDepth: number; // 1 to 10
  silentYieldDelayMs: number; // 0 to 2000
  autoPruneLowRelevance: boolean;
  predictiveBranchingThreshold: number; // 0 to 100
}

const DEFAULT_CONFIG: HeuristicConfig = {
  aggressivenessWeight: 75,
  contextThreshold: 0.45,
  temperature: 0.2,
  maxDepth: 6,
  silentYieldDelayMs: 300,
  autoPruneLowRelevance: true,
  predictiveBranchingThreshold: 80,
};

interface AgenticHeuristicDebuggerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChange?: (config: HeuristicConfig) => void;
}

export const AgenticHeuristicDebugger: React.FC<AgenticHeuristicDebuggerProps> = ({
  isOpen,
  onClose,
  onConfigChange,
}) => {
  const [config, setConfig] = useState<HeuristicConfig>(DEFAULT_CONFIG);
  const [isSaved, setIsSaved] = useState(false);

  if (!isOpen) return null;

  const handleChange = <K extends keyof HeuristicConfig>(key: K, value: HeuristicConfig[K]) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    if (onConfigChange) {
      onConfigChange(next);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
    if (onConfigChange) onConfigChange(DEFAULT_CONFIG);
  };

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-[#0a0a10] border border-cyan-500/40 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col font-sans"
        >
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-cyan-950/60 via-zinc-900 to-zinc-950 border-b border-cyan-900/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400">
                <Sliders className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                  Agentic Heuristic Debugger
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    Real-time Threshold Control
                  </span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Tune reasoning aggressiveness, temperature, context pruning, and tool triggering heuristics.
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

          {/* Controls Grid */}
          <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto font-mono text-xs">
            {/* 1. Aggressiveness Weight */}
            <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-200 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  Reasoning Aggressiveness Weight
                </span>
                <span className="text-amber-300 font-bold">{config.aggressivenessWeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={config.aggressivenessWeight}
                onChange={(e) => handleChange('aggressivenessWeight', Number(e.target.value))}
                className="w-full accent-amber-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-zinc-400 font-sans">
                Higher values force deeper recursive reasoning steps. Lower values prioritize fast direct outputs.
              </p>
            </div>

            {/* 2. Context Pruning Threshold */}
            <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-200 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-cyan-400" />
                  Context Memory Filter Threshold
                </span>
                <span className="text-cyan-300 font-bold">{(config.contextThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={config.contextThreshold}
                onChange={(e) => handleChange('contextThreshold', Number(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-zinc-400 font-sans">
                Artifacts with relevance score below this threshold will be pruned automatically from context buffer.
              </p>
            </div>

            {/* 3. Model Sampling Temperature */}
            <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-200 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-indigo-400" />
                  Agent Sampling Temperature
                </span>
                <span className="text-indigo-300 font-bold">{config.temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={config.temperature}
                onChange={(e) => handleChange('temperature', Number(e.target.value))}
                className="w-full accent-indigo-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-zinc-400 font-sans">
                Controls architectural creativity. 0.0 is strictly deterministic; 1.0 encourages structural exploration.
              </p>
            </div>

            {/* 4. Toggles Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="font-bold text-zinc-200 block text-[11px]">Auto Context Pruning</span>
                  <span className="text-[10px] text-zinc-400 font-sans block">Drop noisy artifacts</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.autoPruneLowRelevance}
                  onChange={(e) => handleChange('autoPruneLowRelevance', e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="font-bold text-zinc-200 block text-[11px]">Silent Yield Delay</span>
                  <span className="text-[10px] text-zinc-400 font-sans block">{config.silentYieldDelayMs}ms delay</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="100"
                  value={config.silentYieldDelayMs}
                  onChange={(e) => handleChange('silentYieldDelayMs', Number(e.target.value))}
                  className="w-20 accent-indigo-400 h-1 bg-zinc-800 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-zinc-950 border-t border-zinc-800/80 flex items-center justify-between">
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Heuristics</span>
            </button>

            <button
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-950/40 transition-all cursor-pointer"
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>{isSaved ? 'Heuristics Applied!' : 'Apply Heuristics'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
