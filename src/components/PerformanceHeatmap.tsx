import React from 'react';

interface HeatmapNode {
  name: string;
  value: number; // 0 to 100
}

export const PerformanceHeatmap: React.FC<{ data: HeatmapNode[] }> = ({ data }) => {
  const getColor = (value: number) => {
    if (value < 25) return 'bg-emerald-900/40';
    if (value < 50) return 'bg-amber-900/40';
    if (value < 75) return 'bg-orange-900/40';
    return 'bg-rose-900/60';
  };

  return (
    <div className="space-y-2">
      <div className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest pl-1">Throughput Heatmap</div>
      <div className="grid grid-cols-4 gap-1 p-2 bg-zinc-900/50 border border-zinc-800/80 rounded-xl">
        {data.map((node) => (
          <div
            key={node.name}
            className={`h-8 rounded flex items-center justify-center text-[8px] font-bold ${getColor(node.value)} border border-zinc-700/50`}
            title={`${node.name}: ${node.value.toFixed(1)}%`}
          >
            {node.name.slice(0, 2)}
          </div>
        ))}
      </div>
    </div>
  );
};
