import React, { useState } from 'react';
import {
  Sparkles,
  Layers,
  TestTube,
  ShieldCheck,
  Wand2,
  RefreshCw,
  ArrowRight,
  Zap,
  Plus,
  Check,
  Brain,
  ChevronDown,
  ChevronUp,
  Target
} from 'lucide-react';
import { AISuggestionItem } from '../utils/aiSuggestionEngine';

interface AISuggestionEngineBarProps {
  suggestions: AISuggestionItem[];
  isLoading: boolean;
  isRefreshing?: boolean;
  onSelectSuggestion: (prompt: string) => void;
  onRefreshSuggestions?: () => void;
  onAddSubTaskToTracker?: (item: AISuggestionItem) => void;
  onOpenTaskSuggesterModal?: () => void;
  onOpenRefactorAgent?: (item: AISuggestionItem) => void;
}

export const AISuggestionEngineBar: React.FC<AISuggestionEngineBarProps> = ({
  suggestions,
  isLoading,
  isRefreshing = false,
  onSelectSuggestion,
  onRefreshSuggestions,
  onAddSubTaskToTracker,
  onOpenTaskSuggesterModal,
  onOpenRefactorAgent,
}) => {
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [expandedReasoningId, setExpandedReasoningId] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState<boolean>(true);

  if (isLoading || !suggestions || suggestions.length === 0) {
    return null;
  }

  const handleAdd = (e: React.MouseEvent, item: AISuggestionItem) => {
    e.stopPropagation();
    if (onAddSubTaskToTracker) {
      onAddSubTaskToTracker(item);
      setAddedIds((prev) => ({ ...prev, [item.id]: true }));
      setTimeout(() => {
        setAddedIds((prev) => ({ ...prev, [item.id]: false }));
      }, 3000);
    }
  };

  const toggleReasoning = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedReasoningId((prev) => (prev === id ? null : id));
  };

  const renderIcon = (category?: string, iconType?: string) => {
    const type = iconType || category;
    switch (type) {
      case 'architecture':
        return <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />;
      case 'testing':
        return <TestTube className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'security':
        return <ShieldCheck className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'optimization':
        return <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'refactor':
        return <Wand2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    }
  };

  const getBadgeStyle = (category?: string) => {
    switch (category) {
      case 'architecture':
        return 'hover:border-indigo-500/60 hover:bg-indigo-950/40 text-indigo-200 group-hover:text-indigo-100';
      case 'testing':
        return 'hover:border-emerald-500/60 hover:bg-emerald-950/40 text-emerald-200 group-hover:text-emerald-100';
      case 'security':
        return 'hover:border-rose-500/60 hover:bg-rose-950/40 text-rose-200 group-hover:text-rose-100';
      case 'optimization':
        return 'hover:border-amber-500/60 hover:bg-amber-950/40 text-amber-200 group-hover:text-amber-100';
      case 'refactor':
        return 'hover:border-purple-500/60 hover:bg-purple-950/40 text-purple-200 group-hover:text-purple-100';
      default:
        return 'hover:border-sky-500/60 hover:bg-sky-950/40 text-sky-200 group-hover:text-sky-100';
    }
  };

  if (isCompact) {
    return (
      <div className="max-w-4xl mx-auto mb-2 px-1 animate-in fade-in duration-200">
        <div className="p-1.5 px-3 rounded-xl bg-[#090910]/90 border border-zinc-800/80 backdrop-blur-md shadow-md flex items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-indigo-400 shrink-0 pr-1 border-r border-zinc-800">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
              <Brain className="w-3 h-3 text-indigo-400" />
              <span className="hidden sm:inline text-zinc-300">Task Suggestions:</span>
            </div>
            {suggestions.slice(0, 3).map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectSuggestion(item.prompt)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900/90 hover:bg-indigo-950/70 border border-zinc-800 hover:border-indigo-500/50 text-zinc-300 hover:text-indigo-200 text-[10px] font-medium flex items-center gap-1.5 shrink-0 transition-all cursor-pointer truncate max-w-[220px]"
                title={item.prompt}
              >
                {renderIcon(item.category, item.iconType)}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenTaskSuggesterModal && (
              <button
                type="button"
                onClick={onOpenTaskSuggesterModal}
                className="p-1 text-[10px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                title="Buka Sprint Planner"
              >
                <Target className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCompact(false)}
              className="px-2 py-0.5 rounded text-[10px] font-mono text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800 flex items-center gap-1 cursor-pointer"
            >
              <span>Expand</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mb-3 px-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="p-2.5 px-3.5 rounded-xl bg-[#090910]/95 border border-zinc-800/80 backdrop-blur-md shadow-xl shadow-black/50">
        {/* Header bar */}
        <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-zinc-800/60">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
            <Brain className="w-3 h-3 text-indigo-400" />
            <span className="text-zinc-200 font-bold">Agentic Task Suggester</span>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-500 font-normal text-[9px] hidden sm:inline">Contextual Conversation Intelligence</span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenTaskSuggesterModal && (
              <button
                type="button"
                onClick={onOpenTaskSuggesterModal}
                className="flex items-center gap-1 text-[10px] font-mono text-indigo-400 hover:text-indigo-300 font-medium transition-colors cursor-pointer"
                title="Buka Agentic Task Suggester & Sprint Planner Modal"
              >
                <Target className="w-2.5 h-2.5" />
                <span className="hidden sm:inline">Sprint Planner</span>
              </button>
            )}

            {onRefreshSuggestions && (
              <button
                type="button"
                onClick={onRefreshSuggestions}
                disabled={isRefreshing}
                className="flex items-center gap-1 text-[10px] font-mono text-zinc-500 hover:text-indigo-300 transition-colors disabled:opacity-50 cursor-pointer"
                title="Pindai ulang riwayat percakapan untuk memperbarui saran task"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
                <span className="hidden sm:inline">Re-scan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCompact(true)}
              className="px-2 py-0.5 rounded text-[10px] font-mono text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800 flex items-center gap-1 cursor-pointer"
              title="Kecilkan ke tampilan ringkas"
            >
              <span>Compact</span>
              <ChevronUp className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* 3 Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {suggestions.slice(0, 3).map((item) => {
            const isAdded = addedIds[item.id];
            const isReasoningOpen = expandedReasoningId === item.id;

            return (
              <div
                key={item.id}
                className={`group relative flex flex-col justify-between p-2 px-2.5 rounded-lg bg-zinc-900/75 border border-zinc-800/90 transition-all duration-150 shadow-xs ${getBadgeStyle(
                  item.category
                )}`}
              >
                <div
                  onClick={() => onSelectSuggestion(item.prompt)}
                  className="flex items-start gap-2 min-w-0 flex-1 cursor-pointer"
                  title="Klik untuk langsung eksekusi prompt di chat"
                >
                  <div className="p-1 rounded-md bg-zinc-800/70 border border-zinc-700/40 group-hover:scale-105 transition-transform mt-0.5 shrink-0">
                    {renderIcon(item.category, item.iconType)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[11px] font-medium text-zinc-200 truncate group-hover:text-white leading-tight">
                        {item.label}
                      </span>
                    </div>
                    {item.assignedRole && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[9px] font-mono text-zinc-500 group-hover:text-zinc-400">
                          @{item.assignedRole} • {item.priority || 'medium'}
                        </span>
                        {item.granularActionLabel && (
                          <span className="px-1 py-0.2 rounded text-[8px] font-mono bg-purple-950/60 text-purple-300 border border-purple-800/40">
                            {item.granularActionLabel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub-card Actions: Quick Add, Refactor Agent, & Reasoning Expander */}
                <div className="flex items-center justify-between pt-1.5 mt-1.5 border-t border-zinc-800/60 text-[10px] font-mono">
                  <div className="flex items-center gap-1.5">
                    {onAddSubTaskToTracker && (
                      <button
                        type="button"
                        onClick={(e) => handleAdd(e, item)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] transition-colors cursor-pointer ${
                          isAdded
                            ? 'bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-700/60'
                            : 'text-zinc-400 hover:text-indigo-300 hover:bg-zinc-800/60'
                        }`}
                        title="Tambahkan task ini ke Milestone Task Tracker"
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-400" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-2.5 h-2.5" />
                            <span>+ Milestone</span>
                          </>
                        )}
                      </button>
                    )}

                    {onOpenRefactorAgent && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRefactorAgent(item);
                        }}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] text-purple-300 hover:text-purple-200 bg-purple-950/40 hover:bg-purple-900/60 border border-purple-800/50 transition-colors cursor-pointer"
                        title="Buka Special Refactoring Agent untuk menjalankan task ini secara otomatis"
                      >
                        <Wand2 className="w-2.5 h-2.5 text-purple-400" />
                        <span>Refactor</span>
                      </button>
                    )}
                  </div>

                  {item.reasoning && (
                    <button
                      type="button"
                      onClick={(e) => toggleReasoning(e, item.id)}
                      className="text-zinc-500 hover:text-zinc-300 flex items-center gap-0.5 text-[9px] cursor-pointer"
                      title="Lihat rasional AI mengapa task ini disarankan"
                    >
                      <Brain className="w-2.5 h-2.5 text-indigo-400" />
                      <span>Alasan</span>
                      {isReasoningOpen ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
                    </button>
                  )}
                </div>

                {/* Inline Reasoning Popover */}
                {isReasoningOpen && item.reasoning && (
                  <div className="mt-2 p-2 rounded-md bg-[#07070b] border border-indigo-900/50 text-[10px] font-mono text-zinc-300 leading-tight">
                    <span className="text-indigo-400 font-semibold">Rasional: </span>
                    {item.reasoning}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
