import React, { useState } from 'react';
import { Sliders, Layers, FileCode, Check, RefreshCw } from 'lucide-react';
import { CodeArtifact } from '../types';

interface ArtifactWeight {
  filename: string;
  weight: number; // 0 to 2 (0x to 2x relevance)
  isPinned: boolean;
}

interface ContextRelevanceTunerProps {
  artifacts?: CodeArtifact[];
  onWeightsChange?: (weights: Record<string, number>) => void;
}

export const ContextRelevanceTuner: React.FC<ContextRelevanceTunerProps> = ({
  artifacts = [],
}) => {
  const [weights, setWeights] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    artifacts.forEach((art) => {
      initial[art.filename || art.id] = 1.0; // default 1x
    });
    // Fallbacks if artifacts empty
    if (artifacts.length === 0) {
      initial['App.tsx'] = 1.5;
      initial['ChatWorkspace.tsx'] = 1.8;
      initial['ArtifactViewer.tsx'] = 1.2;
    }
    return initial;
  });

  const handleWeightChange = (filename: string, val: number) => {
    setWeights((prev) => ({
      ...prev,
      [filename]: val,
    }));
  };

  const handleReset = () => {
    const resetWeights: Record<string, number> = {};
    Object.keys(weights).forEach((key) => {
      resetWeights[key] = 1.0;
    });
    setWeights(resetWeights);
  };

  const getWeightLabel = (val: number) => {
    if (val === 0) return 'Excluded (0x)';
    if (val < 1) return `Diminished (${val.toFixed(1)}x)`;
    if (val === 1) return 'Standard (1.0x)';
    return `Boosted (${val.toFixed(1)}x)`;
  };

  const getWeightBadgeColor = (val: number) => {
    if (val === 0) return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    if (val < 1) return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    if (val === 1) return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-bold';
  };

  const items = artifacts.length > 0
    ? artifacts.map((a) => a.filename || a.id)
    : Object.keys(weights);

  return (
    <div className="bg-[#0a0a0f] border border-zinc-800/90 rounded-2xl p-4 shadow-2xl space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
              Context Relevance Tuner
            </h3>
            <p className="text-[11px] text-zinc-400 font-sans">
              Steer AI context window focus during complex refactors
            </p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset Weights</span>
        </button>
      </div>

      <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
        {items.map((filename) => {
          const val = weights[filename] ?? 1.0;

          return (
            <div
              key={filename}
              className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <div className="flex items-center gap-2 text-zinc-200 truncate">
                  <FileCode className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="font-semibold truncate">{filename}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] border ${getWeightBadgeColor(val)}`}>
                  {getWeightLabel(val)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-zinc-400">0x</span>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={val}
                  onChange={(e) => handleWeightChange(filename, parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <span className="text-[10px] font-mono text-zinc-400">2x</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
