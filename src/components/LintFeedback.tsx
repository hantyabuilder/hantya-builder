import React from 'react';
import { 
  AlertCircle, 
  AlertTriangle, 
  CheckCircle2, 
  Zap, 
  Wand2,
  X,
  FileCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LintResult, LintIssue } from '../types';

interface LintFeedbackProps {
  result: LintResult | null;
  isLoading: boolean;
  onApplyFix: (fix: string) => void;
  onClear: () => void;
}

export const LintFeedback: React.FC<LintFeedbackProps> = ({ 
  result, 
  isLoading, 
  onApplyFix,
  onClear 
}) => {
  if (isLoading) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg animate-pulse">
        <Zap className="w-4 h-4 text-indigo-400 animate-bounce" />
        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Linter scanning...</span>
      </div>
    );
  }

  if (!result || result.errors.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed bottom-6 right-6 w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-50"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <h4 className="text-[10px] font-bold text-zinc-100 uppercase tracking-widest">Linting Issues</h4>
          </div>
          <button onClick={onClear} className="text-zinc-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          <div className="flex items-center gap-2 mb-2">
            <FileCode className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[10px] font-mono text-zinc-500 truncate">{result.filePath}</span>
          </div>

          {result.errors.map((error, idx) => (
            <div key={idx} className={`p-3 rounded-xl border ${
              error.severity === 'error' ? 'bg-red-500/5 border-red-500/10' : 'bg-amber-500/5 border-amber-500/10'
            } space-y-2`}>
              <div className="flex items-start gap-2">
                {error.severity === 'error' ? (
                  <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-tighter">Line {error.line} • {error.type}</span>
                    <span className={`text-[8px] font-bold uppercase px-1.5 rounded ${
                      error.severity === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {error.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-tight">{error.message}</p>
                </div>
              </div>

              {error.fix && (
                <button 
                  onClick={() => onApplyFix(error.fix!)}
                  className="w-full flex items-center justify-center gap-2 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-[10px] font-bold uppercase transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Apply Auto-Fix
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="px-4 py-2 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between text-[9px]">
          <span className="text-zinc-600 font-mono italic">"{result.summary}"</span>
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
