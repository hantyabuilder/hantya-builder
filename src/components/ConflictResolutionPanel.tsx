import React from 'react';
import { AgentConflict } from '../types';
import { AlertTriangle, Check, X } from 'lucide-react';

export const ConflictResolutionPanel: React.FC<{
  conflicts: AgentConflict[];
  onResolve: (id: string, resolvedContent: string) => void;
}> = ({ conflicts, onResolve }) => {
  if (conflicts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 max-h-[80vh] bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col">
      <div className="p-4 bg-zinc-900 border-b border-zinc-800 flex items-center gap-2 text-amber-500 font-bold">
        <AlertTriangle className="w-5 h-5" />
        Agent Conflict Detected ({conflicts.length})
      </div>
      <div className="overflow-y-auto p-4 space-y-4">
        {conflicts.map(conflict => (
          <div key={conflict.id} className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 text-xs space-y-2">
            <div className="font-bold text-zinc-300">File: {conflict.file}</div>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => onResolve(conflict.id, conflict.contentA)}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded text-left"
              >
                <div className="text-zinc-500 mb-1">{conflict.agentA}</div>
                <pre className="font-mono text-[10px] whitespace-pre-wrap">{conflict.contentA}</pre>
              </button>
              <button 
                onClick={() => onResolve(conflict.id, conflict.contentB)}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded text-left"
              >
                <div className="text-zinc-500 mb-1">{conflict.agentB}</div>
                <pre className="font-mono text-[10px] whitespace-pre-wrap">{conflict.contentB}</pre>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
