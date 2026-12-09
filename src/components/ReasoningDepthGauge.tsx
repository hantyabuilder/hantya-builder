import React from 'react';
import { Gauge, Sparkles, Cpu, Layers } from 'lucide-react';

interface ReasoningDepthGaugeProps {
  stepCount?: number;
  totalDepthLevel?: 'Standard' | 'Deep' | 'Ultra Thought';
  timeTakenSec?: number;
}

export const ReasoningDepthGauge: React.FC<ReasoningDepthGaugeProps> = ({
  stepCount = 5,
  totalDepthLevel = 'Deep',
  timeTakenSec = 1.2,
}) => {
  // Compute percentage depth (e.g., max 10 steps = 100%)
  const percentage = Math.min(Math.round((stepCount / 10) * 100), 100);

  return (
    <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-3.5 flex items-center justify-between gap-4 font-mono text-xs">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
          <Gauge className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-zinc-200 uppercase tracking-wider text-[11px]">
              Reasoning Depth Gauge
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-semibold">
              {totalDepthLevel} Thinking
            </span>
          </div>
          <p className="text-[10px] text-zinc-400 font-sans mt-0.5">
            Transparency into agentic steps processed for active response
          </p>
        </div>
      </div>

      {/* Visual Meter */}
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold">
            <Sparkles className="w-3 h-3" />
            <span>{stepCount} Logic Steps</span>
            <span className="text-zinc-500 font-normal">({percentage}%)</span>
          </div>
          <div className="w-28 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        <div className="hidden sm:flex flex-col text-right text-[10px] text-zinc-500 border-l border-zinc-800 pl-3">
          <span>Latency: {timeTakenSec}s</span>
          <span className="text-emerald-400 font-semibold">Synthesized</span>
        </div>
      </div>
    </div>
  );
};
