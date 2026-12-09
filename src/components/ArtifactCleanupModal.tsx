import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, GitMerge, CheckCircle, AlertCircle, RefreshCw, Sparkles, Filter } from 'lucide-react';
import { CodeArtifact } from '../types';

interface CleanupSuggestion {
  artifactId: string;
  action: 'delete' | 'merge' | 'keep';
  reason: string;
  confidence: number;
  targetArtifactId?: string;
}

interface ArtifactCleanupModalProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts: CodeArtifact[];
  onDeleteArtifact: (id: string) => void;
  onMergeArtifact: (sourceId: string, targetId: string) => void;
}

export const ArtifactCleanupModal: React.FC<ArtifactCleanupModalProps> = ({
  isOpen,
  onClose,
  artifacts,
  onDeleteArtifact,
  onMergeArtifact
}) => {
  const [suggestions, setSuggestions] = useState<CleanupSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const analyzeArtifacts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/artifacts/cleanup/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          artifacts,
          geminiApiKey: localStorage.getItem('antigravity_gemini_api_key') || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuggestions(data.suggestions);
      }
    } catch (err) {
      console.error('Failed to analyze artifacts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && artifacts.length > 0) {
      analyzeArtifacts();
    }
  }, [isOpen]);

  const handleExecute = async (suggestion: CleanupSuggestion) => {
    setIsProcessing(suggestion.artifactId);
    try {
      if (suggestion.action === 'delete') {
        onDeleteArtifact(suggestion.artifactId);
      } else if (suggestion.action === 'merge' && suggestion.targetArtifactId) {
        onMergeArtifact(suggestion.artifactId, suggestion.targetArtifactId);
      }
      // Remove suggestion after execution
      setSuggestions(prev => prev.filter(s => s.artifactId !== suggestion.artifactId));
    } finally {
      setIsProcessing(null);
    }
  };

  const getArtifactName = (id: string) => {
    const art = artifacts.find(a => a.id === id);
    return art ? art.filename : 'Unknown Artifact';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[80vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-zinc-100">Artifact Cleanup Agent</h2>
                  <p className="text-sm text-zinc-400">Identifying stale, abandoned, or redundant branches</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
                  <RefreshCw className="w-10 h-10 text-amber-500 animate-spin" />
                  <div>
                    <p className="text-zinc-100 font-medium text-lg">Scanning Artifact Registry...</p>
                    <p className="text-zinc-500 text-sm">Gemini is analyzing usage patterns and content similarity</p>
                  </div>
                </div>
              ) : suggestions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
                  <div className="p-4 rounded-full bg-green-500/10 border border-green-500/20 text-green-400">
                    <CheckCircle className="w-10 h-10" />
                  </div>
                  <div>
                    <p className="text-zinc-100 font-medium text-lg">Your workspace is pristine</p>
                    <p className="text-zinc-500 text-sm">No stale or redundant artifacts identified at this time.</p>
                  </div>
                  <button
                    onClick={analyzeArtifacts}
                    className="mt-4 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
                  >
                    Rescan Workspace
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                      <Filter className="w-3 h-3" />
                      {suggestions.length} Potential Actions
                    </span>
                    <button 
                      onClick={analyzeArtifacts}
                      className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Refresh Analysis
                    </button>
                  </div>
                  
                  {suggestions.map((suggestion) => (
                    <motion.div
                      key={suggestion.artifactId}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="group p-4 rounded-xl bg-zinc-950 border border-zinc-800/50 hover:border-amber-500/30 transition-all shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-zinc-100 truncate">
                              {getArtifactName(suggestion.artifactId)}
                            </span>
                            {suggestion.action === 'delete' ? (
                              <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 text-[10px] font-mono border border-red-500/20">
                                STALE
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-mono border border-blue-500/20">
                                REDUNDANT
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 line-clamp-2 mb-2 leading-relaxed italic">
                            "{suggestion.reason}"
                          </p>
                          {suggestion.action === 'merge' && suggestion.targetArtifactId && (
                            <div className="flex items-center gap-2 text-[11px] text-blue-400/80 bg-blue-500/5 px-2 py-1 rounded-lg border border-blue-500/10">
                              <GitMerge className="w-3 h-3" />
                              <span>Merge into: <span className="font-bold">{getArtifactName(suggestion.targetArtifactId)}</span></span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => handleExecute(suggestion)}
                            disabled={isProcessing === suggestion.artifactId}
                            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-lg ${
                              suggestion.action === 'delete'
                                ? 'bg-red-600/90 text-white hover:bg-red-500 hover:shadow-red-900/20'
                                : 'bg-blue-600/90 text-white hover:bg-blue-500 hover:shadow-blue-900/20'
                            }`}
                          >
                            {isProcessing === suggestion.artifactId ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : suggestion.action === 'delete' ? (
                              <Trash2 className="w-3 h-3" />
                            ) : (
                              <GitMerge className="w-3 h-3" />
                            )}
                            {suggestion.action === 'delete' ? 'Delete' : 'Merge'}
                          </button>
                          <button 
                            onClick={() => setSuggestions(prev => prev.filter(s => s.artifactId !== suggestion.artifactId))}
                            className="px-4 py-2 rounded-lg text-[10px] font-bold text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-all border border-transparent hover:border-zinc-700"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-3 h-3" />
                <span>Actions are irreversible. Review before executing.</span>
              </div>
              <span>Artifact Cleanup v1.0</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
