import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  ChevronRight, 
  ShieldCheck,
  FileCode,
  BookOpen,
  Info,
  ShieldAlert,
  Layers,
  Check,
  X,
  Code2,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CodeReview, CodeReviewSuggestion } from '../types';

interface CodeReviewPanelProps {
  review: CodeReview | null;
  isLoading: boolean;
  onAccept?: (suggestionId: string) => void;
  onReject?: (suggestionId: string) => void;
}

export const CodeReviewPanel: React.FC<CodeReviewPanelProps> = ({ 
  review, 
  isLoading,
  onAccept,
  onReject
}) => {
  const [activeSuggestion, setActiveSuggestion] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl animate-pulse">
        <Zap className="w-10 h-10 text-indigo-500 animate-bounce" />
        <div className="text-center">
          <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Architectural Analysis</h4>
          <p className="text-[10px] text-zinc-500 mt-1 uppercase tracking-tighter">Gemini is deep-scanning for security flaws & patterns...</p>
        </div>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="flex flex-col items-center justify-center p-16 bg-zinc-900/20 border border-dashed border-zinc-800 rounded-2xl">
        <BookOpen className="w-14 h-14 text-zinc-800" />
        <div className="text-center mt-6">
          <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">No Active Review Session</h4>
          <p className="text-[10px] text-zinc-600 mt-1 max-w-[200px]">Save an artifact or commit changes to trigger the Agentic Reviewer.</p>
        </div>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-400';
    if (score >= 70) return 'text-indigo-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-red-400';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'security': return <ShieldAlert className="w-3.5 h-3.5 text-red-400" />;
      case 'architecture': return <Layers className="w-3.5 h-3.5 text-indigo-400" />;
      default: return <Zap className="w-3.5 h-3.5 text-amber-400" />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col h-full bg-zinc-950/50 rounded-2xl border border-zinc-800 overflow-hidden"
    >
      {/* Header Info */}
      <div className="p-6 border-b border-zinc-800 bg-zinc-900/20">
        <div className="flex items-start justify-between gap-6 mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${
                review.score >= 70 ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'
              }`}>
                <ShieldCheck className="w-3 h-3" />
                <span>Verification Node v4.2</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-600">/{review.filePath.split('/').pop()}</span>
            </div>
            <h3 className="text-xl font-bold text-zinc-100 tracking-tight leading-none mb-3">Architectural Review</h3>
            <p className="text-xs text-zinc-500 leading-relaxed font-serif italic max-w-md">
              "{review.summary}"
            </p>
          </div>
          
          <div className="shrink-0 flex flex-col items-center p-4 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl">
            <span className={`text-4xl font-bold font-mono tracking-tighter ${getScoreColor(review.score)}`}>
              {review.score}
            </span>
            <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Health Score</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="w-3.5 h-3.5 text-red-500/70" />
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Security Risks</span>
            </div>
            <div className="text-lg font-mono font-bold text-zinc-200">{review.security.length}</div>
          </div>
          <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-3.5 h-3.5 text-indigo-500/70" />
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Arch Debt</span>
            </div>
            <div className="text-lg font-mono font-bold text-zinc-200">{review.architecture.length}</div>
          </div>
        </div>
      </div>

      {/* PR-style Suggestions Sidebar */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">PR Suggestions & Comments</h4>
          <span className="text-[10px] text-zinc-600 font-mono">TS-LINT ENABLED</span>
        </div>

        <AnimatePresence mode="popLayout">
          {review.suggestions.map((suggestion) => (
            <motion.div
              layout
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              key={suggestion.id}
              className={`group border rounded-2xl transition-all ${
                activeSuggestion === suggestion.id 
                  ? 'bg-zinc-900 border-zinc-700 shadow-2xl scale-[1.02]' 
                  : 'bg-zinc-900/30 border-zinc-800 hover:border-zinc-700'
              }`}
              onClick={() => setActiveSuggestion(suggestion.id)}
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getTypeIcon(suggestion.type)}
                    <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">
                      {suggestion.type} Issue
                    </span>
                  </div>
                  <div className="px-2 py-0.5 rounded text-[8px] font-mono bg-zinc-800 text-zinc-500">
                    ID: {suggestion.id.slice(0, 6)}
                  </div>
                </div>

                <p className="text-[11px] text-zinc-400 leading-relaxed mb-4">
                  {suggestion.comment}
                </p>

                {suggestion.suggestedCode && (
                  <div className="rounded-xl overflow-hidden border border-zinc-800 mb-4 bg-black/50">
                    <div className="px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Code2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-tighter">Proposed Refactor</span>
                      </div>
                      <button className="text-zinc-600 hover:text-zinc-400">
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <pre className="p-3 text-[10px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap">
                      <code>{suggestion.suggestedCode}</code>
                    </pre>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/50 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAccept?.(suggestion.id);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-bold uppercase transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onReject?.(suggestion.id);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-lg text-[10px] font-bold uppercase transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    Ignore
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {review.suggestions.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-500/20 mb-4" />
            <p className="text-[11px] text-zinc-600 uppercase tracking-widest font-bold">Pristine Architecture</p>
            <p className="text-[10px] text-zinc-700 mt-1">No critical issues identified in this cycle.</p>
          </div>
        )}
      </div>

      {/* Footer Meta */}
      <div className="p-4 bg-zinc-900/30 border-t border-zinc-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-indigo-500/50" />
          <span className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">
            Analysis: {new Date(review.timestamp).toLocaleTimeString()}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-1.5">
            {[1, 2, 3].map(i => (
              <div key={i} className="w-5 h-5 rounded-full border border-zinc-800 bg-zinc-800 flex items-center justify-center text-[8px] text-zinc-500 font-bold">
                A{i}
              </div>
            ))}
          </div>
          <span className="text-[9px] text-zinc-500 font-mono">3 AGENTS ACTIVE</span>
        </div>
      </div>
    </motion.div>
  );
};
