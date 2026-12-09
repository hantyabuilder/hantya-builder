import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, AlertTriangle, Sparkles, CheckCircle2 } from 'lucide-react';

export interface TurnEfficiencyData {
  turnNumber: number;
  efficiencyScore: number; // 0 to 100%
  thinkingTokens: number;
  outputTokens: number;
  label: string;
}

interface ReasoningEfficiencySparklineProps {
  turns?: TurnEfficiencyData[];
}

const DEFAULT_10_TURNS: TurnEfficiencyData[] = [
  { turnNumber: 1, efficiencyScore: 78, thinkingTokens: 620, outputTokens: 850, label: 'Turn 1: Initial Intent' },
  { turnNumber: 2, efficiencyScore: 82, thinkingTokens: 580, outputTokens: 920, label: 'Turn 2: Context Retrieval' },
  { turnNumber: 3, efficiencyScore: 85, thinkingTokens: 510, outputTokens: 1100, label: 'Turn 3: Security & Hydration' },
  { turnNumber: 4, efficiencyScore: 54, thinkingTokens: 1850, outputTokens: 620, label: 'Turn 4: Complex Multi-file Refactor' },
  { turnNumber: 5, efficiencyScore: 88, thinkingTokens: 420, outputTokens: 1250, label: 'Turn 5: AST Verification' },
  { turnNumber: 6, efficiencyScore: 92, thinkingTokens: 380, outputTokens: 1400, label: 'Turn 6: Logic Optimizer' },
  { turnNumber: 7, efficiencyScore: 89, thinkingTokens: 410, outputTokens: 1350, label: 'Turn 7: Insight Panel Sync' },
  { turnNumber: 8, efficiencyScore: 94, thinkingTokens: 350, outputTokens: 1600, label: 'Turn 8: Node Mapping' },
  { turnNumber: 9, efficiencyScore: 91, thinkingTokens: 390, outputTokens: 1500, label: 'Turn 9: Context Steering' },
  { turnNumber: 10, efficiencyScore: 96, thinkingTokens: 320, outputTokens: 1800, label: 'Turn 10: Deep Analysis Audit (Active)' },
];

export const ReasoningEfficiencySparkline: React.FC<ReasoningEfficiencySparklineProps> = ({
  turns = DEFAULT_10_TURNS,
}) => {
  const [hoveredTurn, setHoveredTurn] = useState<TurnEfficiencyData | null>(turns[turns.length - 1]);

  // Calculate coordinates for SVG line mapping
  const width = 340;
  const height = 48;
  const paddingX = 12;
  const paddingY = 8;

  const points = turns.map((t, idx) => {
    const x = paddingX + (idx / (turns.length - 1)) * (width - paddingX * 2);
    // Y mapped so 100% is top (paddingY) and 0% is bottom (height - paddingY)
    const y = height - paddingY - ((t.efficiencyScore / 100) * (height - paddingY * 2));
    return { x, y, data: t };
  });

  const pathD = points.reduce(
    (acc, pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ''
  );

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  const avgEfficiency = (turns.reduce((sum, t) => sum + t.efficiencyScore, 0) / turns.length).toFixed(1);

  return (
    <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-2 font-mono text-xs">
      <div className="flex items-center justify-between text-[11px] text-zinc-300">
        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
          Reasoning Efficiency Trend (Last 10 Turns)
        </span>
        <span className="text-[10px] text-emerald-400 font-mono font-bold">
          10-Turn Avg: {avgEfficiency}%
        </span>
      </div>

      {/* Interactive SVG Sparkline */}
      <div className="h-16 w-full relative bg-[#040406] rounded-lg p-1.5 border border-zinc-900 flex items-center justify-center overflow-visible">
        <svg className="w-full h-full overflow-visible" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient id="efficiencySparklineGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          <path d={areaD} fill="url(#efficiencySparklineGrad)" />

          {/* Path Line */}
          <path
            d={pathD}
            fill="none"
            stroke="#818cf8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Points */}
          {points.map((pt, idx) => {
            const isHovered = hoveredTurn?.turnNumber === pt.data.turnNumber;
            const isLow = pt.data.efficiencyScore < 60;

            return (
              <g key={idx} className="cursor-pointer" onMouseEnter={() => setHoveredTurn(pt.data)}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5 : 3.5}
                  className={`transition-all duration-150 ${
                    isLow
                      ? 'fill-rose-500 stroke-rose-950 stroke-2'
                      : isHovered
                      ? 'fill-emerald-400 stroke-zinc-950 stroke-2'
                      : 'fill-indigo-400 stroke-zinc-950 stroke-2'
                  }`}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Hovered Turn Details */}
      <AnimatePresence mode="wait">
        {hoveredTurn && (
          <motion.div
            key={hoveredTurn.turnNumber}
            initial={{ opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800/80 flex items-center justify-between text-[10px]"
          >
            <div className="flex items-center gap-2">
              <span className="font-bold text-indigo-300">{hoveredTurn.label}</span>
              <span className="text-zinc-500">|</span>
              <span className="text-zinc-400">Thinking: {hoveredTurn.thinkingTokens} tok</span>
              <span className="text-zinc-400">Output: {hoveredTurn.outputTokens} tok</span>
            </div>

            <div className="flex items-center gap-1 font-bold">
              {hoveredTurn.efficiencyScore < 60 ? (
                <span className="text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {hoveredTurn.efficiencyScore}% (Low)
                </span>
              ) : (
                <span className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {hoveredTurn.efficiencyScore}%
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
