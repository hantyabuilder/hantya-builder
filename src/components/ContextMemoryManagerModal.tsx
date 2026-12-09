import React, { useState, useMemo } from 'react';
import {
  X,
  Pin,
  PinOff,
  Database,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileCode,
  MessageSquare,
  BookOpen,
  Zap,
  Trash2,
  RotateCcw,
  ShieldCheck,
  Activity,
  Gauge,
  ListTodo,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ProjectMilestone, ChatMessage, CodeArtifact, KnowledgeDocument, ContextMemoryBreakdown } from '../types';

interface ContextMemoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestones: ProjectMilestone[];
  onTogglePinMilestone: (milestoneId: string) => void;
  messages?: ChatMessage[];
  artifacts?: CodeArtifact[];
  knowledgeDocs?: KnowledgeDocument[];
  systemPrompt?: string;
  onPruneContext?: () => void;
}

export const ContextMemoryManagerModal: React.FC<ContextMemoryManagerModalProps> = ({
  isOpen,
  onClose,
  milestones = [],
  onTogglePinMilestone,
  messages = [],
  artifacts = [],
  knowledgeDocs = [],
  systemPrompt = 'Anda adalah Antigravity AI Code Architect...',
  onPruneContext,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'milestones' | 'artifacts' | 'pruner'>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Token estimates computation
  const breakdown: ContextMemoryBreakdown = useMemo(() => {
    const totalBudget = 128000; // 128k default window

    // Estimate system prompt tokens (approx ~ 4 chars / token)
    const systemPromptTokens = Math.round((systemPrompt.length || 500) / 3.8);

    // Calculate milestone tokens
    let pinnedMilestonesTokens = 0;
    let pinnedCount = 0;
    milestones.forEach((m) => {
      const taskChars = (m.subTasks || []).reduce((acc, t) => acc + (t.title?.length || 0) + (t.description?.length || 0), 0);
      const mChars = (m.title?.length || 0) + (m.description?.length || 0) + taskChars;
      const mTokens = Math.round(mChars / 3.8) + 40;
      if (m.isPinned) {
        pinnedMilestonesTokens += mTokens;
        pinnedCount++;
      }
    });

    // Active artifacts tokens
    const activeArtifactsTokens = artifacts.reduce((acc, a) => {
      return acc + Math.round((a.code?.length || 0) / 3.5);
    }, 0);

    // Chat history tokens
    const chatHistoryTokens = messages.reduce((acc, msg) => {
      return acc + Math.round((msg.content?.length || 0) / 3.8) + 15;
    }, 0);

    // RAG Knowledge docs
    const groundingRagTokens = knowledgeDocs.filter(d => d.isActive).reduce((acc, doc) => {
      return acc + Math.round((doc.content?.length || 0) / 3.8);
    }, 0);

    const consumedTokens = systemPromptTokens + pinnedMilestonesTokens + activeArtifactsTokens + chatHistoryTokens + groundingRagTokens;
    const percentageUsed = Math.min(100, Number(((consumedTokens / totalBudget) * 100).toFixed(1)));

    return {
      totalBudgetTokens: totalBudget,
      consumedTokens,
      percentageUsed,
      systemPromptTokens,
      pinnedMilestonesTokens,
      activeArtifactsTokens,
      chatHistoryTokens,
      groundingRagTokens,
      pinnedMilestonesCount: pinnedCount,
      totalMilestonesCount: milestones.length,
    };
  }, [milestones, messages, artifacts, knowledgeDocs, systemPrompt]);

  const filteredMilestones = useMemo(() => {
    return milestones.filter(m =>
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [milestones, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#0b0d13] border border-indigo-500/30 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-indigo-950/40">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-100 font-mono">
                  Context Memory Manager
                </h2>
                <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono text-[10px] uppercase font-semibold">
                  High-Priority Window
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Monitor context budget consumption and pin critical milestones to guarantee AI recall across long sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Token Budget Gauge Header */}
        <div className="px-6 py-4 bg-zinc-900/30 border-b border-zinc-800/60 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono text-zinc-300 font-bold uppercase">
                Active Context Consumption:
              </span>
              <span className="text-sm font-mono font-bold text-zinc-100">
                {breakdown.consumedTokens.toLocaleString()} / {breakdown.totalBudgetTokens.toLocaleString()} tokens
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                breakdown.percentageUsed > 80
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : breakdown.percentageUsed > 50
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}>
                {breakdown.percentageUsed}% USED
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <Pin className="w-3.5 h-3.5 text-indigo-400" />
              <span>{breakdown.pinnedMilestonesCount} Milestones Pinned ({breakdown.pinnedMilestonesTokens.toLocaleString()} tok)</span>
            </div>
          </div>

          {/* Multi-segmented Progress Bar */}
          <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden flex border border-zinc-800">
            {/* Pinned Milestones (Purple) */}
            <div
              className="h-full bg-purple-500 transition-all"
              style={{ width: `${(breakdown.pinnedMilestonesTokens / breakdown.totalBudgetTokens) * 100}%` }}
              title={`Pinned Milestones: ${breakdown.pinnedMilestonesTokens} tokens`}
            />
            {/* Active Artifacts (Indigo) */}
            <div
              className="h-full bg-indigo-500 transition-all"
              style={{ width: `${(breakdown.activeArtifactsTokens / breakdown.totalBudgetTokens) * 100}%` }}
              title={`Active Code Artifacts: ${breakdown.activeArtifactsTokens} tokens`}
            />
            {/* Chat History (Sky) */}
            <div
              className="h-full bg-sky-500 transition-all"
              style={{ width: `${(breakdown.chatHistoryTokens / breakdown.totalBudgetTokens) * 100}%` }}
              title={`Chat Messages: ${breakdown.chatHistoryTokens} tokens`}
            />
            {/* System Prompt (Emerald) */}
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${(breakdown.systemPromptTokens / breakdown.totalBudgetTokens) * 100}%` }}
              title={`System Prompt: ${breakdown.systemPromptTokens} tokens`}
            />
            {/* RAG Docs (Amber) */}
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${(breakdown.groundingRagTokens / breakdown.totalBudgetTokens) * 100}%` }}
              title={`RAG Documents: ${breakdown.groundingRagTokens} tokens`}
            />
          </div>

          {/* Legend Items */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-purple-500 inline-block" />
              Pinned Milestones ({breakdown.pinnedMilestonesTokens} tok)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block" />
              Code Artifacts ({breakdown.activeArtifactsTokens} tok)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
              Chat Messages ({breakdown.chatHistoryTokens} tok)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              System Prompt ({breakdown.systemPromptTokens} tok)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
              RAG Docs ({breakdown.groundingRagTokens} tok)
            </span>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="px-6 py-2 bg-zinc-900/20 border-b border-zinc-800/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                activeTab === 'overview' ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Context Priority Matrix
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('milestones')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                activeTab === 'milestones' ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Pin Project Milestones ({breakdown.pinnedMilestonesCount}/{breakdown.totalMilestonesCount})
            </button>
          </div>

          {onPruneContext && (
            <button
              type="button"
              onClick={onPruneContext}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono flex items-center gap-1.5 border border-zinc-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Auto-Prune Stale Context</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' ? (
            <div className="space-y-6">
              {/* Context Health Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                    <span>GUARANTEED RETENTION</span>
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-xl font-bold font-mono text-purple-300">
                    {((breakdown.pinnedMilestonesTokens + breakdown.systemPromptTokens) / 1000).toFixed(1)}k tokens
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Pinned milestones & system instructions are shielded from context pruning algorithms.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                    <span>ARTIFACT WORKING MEMORY</span>
                    <FileCode className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-xl font-bold font-mono text-indigo-300">
                    {artifacts.length} Files ({(breakdown.activeArtifactsTokens / 1000).toFixed(1)}k tok)
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Latest artifact code automatically synchronized in real-time.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                    <span>DYNAMIC CONVERSATION SLICE</span>
                    <MessageSquare className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="text-xl font-bold font-mono text-sky-300">
                    {messages.length} Messages ({(breakdown.chatHistoryTokens / 1000).toFixed(1)}k tok)
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Recent 5-20 turns preserved with priority AST token extraction.
                  </p>
                </div>
              </div>

              {/* Pinned Milestones Quick Action List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Pin className="w-3.5 h-3.5 text-purple-400" />
                    Pinned High-Priority Milestones in Context
                  </h4>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    Toggle pins below to allocate context memory
                  </span>
                </div>

                <div className="space-y-2">
                  {milestones.map((m) => {
                    const taskCount = m.subTasks?.length || 0;
                    const estTok = Math.round(((m.title.length + m.description.length + 80) / 3.8));

                    return (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                          m.isPinned
                            ? 'bg-purple-950/30 border-purple-500/60 shadow-md ring-1 ring-purple-500/20'
                            : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`p-2 rounded-lg mt-0.5 ${m.isPinned ? 'bg-purple-500/20 text-purple-300' : 'bg-zinc-800 text-zinc-500'}`}>
                            <ListTodo className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h5 className="text-xs font-bold text-zinc-200 font-mono truncate">{m.title}</h5>
                              {m.isPinned ? (
                                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono text-[9px] font-bold">
                                  PINNED IN CONTEXT
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono text-[9px]">
                                  Standard Recall
                                </span>
                              )}
                              <span className="text-[10px] text-zinc-500 font-mono">~{estTok} tokens • {taskCount} sub-tasks</span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                              {m.description}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onTogglePinMilestone(m.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                            m.isPinned
                              ? 'bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-sm'
                              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700'
                          }`}
                        >
                          {m.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                          <span>{m.isPinned ? 'Unpin' : 'Pin to Context'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Dedicated Milestones Pinning Management View */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  placeholder="Search milestones to pin..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full max-w-sm px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
                <span className="text-xs font-mono text-zinc-400">
                  {breakdown.pinnedMilestonesCount} of {milestones.length} Pinned
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredMilestones.map((m) => (
                  <div
                    key={m.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
                      m.isPinned
                        ? 'bg-purple-950/30 border-purple-500/60 shadow-lg'
                        : 'bg-zinc-900/40 border-zinc-800'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-zinc-500 uppercase">{m.status}</span>
                        {m.isPinned && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[9px] font-bold font-mono">
                            HIGH PRIORITY
                          </span>
                        )}
                      </div>
                      <h5 className="text-xs font-bold text-zinc-100 font-mono">{m.title}</h5>
                      <p className="text-xs text-zinc-400">{m.description}</p>
                    </div>

                    <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-zinc-500">
                        {m.subTasks?.length || 0} Sub-tasks
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePinMilestone(m.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-all ${
                          m.isPinned
                            ? 'bg-purple-600 text-white font-bold hover:bg-purple-500'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                        }`}
                      >
                        {m.isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                        <span>{m.isPinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-500 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Pinned milestones are injected as system anchors in Gemini API payloads</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
