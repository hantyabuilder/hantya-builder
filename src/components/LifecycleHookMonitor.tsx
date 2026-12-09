import React from 'react';
import { Clock, Loader2, PlayCircle, GitCommit } from 'lucide-react';

interface AgentLifecycle {
  id: string;
  name: string;
  status: 'initialized' | 'working' | 'awaiting';
}

export const LifecycleHookMonitor: React.FC<{ agents: AgentLifecycle[] }> = ({ agents }) => {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3 space-y-3">
      <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
        <Clock className="w-3.5 h-3.5 text-zinc-500" />
        Agent Lifecycle Monitor
      </div>
      
      <div className="space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center justify-between text-[11px] font-mono border-b border-zinc-800/50 pb-1 last:border-0 last:pb-0">
            <span className="text-zinc-300">{agent.name}</span>
            <div className="flex items-center gap-1.5">
              {agent.status === 'initialized' && <GitCommit className="w-3 h-3 text-zinc-400" />}
              {agent.status === 'working' && <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />}
              {agent.status === 'awaiting' && <PlayCircle className="w-3 h-3 text-amber-500" />}
              <span className={`capitalize ${
                agent.status === 'working' ? 'text-indigo-400' : 
                agent.status === 'awaiting' ? 'text-amber-500' : 'text-zinc-500'
              }`}>
                {agent.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
