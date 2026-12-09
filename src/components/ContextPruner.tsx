import React, { useState } from 'react';
import { Scissors, Loader2, CheckCircle } from 'lucide-react';
import { pruneContext } from '../utils/contextPruner';
import { ChatSession } from '../types';

export const ContextPruner: React.FC<{ session: ChatSession; onUpdate: (updated: ChatSession) => void }> = ({ session, onUpdate }) => {
  const [status, setStatus] = useState<'idle' | 'pruning' | 'done'>('idle');

  const handlePrune = () => {
    setStatus('pruning');
    setTimeout(() => {
      const pruned = pruneContext(session);
      onUpdate(pruned);
      setStatus('done');
      setTimeout(() => setStatus('idle'), 2000);
    }, 1000);
  };

  return (
    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
          <Scissors className="w-3.5 h-3.5" />
          Context Pruner
        </div>
        <button 
            onClick={handlePrune} 
            disabled={status !== 'idle'}
            className="text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
        >
          {status === 'pruning' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
        </button>
      </div>
      
      <div className="flex items-center gap-2 text-[11px] font-mono">
        {status === 'idle' && <span className="text-zinc-500">Ready to optimize</span>}
        {status === 'done' && <><CheckCircle className="w-3 h-3 text-emerald-500" /> <span className="text-emerald-400">Context optimized.</span></>}
      </div>
    </div>
  );
};
