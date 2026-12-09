import React, { useState } from 'react';
import { Brain, Lock, LockOpen, Trash2, Hash, FileCode, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ContextSnippet {
  id: string;
  name: string;
  type: 'file' | 'doc' | 'prompt' | 'snippet';
  tokens: number;
  priority: 'high' | 'medium' | 'low';
  locked: boolean;
  content: string;
}

const DEFAULT_SNIPPETS: ContextSnippet[] = [
  { id: '1', name: 'App.tsx', type: 'file', tokens: 450, priority: 'high', locked: true, content: '// Main App' },
  { id: '2', name: 'System Prompt', type: 'prompt', tokens: 1250, priority: 'high', locked: true, content: 'You are a helpful assistant' },
  { id: '3', name: 'Sidebar.tsx', type: 'file', tokens: 820, priority: 'medium', locked: false, content: '// Sidebar navigation' },
  { id: '4', name: 'API Docs', type: 'doc', tokens: 3200, priority: 'low', locked: false, content: '# API Reference' },
];

export const AgenticMemoryTimeline: React.FC = () => {
  const [snippets, setSnippets] = useState<ContextSnippet[]>(DEFAULT_SNIPPETS);
  const [maxTokens, setMaxTokens] = useState<number>(8192);

  const totalTokens = snippets.reduce((sum, s) => sum + s.tokens, 0);
  const tokenPercentage = Math.min(100, (totalTokens / maxTokens) * 100);

  const toggleLock = (id: string) => {
    setSnippets(prev => prev.map(s => s.id === id ? { ...s, locked: !s.locked } : s));
  };

  const removeSnippet = (id: string) => {
    setSnippets(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950/50">
      <div className="p-4 border-b border-zinc-800/50 bg-zinc-900/30">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Brain className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Agentic Memory</h3>
            <p className="text-[10px] text-zinc-500">Sliding Context Window</p>
          </div>
        </div>
        
        {/* Token Meter */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between items-center text-[10px] font-mono">
            <span className="text-zinc-400">Context Allocation:</span>
            <span className="font-bold">
              <span className="text-indigo-400">{totalTokens.toLocaleString()}</span>
              <span className="text-zinc-600"> / {maxTokens.toLocaleString()}</span>
            </span>
          </div>
          <div className="h-2 bg-zinc-900 rounded-full overflow-hidden flex">
            {snippets.map((snippet) => {
              const width = (snippet.tokens / maxTokens) * 100;
              let color = 'bg-indigo-500';
              if (snippet.type === 'doc') color = 'bg-teal-500';
              if (snippet.type === 'prompt') color = 'bg-amber-500';
              
              return (
                <div 
                  key={snippet.id} 
                  style={{ width: `${width}%` }} 
                  className={`${color} ${snippet.locked ? 'opacity-100' : 'opacity-60'} border-r border-zinc-900/50 transition-all`}
                  title={`${snippet.name} (${snippet.tokens} tokens)`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-thin">
        <AnimatePresence>
          {snippets.map((snippet) => (
            <motion.div
              key={snippet.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`p-3 rounded-xl border transition-all ${
                snippet.locked 
                  ? 'bg-indigo-500/5 border-indigo-500/20' 
                  : 'bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {snippet.type === 'file' ? <FileCode className="w-3.5 h-3.5 text-indigo-400" /> :
                   snippet.type === 'prompt' ? <Hash className="w-3.5 h-3.5 text-amber-400" /> :
                   <FileText className="w-3.5 h-3.5 text-teal-400" />}
                  <span className="text-xs font-mono font-bold text-zinc-300">{snippet.name}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono text-zinc-500">{snippet.tokens} tkns</span>
                  <div className="h-3 w-px bg-zinc-800"></div>
                  <button
                    onClick={() => toggleLock(snippet.id)}
                    className={`p-1 rounded transition-colors ${
                      snippet.locked 
                        ? 'text-indigo-400 bg-indigo-500/10' 
                        : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
                    }`}
                    title={snippet.locked ? "Locked in context" : "Allow eviction"}
                  >
                    {snippet.locked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => removeSnippet(snippet.id)}
                    className="p-1 rounded text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
