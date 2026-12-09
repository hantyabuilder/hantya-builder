import React, { useState } from 'react';
import { Brain, Sparkles, CheckCircle2, History, Network, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface AgenticLogicOptimizerProps {
  onRunOptimization?: () => void;
  artifactsCount?: number;
}

export const AgenticLogicOptimizer: React.FC<AgenticLogicOptimizerProps> = ({
  onRunOptimization,
  artifactsCount = 4,
}) => {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [lastOptimizedAt, setLastOptimizedAt] = useState<string | null>(null);

  const handleOptimize = () => {
    setIsOptimizing(true);
    setTimeout(() => {
      setIsOptimizing(false);
      setLastOptimizedAt(new Date().toLocaleTimeString());
      if (onRunOptimization) onRunOptimization();
    }, 1200);
  };

  return (
    <div className="bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-zinc-950 border border-indigo-500/30 rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 relative">
          <Brain className="w-5 h-5" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 ring-2 ring-zinc-950 animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-mono font-bold text-zinc-100 uppercase tracking-wider">
              Agentic Logic Optimizer
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
              Active Synthesis Engine
            </span>
          </div>
          <p className="text-[11px] text-zinc-300 font-sans mt-0.5">
            Proactively reviewing Artifact History & Context Memory Map ({artifactsCount} active code states)
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {lastOptimizedAt && (
          <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            Optimized at {lastOptimizedAt}
          </span>
        )}

        <button
          onClick={handleOptimize}
          disabled={isOptimizing}
          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 cursor-pointer border border-indigo-400/30"
        >
          {isOptimizing ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Synthesizing...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Optimize Logic & History</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
