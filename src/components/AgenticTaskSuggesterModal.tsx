import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Layers,
  TestTube,
  ShieldCheck,
  Zap,
  Wand2,
  RefreshCw,
  Plus,
  ArrowRight,
  CheckCircle2,
  ListPlus,
  Play,
  FileCode,
  Target,
  Brain,
  Filter,
  Check,
  AlertCircle,
  Clock,
  Compass,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChatMessage,
  CodeArtifact,
  ProjectMilestone,
  SubTask,
  TaskPriority,
  AISuggestionItem,
  AgenticSprintPlan
} from '../types';
import {
  fetchAISuggestions,
  generateAgenticSprintPlan,
  generateContextualFallbackSuggestions
} from '../utils/aiSuggestionEngine';

interface AgenticTaskSuggesterModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  artifacts?: CodeArtifact[];
  milestones: ProjectMilestone[];
  onUpdateMilestones: (milestones: ProjectMilestone[]) => void;
  onSendMessage?: (prompt: string) => void;
  geminiApiKey?: string;
}

export const AgenticTaskSuggesterModal: React.FC<AgenticTaskSuggesterModalProps> = ({
  isOpen,
  onClose,
  messages,
  artifacts = [],
  milestones,
  onUpdateMilestones,
  onSendMessage,
  geminiApiKey,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [suggestions, setSuggestions] = useState<AISuggestionItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [sprintPlan, setSprintPlan] = useState<AgenticSprintPlan | null>(null);
  const [isGeneratingSprint, setIsGeneratingSprint] = useState<boolean>(false);
  const [addedTaskIds, setAddedTaskIds] = useState<Record<string, boolean>>({});
  const [expandedReasoningIds, setExpandedReasoningIds] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load suggestions when modal opens
  useEffect(() => {
    if (isOpen) {
      handleAnalyzeConversation();
    }
  }, [isOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAnalyzeConversation = async () => {
    setIsAnalyzing(true);
    try {
      const items = await fetchAISuggestions(messages, artifacts, geminiApiKey);
      setSuggestions(items);
    } catch (e) {
      setSuggestions(generateContextualFallbackSuggestions(messages));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateSprintPlan = async () => {
    setIsGeneratingSprint(true);
    try {
      const plan = await generateAgenticSprintPlan(messages, geminiApiKey, artifacts);
      setSprintPlan(plan);
      showToast('Sprint plan berhasil dirumuskan secara agentic dari percakapan!');
    } catch (e) {
      showToast('Gagal merumuskan sprint plan, menggunakan fallback lokal.');
    } finally {
      setIsGeneratingSprint(false);
    }
  };

  const handleAddTaskToActiveMilestone = (item: AISuggestionItem) => {
    if (milestones.length === 0) {
      // Create initial milestone if none exists
      const newMilestone: ProjectMilestone = {
        id: `ms_${Date.now()}`,
        title: 'Sprint: Pengembangan Fitur Baru',
        description: 'Milestone yang dibuat otomatis dari Task Suggestion Engine.',
        subTasks: [
          {
            id: `st_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            title: item.label,
            description: item.prompt,
            status: 'todo',
            priority: (item.priority as TaskPriority) || 'medium',
            assignedRole: item.assignedRole || 'frontend',
            targetArtifactFilename: item.targetArtifact,
            createdAt: Date.now(),
          },
        ],
        status: 'active',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      onUpdateMilestones([newMilestone]);
    } else {
      const activeMs = milestones[0];
      const newSubTask: SubTask = {
        id: `st_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: item.label,
        description: item.prompt,
        status: 'todo',
        priority: (item.priority as TaskPriority) || 'medium',
        assignedRole: item.assignedRole || 'frontend',
        targetArtifactFilename: item.targetArtifact,
        createdAt: Date.now(),
      };

      const updated = milestones.map((m, idx) => {
        if (idx === 0) {
          return {
            ...m,
            subTasks: [...m.subTasks, newSubTask],
            updatedAt: Date.now(),
          };
        }
        return m;
      });

      onUpdateMilestones(updated);
    }

    setAddedTaskIds((prev) => ({ ...prev, [item.id]: true }));
    showToast(`Task "${item.label}" berhasil ditambahkan ke Milestone!`);
  };

  const handleApplySprintPlanAsMilestone = () => {
    if (!sprintPlan) return;

    const newMilestone: ProjectMilestone = {
      id: `ms_${Date.now()}`,
      title: sprintPlan.milestoneTitle,
      description: sprintPlan.milestoneDescription,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      subTasks: sprintPlan.subTasks.map((t, idx) => ({
        id: `st_sprint_${Date.now()}_${idx}`,
        title: t.title,
        description: t.description,
        status: 'todo',
        priority: t.priority,
        assignedRole: t.assignedRole,
        targetArtifactFilename: t.targetArtifactFilename,
        createdAt: Date.now(),
      })),
    };

    onUpdateMilestones([newMilestone, ...milestones]);
    showToast(`Milestone "${sprintPlan.milestoneTitle}" berhasil dibuat dengan ${sprintPlan.subTasks.length} sub-tasks!`);
    setSprintPlan(null);
  };

  const handleExecutePrompt = (prompt: string) => {
    if (onSendMessage) {
      onSendMessage(prompt);
      onClose();
    }
  };

  const toggleReasoning = (id: string) => {
    setExpandedReasoningIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredSuggestions = suggestions.filter((s) => {
    if (selectedCategory === 'all') return true;
    return s.category === selectedCategory;
  });

  if (!isOpen) return null;

  const renderIcon = (category?: string, iconType?: string) => {
    const type = iconType || category;
    switch (type) {
      case 'architecture':
        return <Layers className="w-4 h-4 text-indigo-400" />;
      case 'testing':
        return <TestTube className="w-4 h-4 text-emerald-400" />;
      case 'security':
        return <ShieldCheck className="w-4 h-4 text-rose-400" />;
      case 'optimization':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'refactor':
        return <Wand2 className="w-4 h-4 text-purple-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-sky-400" />;
    }
  };

  const getPriorityBadge = (priority?: TaskPriority) => {
    switch (priority) {
      case 'critical':
        return 'bg-rose-950/80 border-rose-700/70 text-rose-300';
      case 'high':
        return 'bg-amber-950/80 border-amber-700/70 text-amber-300';
      case 'medium':
        return 'bg-indigo-950/80 border-indigo-700/70 text-indigo-300';
      case 'low':
        return 'bg-zinc-800/80 border-zinc-700 text-zinc-300';
      default:
        return 'bg-indigo-950/80 border-indigo-700/70 text-indigo-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#0c0c14] border border-indigo-900/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Toast Alert */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-emerald-900/90 border border-emerald-500/80 text-emerald-100 text-xs font-mono rounded-lg shadow-xl flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-center justify-between bg-[#0a0a10]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-white">Agentic Task Suggester</h2>
                <span className="px-2 py-0.5 rounded-full bg-indigo-950/80 border border-indigo-700/60 text-[10px] font-mono text-indigo-300 font-bold">
                  Gemini 3.7 Flash Engine
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Menganalisis isi percakapan & artifact aktif untuk merumuskan task dan sprint plan terstruktur.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAnalyzeConversation}
              disabled={isAnalyzing}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/60 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              title="Pindai ulang isi percakapan"
            >
              <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/60 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Top Banner: Autonomous Sprint Planner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-[#0c0c14] border border-indigo-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-200">
                <Target className="w-4 h-4 text-indigo-400" />
                <span>Rancang Sprint / Milestone Lengkap dari Percakapan</span>
              </div>
              <p className="text-xs text-zinc-400 max-w-xl">
                Otomatis mensintesis seluruh riwayat chat menjadi 4-5 sub-tasks terstruktur lengkap dengan prioritas, assigned role, dan target file.
              </p>
            </div>

            <button
              onClick={handleGenerateSprintPlan}
              disabled={isGeneratingSprint}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium font-mono flex items-center gap-2 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingSprint ? 'animate-spin' : ''}`} />
              <span>{isGeneratingSprint ? 'Merumuskan Sprint...' : '⚡ Generate Sprint Plan'}</span>
            </button>
          </div>

          {/* Generated Sprint Plan Preview */}
          {sprintPlan && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-xl bg-zinc-900/80 border border-indigo-500/50 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <h3 className="text-sm font-bold text-white font-mono">{sprintPlan.milestoneTitle}</h3>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{sprintPlan.milestoneDescription}</p>
                </div>

                <button
                  onClick={handleApplySprintPlanAsMilestone}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-medium flex items-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Jadikan Milestone Aktif</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono text-zinc-400 font-semibold uppercase tracking-wider">
                  Daftar Sub-Tasks Terjadwal ({sprintPlan.subTasks.length}):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sprintPlan.subTasks.map((task, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#08080c] border border-zinc-800 space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${getPriorityBadge(task.priority)}`}>
                            {task.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[9px] font-mono">
                            @{task.assignedRole}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-white line-clamp-1">{task.title}</div>
                        <div className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{task.description}</div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 text-[10px] font-mono text-zinc-500">
                        {task.targetArtifactFilename ? (
                          <span className="truncate max-w-[140px] text-indigo-400">📄 {task.targetArtifactFilename}</span>
                        ) : (
                          <span>General Task</span>
                        )}
                        <button
                          onClick={() => handleExecutePrompt(task.promptToExecute)}
                          className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer font-semibold"
                        >
                          <Play className="w-2.5 h-2.5" />
                          <span>Eksekusi</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs">
              {[
                { id: 'all', label: 'Semua Kategori' },
                { id: 'architecture', label: 'Arsitektur' },
                { id: 'testing', label: 'Testing' },
                { id: 'security', label: 'Keamanan' },
                { id: 'optimization', label: 'Optimasi' },
                { id: 'refactor', label: 'Refactor' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-indigo-600 text-white font-medium shadow-xs'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="text-xs font-mono text-zinc-500">
              Menampilkan {filteredSuggestions.length} saran task
            </div>
          </div>

          {/* Suggestion Cards List */}
          <div className="space-y-3">
            {isAnalyzing ? (
              <div className="p-8 text-center space-y-3 border border-zinc-800/80 rounded-xl bg-[#090910]">
                <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
                <div className="text-xs font-mono text-zinc-400">Menganalisis percakapan untuk rekomendasi task...</div>
              </div>
            ) : filteredSuggestions.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-zinc-800/80 rounded-xl bg-[#090910]">
                <AlertCircle className="w-6 h-6 text-zinc-500 mx-auto" />
                <div className="text-xs font-mono text-zinc-400">Tidak ada saran untuk kategori ini.</div>
              </div>
            ) : (
              filteredSuggestions.map((item) => {
                const isAdded = addedTaskIds[item.id];
                const isReasoningExpanded = expandedReasoningIds[item.id];

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#0a0a12] border border-zinc-800 hover:border-indigo-900/60 transition-all space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 shrink-0 mt-0.5">
                          {renderIcon(item.category, item.iconType)}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-white">{item.label}</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${getPriorityBadge(item.priority)}`}>
                              {item.priority || 'medium'}
                            </span>
                            {item.assignedRole && (
                              <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 text-[9px] font-mono border border-zinc-800">
                                @{item.assignedRole}
                              </span>
                            )}
                            {item.targetArtifact && (
                              <span className="px-2 py-0.5 rounded bg-indigo-950/60 text-indigo-300 text-[9px] font-mono border border-indigo-800/50">
                                📄 {item.targetArtifact}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 font-mono leading-relaxed">{item.prompt}</p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleAddTaskToActiveMilestone(item)}
                          disabled={isAdded}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300'
                              : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 hover:text-white'
                          }`}
                          title="Tambahkan task ini ke Milestone Task Tracker"
                        >
                          {isAdded ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>{isAdded ? 'Ditambahkan' : '+ Task'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExecutePrompt(item.prompt)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-medium flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                          title="Kirim prompt ini langsung ke agen AI di Chat"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Eksekusi</span>
                        </button>
                      </div>
                    </div>

                    {/* Agentic Reasoning Accordion */}
                    {item.reasoning && (
                      <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                        <div className="flex items-center gap-1.5">
                          <Brain className="w-3 h-3 text-indigo-400" />
                          <span className="text-zinc-400">Rasional AI: {item.reasoning}</span>
                        </div>
                        {item.estimatedEffort && (
                          <span className="text-[10px] text-zinc-500 uppercase">Effort: {item.estimatedEffort}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-zinc-800 bg-[#0a0a10] flex items-center justify-between text-xs font-mono text-zinc-500">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Task Tracker Terhubung: {milestones.length} Active Milestones</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
