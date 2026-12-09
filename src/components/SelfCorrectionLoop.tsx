import React from 'react';
import { RefreshCw, Scissors, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface SelfCorrectionEvent {
  id: string;
  nodeId: string;
  nodeName: string;
  reason: 'error' | 'empty';
  timestamp: string;
  retryCount: number;
  status: 'active' | 'resolved' | 'failed';
  prunedContext: boolean;
}

interface SelfCorrectionLoopProps {
  events: SelfCorrectionEvent[];
}

export const SelfCorrectionLoop: React.FC<SelfCorrectionLoopProps> = ({ events }) => {
  return (
    <div className="bg-[#050508] border border-zinc-850 rounded-xl p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
          <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
          Self-Correction Loop
        </div>
        <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[8px] text-zinc-500 font-mono">AUTONOMOUS RETRY: ON</span>
        </div>
      </div>

      <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
        <AnimatePresence initial={false}>
          {events.length === 0 ? (
            <div className="text-center py-6 text-zinc-600 font-mono italic text-[10px] border border-dashed border-zinc-800 rounded-lg">
              No active self-correction cycles
            </div>
          ) : (
            events.map((event) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`p-2.5 rounded-lg border flex flex-col gap-2 ${
                  event.status === 'active' 
                    ? 'bg-amber-950/10 border-amber-500/30' 
                    : event.status === 'resolved' 
                    ? 'bg-emerald-950/10 border-emerald-500/30' 
                    : 'bg-rose-950/10 border-rose-500/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {event.status === 'active' ? (
                      <RefreshCw className="w-3 h-3 text-amber-400 animate-spin" />
                    ) : event.status === 'resolved' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-3 h-3 text-rose-400" />
                    )}
                    <span className="text-[10px] font-bold text-zinc-200">Node: {event.nodeName}</span>
                  </div>
                  <span className="text-[8px] font-mono text-zinc-500">{event.timestamp}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[8px] font-mono text-zinc-400">
                    REASON: <span className="text-rose-400 font-bold uppercase">{event.reason}</span>
                  </div>
                  <div className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[8px] font-mono text-zinc-400">
                    RETRY: <span className="text-indigo-400 font-bold">{event.retryCount}</span>
                  </div>
                  {event.prunedContext && (
                    <div className="px-1.5 py-0.5 rounded bg-indigo-950/30 border border-indigo-500/30 text-[8px] font-mono text-indigo-300 flex items-center gap-1">
                      <Scissors className="w-2.5 h-2.5" />
                      CONTEXT PRUNED
                    </div>
                  )}
                </div>

                {event.status === 'active' && (
                  <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-amber-500"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  </div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <p className="text-[8px] text-zinc-500 font-mono leading-tight">
        * Retries automatically prune redundant context tokens and reduce search temperature to increase focus during recovery attempts.
      </p>
    </div>
  );
};
