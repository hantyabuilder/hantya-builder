import React, { useState } from 'react';
import { RefreshCw, CheckCircle, AlertTriangle, Play, Loader2 } from 'lucide-react';

export const SelfHealingMonitor: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'running' | 'analyzing' | 'fixed'>('idle');

  const startTest = () => {
    setStatus('running');
    setTimeout(() => {
      setStatus('analyzing'); // Simulate failure for demo
      setTimeout(() => setStatus('fixed'), 2000);
    }, 2000);
  };

  return (
    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
          <RefreshCw className="w-3.5 h-3.5" />
          Self-Healing Tests
        </div>
        {status === 'idle' && (
          <button onClick={startTest} className="text-indigo-400 hover:text-indigo-300">
            <Play className="w-4 h-4" />
          </button>
        )}
      </div>
      
      <div className="flex items-center gap-2 text-[11px] font-mono">
        {status === 'idle' && <span className="text-zinc-500">Ready to run</span>}
        {status === 'running' && <><Loader2 className="w-3 h-3 animate-spin text-indigo-400" /> <span className="text-indigo-400">Testing UI...</span></>}
        {status === 'analyzing' && <><AlertTriangle className="w-3 h-3 text-rose-500" /> <span className="text-rose-400">Regressions detected. Fixing...</span></>}
        {status === 'fixed' && <><CheckCircle className="w-3 h-3 text-emerald-500" /> <span className="text-emerald-400">Code fixed and verified.</span></>}
      </div>
    </div>
  );
};
