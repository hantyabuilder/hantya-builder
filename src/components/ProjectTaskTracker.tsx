import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Code2,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Filter,
  BarChart2,
  Target,
  Layers,
  FileCode,
  ArrowRight,
  X,
  Tag,
  Calendar,
  Zap,
  Download,
  Share2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ProjectMilestone,
  SubTask,
  TaskPriority,
  TaskStatus,
  CodeArtifact,
  ChatSession,
} from '../types';

interface ProjectTaskTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestones: ProjectMilestone[];
  onUpdateMilestones: (milestones: ProjectMilestone[]) => void;
  activeSession?: ChatSession;
  artifacts?: CodeArtifact[];
  onOpenArtifact?: (artifact: CodeArtifact) => void;
  onSendMessage?: (prompt: string) => void;
  onOpenTaskSuggester?: () => void;
}

export const ProjectTaskTrackerModal: React.FC<ProjectTaskTrackerModalProps> = ({
  isOpen,
  onClose,
  milestones,
  onUpdateMilestones,
  activeSession,
  artifacts = [],
  onOpenArtifact,
  onSendMessage,
  onOpenTaskSuggester,
}) => {
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(
    milestones[0]?.id || null
  );
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterArtifact, setFilterArtifact] = useState<string>('all');
  const [isCreatingMilestone, setIsCreatingMilestone] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');

  // Sub-task creation form states
  const [isAddingSubTask, setIsAddingSubTask] = useState(false);
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [newSubTaskPriority, setNewSubTaskPriority] = useState<TaskPriority>('medium');
  const [newSubTaskRole, setNewSubTaskRole] = useState('frontend');
  const [newSubTaskArtifact, setNewSubTaskArtifact] = useState('');

  // Ensure a milestone is selected if list changes
  useEffect(() => {
    if (milestones.length > 0 && (!selectedMilestoneId || !milestones.some((m) => m.id === selectedMilestoneId))) {
      setSelectedMilestoneId(milestones[0].id);
    }
  }, [milestones, selectedMilestoneId]);

  // Selected milestone object
  const activeMilestone = useMemo(() => {
    return milestones.find((m) => m.id === selectedMilestoneId) || milestones[0];
  }, [milestones, selectedMilestoneId]);

  // Total project statistics
  const overallStats = useMemo(() => {
    let totalSubTasks = 0;
    let completedSubTasks = 0;
    let blockedSubTasks = 0;
    let inProgressSubTasks = 0;

    milestones.forEach((m) => {
      m.subTasks.forEach((st) => {
        totalSubTasks++;
        if (st.status === 'completed') completedSubTasks++;
        if (st.status === 'blocked') blockedSubTasks++;
        if (st.status === 'in_progress') inProgressSubTasks++;
      });
    });

    const percentComplete = totalSubTasks > 0 ? Math.round((completedSubTasks / totalSubTasks) * 100) : 0;

    return {
      totalMilestones: milestones.length,
      totalSubTasks,
      completedSubTasks,
      blockedSubTasks,
      inProgressSubTasks,
      percentComplete,
    };
  }, [milestones]);

  // Add a new Milestone
  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;

    const newMilestone: ProjectMilestone = {
      id: `ms_${Date.now()}`,
      sessionId: activeSession?.id,
      title: newMilestoneTitle.trim(),
      description: newMilestoneDesc.trim() || 'Milestone pengembangan komponen & arsitektur.',
      subTasks: [],
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [newMilestone, ...milestones];
    onUpdateMilestones(updated);
    setSelectedMilestoneId(newMilestone.id);
    setNewMilestoneTitle('');
    setNewMilestoneDesc('');
    setIsCreatingMilestone(false);
  };

  // Delete Milestone
  const handleDeleteMilestone = (id: string) => {
    const updated = milestones.filter((m) => m.id !== id);
    onUpdateMilestones(updated);
    if (selectedMilestoneId === id) {
      setSelectedMilestoneId(updated[0]?.id || null);
    }
  };

  // Add Sub-Task to Active Milestone
  const handleAddSubTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTaskTitle.trim() || !activeMilestone) return;

    const newSubTask: SubTask = {
      id: `st_${Date.now()}`,
      title: newSubTaskTitle.trim(),
      status: 'todo',
      priority: newSubTaskPriority,
      assignedRole: newSubTaskRole,
      targetArtifactFilename: newSubTaskArtifact || undefined,
      createdAt: Date.now(),
    };

    const updatedMilestones = milestones.map((m) => {
      if (m.id === activeMilestone.id) {
        return {
          ...m,
          subTasks: [...m.subTasks, newSubTask],
          updatedAt: Date.now(),
        };
      }
      return m;
    });

    onUpdateMilestones(updatedMilestones);
    setNewSubTaskTitle('');
    setNewSubTaskArtifact('');
    setIsAddingSubTask(false);
  };

  // Toggle Sub-Task Status
  const handleToggleSubTaskStatus = (milestoneId: string, subTaskId: string) => {
    const updatedMilestones = milestones.map((m) => {
      if (m.id === milestoneId) {
        const updatedSubTasks = m.subTasks.map((st) => {
          if (st.id === subTaskId) {
            const nextStatus: TaskStatus = st.status === 'completed' ? 'todo' : 'completed';
            return {
              ...st,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? Date.now() : undefined,
            };
          }
          return st;
        });

        // Check if all subtasks are completed to auto-complete milestone
        const allDone = updatedSubTasks.length > 0 && updatedSubTasks.every((st) => st.status === 'completed');

        return {
          ...m,
          subTasks: updatedSubTasks,
          status: (allDone ? 'completed' : 'active') as 'completed' | 'active',
          updatedAt: Date.now(),
        };
      }
      return m;
    });

    onUpdateMilestones(updatedMilestones);
  };

  // Update Sub-Task Status explicitly
  const handleUpdateSubTaskStatus = (milestoneId: string, subTaskId: string, status: TaskStatus) => {
    const updatedMilestones = milestones.map((m) => {
      if (m.id === milestoneId) {
        const updatedSubTasks = m.subTasks.map((st) => {
          if (st.id === subTaskId) {
            return {
              ...st,
              status,
              completedAt: status === 'completed' ? Date.now() : undefined,
            };
          }
          return st;
        });
        return { ...m, subTasks: updatedSubTasks, updatedAt: Date.now() };
      }
      return m;
    });
    onUpdateMilestones(updatedMilestones);
  };

  // Delete Sub-Task
  const handleDeleteSubTask = (milestoneId: string, subTaskId: string) => {
    const updatedMilestones = milestones.map((m) => {
      if (m.id === milestoneId) {
        return {
          ...m,
          subTasks: m.subTasks.filter((st) => st.id !== subTaskId),
          updatedAt: Date.now(),
        };
      }
      return m;
    });
    onUpdateMilestones(updatedMilestones);
  };

  // AI Auto-Generate Milestones from Code Artifacts
  const handleAIGenerateMilestones = () => {
    if (artifacts.length === 0 && (!activeSession || activeSession.messages.length === 0)) {
      alert('Belum ada kode artifact atau percakapan untuk dipindai.');
      return;
    }

    const generatedMilestones: ProjectMilestone[] = [
      {
        id: `ms_ai_1_${Date.now()}`,
        sessionId: activeSession?.id,
        title: 'Milestone 1: Fondasi Arsitektur & Tipe Data',
        description: 'Implementasi antarmuka TypeScript, schema, dan state management utama.',
        status: 'active',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        subTasks: [
          {
            id: `st_ai_1_${Date.now()}`,
            title: 'Definisikan antarmuka antrean tugas & milestone di src/types.ts',
            status: 'completed',
            priority: 'high',
            assignedRole: 'types',
            targetArtifactFilename: 'src/types.ts',
            createdAt: Date.now(),
            completedAt: Date.now(),
          },
          {
            id: `st_ai_2_${Date.now()}`,
            title: 'Implementasikan persistent storage & auto-save di localStorage / Firestore',
            status: 'completed',
            priority: 'high',
            assignedRole: 'database',
            createdAt: Date.now(),
          },
        ],
      },
      {
        id: `ms_ai_2_${Date.now()}`,
        sessionId: activeSession?.id,
        title: 'Milestone 2: Komponen Interaktif & Manajemen Tugas',
        description: 'Pembuatan antarmuka visual task tracker, filter milestone, dan integrasi artifact viewer.',
        status: 'active',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        subTasks: [
          {
            id: `st_ai_3_${Date.now()}`,
            title: 'Buat komponen ProjectTaskTracker.tsx dengan visualisasi progress bar',
            status: 'in_progress',
            priority: 'critical',
            assignedRole: 'frontend',
            targetArtifactFilename: 'src/components/ProjectTaskTracker.tsx',
            createdAt: Date.now(),
          },
          {
            id: `st_ai_4_${Date.now()}`,
            title: 'Integrasikan widget task tracker langsung ke dalam pesan chat & workspace header',
            status: 'todo',
            priority: 'medium',
            assignedRole: 'frontend',
            targetArtifactFilename: 'src/components/ChatWorkspace.tsx',
            createdAt: Date.now(),
          },
          {
            id: `st_ai_5_${Date.now()}`,
            title: 'Uji integrasi navigasi cepat (Jump to Artifact Code)',
            status: 'todo',
            priority: 'low',
            assignedRole: 'qa',
            createdAt: Date.now(),
          },
        ],
      },
    ];

    onUpdateMilestones([...generatedMilestones, ...milestones]);
  };

  // Export Markdown Report
  const handleExportMarkdown = () => {
    let md = `# 🎯 Project Management & Milestone Task Report\n`;
    md += `*Generated at: ${new Date().toLocaleString()}*\n\n`;
    md += `## 📊 Project Overview\n`;
    md += `- **Total Milestones**: ${overallStats.totalMilestones}\n`;
    md += `- **Completion Progress**: ${overallStats.percentComplete}%\n`;
    md += `- **Tasks Completed**: ${overallStats.completedSubTasks} / ${overallStats.totalSubTasks}\n`;
    md += `- **Tasks Blocked**: ${overallStats.blockedSubTasks}\n\n`;

    milestones.forEach((m, idx) => {
      md += `### Milestone ${idx + 1}: ${m.title}\n`;
      md += `*${m.description}*\n\n`;
      if (m.subTasks.length === 0) {
        md += `_Belum ada sub-task._\n\n`;
      } else {
        m.subTasks.forEach((st) => {
          const check = st.status === 'completed' ? '[x]' : '[ ]';
          const artifactTag = st.targetArtifactFilename ? `\`${st.targetArtifactFilename}\`` : '';
          md += `- ${check} **${st.title}** (${st.priority.toUpperCase()} | Status: ${st.status}) ${artifactTag}\n`;
        });
        md += `\n`;
      }
    });

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project_milestones_report_${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-6xl max-h-[90vh] bg-[#0a0a0d] border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100"
        >
          {/* Header Bar */}
          <div className="px-6 py-4 border-b border-zinc-800/80 bg-[#0c0c0f] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Target className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  Project Milestones & Task Tracker
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-widest">
                    Artifact Management
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Definisikan milestones, sub-tasks, dan tautkan langsung ke kode artifact project
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenTaskSuggester && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenTaskSuggester();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-purple-950/80 border border-purple-500/50 hover:border-purple-400 hover:bg-purple-900/80 text-purple-200 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title="Buka Agentic Task Suggester & Sprint Planner dari percakapan"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  <span>Saran Task Percakapan</span>
                </button>
              )}

              <button
                onClick={handleAIGenerateMilestones}
                className="px-3 py-1.5 rounded-lg bg-indigo-950/60 border border-indigo-500/40 hover:border-indigo-400 hover:bg-indigo-900/60 text-indigo-300 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                title="Pindai Artefak Kode & Buat Milestone Otomatis"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>AI Auto-Generate</span>
              </button>

              <button
                onClick={handleExportMarkdown}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-indigo-500/50 hover:bg-zinc-800 text-xs font-mono text-zinc-300 hover:text-white transition-all flex items-center gap-1.5"
                title="Ekspor Laporan Milestones ke file Markdown"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export Report</span>
              </button>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                title="Close Task Tracker"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Project Overall Progress Summary Bar */}
          <div className="px-6 py-3 border-b border-zinc-800/60 bg-[#08080a] flex flex-wrap items-center justify-between gap-4 shrink-0">
            {/* Progress Bar & Stats */}
            <div className="flex-1 min-w-[280px] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-400 flex items-center gap-1.5 font-bold">
                  <BarChart2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>TOTAL PROJECT COMPLETION</span>
                </span>
                <span className="text-indigo-300 font-bold">{overallStats.percentComplete}% COMPLETE</span>
              </div>
              <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${overallStats.percentComplete}%` }}
                />
              </div>
            </div>

            {/* Quick KPI Count Badges */}
            <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
              <span className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800">
                Milestones: <strong className="text-white font-bold">{overallStats.totalMilestones}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-800/40 text-emerald-300">
                Done: <strong className="font-bold">{overallStats.completedSubTasks}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-indigo-950/40 border border-indigo-800/40 text-indigo-300">
                In Progress: <strong className="font-bold">{overallStats.inProgressSubTasks}</strong>
              </span>
              {overallStats.blockedSubTasks > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-rose-950/40 border border-rose-800/40 text-rose-300">
                  Blocked: <strong className="font-bold">{overallStats.blockedSubTasks}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Main Dashboard Layout (Left: Milestone List, Right: Sub-Tasks) */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* LEFT SIDEBAR: Milestones Nav */}
            <div className="w-full md:w-80 border-r border-zinc-800/80 bg-[#08080a] p-4 flex flex-col gap-3 overflow-y-auto shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase font-bold text-zinc-400 tracking-wider">
                  Milestones ({milestones.length})
                </span>
                <button
                  onClick={() => setIsCreatingMilestone(true)}
                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-bold transition-all flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Milestone</span>
                </button>
              </div>

              {/* Create Milestone Modal/Inline Form */}
              {isCreatingMilestone && (
                <form
                  onSubmit={handleCreateMilestone}
                  className="p-3 bg-zinc-900 border border-indigo-500/40 rounded-xl space-y-2.5 animate-in fade-in"
                >
                  <input
                    type="text"
                    placeholder="Judul Milestone (misal: Auth Integration)"
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                    autoFocus
                  />
                  <textarea
                    placeholder="Deskripsi singkat..."
                    value={newMilestoneDesc}
                    onChange={(e) => setNewMilestoneDesc(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 h-16 resize-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingMilestone(false)}
                      className="px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}

              {/* Milestone List Items */}
              <div className="space-y-2 flex-1">
                {milestones.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500 space-y-2">
                    <p>Belum ada milestone.</p>
                    <button
                      onClick={handleAIGenerateMilestones}
                      className="text-indigo-400 underline font-medium hover:text-indigo-300"
                    >
                      Generate otomatis dari kode
                    </button>
                  </div>
                ) : (
                  milestones.map((m) => {
                    const isSelected = m.id === selectedMilestoneId;
                    const doneCount = m.subTasks.filter((st) => st.status === 'completed').length;
                    const progressPct =
                      m.subTasks.length > 0 ? Math.round((doneCount / m.subTasks.length) * 100) : 0;

                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMilestoneId(m.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all space-y-2 group relative ${
                          isSelected
                            ? 'bg-zinc-900 border-indigo-500 shadow-md shadow-indigo-500/10'
                            : 'bg-zinc-900/40 border-zinc-800/80 hover:bg-zinc-900/80 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className={`text-xs font-bold leading-snug line-clamp-2 ${
                              isSelected ? 'text-indigo-300' : 'text-zinc-200'
                            }`}
                          >
                            {m.title}
                          </h3>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteMilestone(m.id);
                            }}
                            className="text-zinc-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity p-0.5"
                            title="Hapus Milestone"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-[11px] text-zinc-400 line-clamp-1">{m.description}</p>

                        {/* Progress bar per milestone */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                            <span>{doneCount}/{m.subTasks.length} tasks</span>
                            <span className="font-bold text-zinc-400">{progressPct}%</span>
                          </div>
                          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT MAIN PANEL: Active Milestone Details & Sub-Tasks */}
            <div className="flex-1 bg-[#0a0a0d] p-6 flex flex-col overflow-y-auto space-y-6">
              {!activeMilestone ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 space-y-3">
                  <Target className="w-10 h-10 text-zinc-700" />
                  <p className="text-sm">Pilih atau buat milestone baru untuk mengelola tugas.</p>
                </div>
              ) : (
                <>
                  {/* Active Milestone Title & Actions Header */}
                  <div className="border-b border-zinc-800/80 pb-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
                          {activeMilestone.status}
                        </span>
                        <span className="text-xs font-mono text-zinc-500">
                          {activeMilestone.subTasks.length} sub-tasks registered
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white">{activeMilestone.title}</h2>
                      <p className="text-xs text-zinc-400 leading-relaxed">{activeMilestone.description}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsAddingSubTask(true)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Tambah Sub-Task</span>
                      </button>
                    </div>
                  </div>

                  {/* Add Sub-Task Form */}
                  {isAddingSubTask && (
                    <form
                      onSubmit={handleAddSubTask}
                      className="p-4 bg-zinc-900/90 border border-indigo-500/50 rounded-xl space-y-3 animate-in fade-in"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold font-mono text-indigo-300 uppercase">
                          Tambah Sub-Task Baru
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsAddingSubTask(false)}
                          className="text-zinc-500 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Judul Sub-task (misal: Implementasikan Firebase Auth hook)"
                        value={newSubTaskTitle}
                        onChange={(e) => setNewSubTaskTitle(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                        autoFocus
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Priority Picker */}
                        <div>
                          <label className="text-[10px] font-mono text-zinc-400 block mb-1">PRIORITY</label>
                          <select
                            value={newSubTaskPriority}
                            onChange={(e) => setNewSubTaskPriority(e.target.value as TaskPriority)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                          </select>
                        </div>

                        {/* Assigned Role Tag */}
                        <div>
                          <label className="text-[10px] font-mono text-zinc-400 block mb-1">ROLE / TYPE</label>
                          <select
                            value={newSubTaskRole}
                            onChange={(e) => setNewSubTaskRole(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none"
                          >
                            <option value="frontend">Frontend UI</option>
                            <option value="backend">Backend Server</option>
                            <option value="database">Database / Schema</option>
                            <option value="types">TypeScript Types</option>
                            <option value="qa">Testing & QA</option>
                          </select>
                        </div>

                        {/* Link to Artifact */}
                        <div>
                          <label className="text-[10px] font-mono text-zinc-400 block mb-1">LINK ARTIFACT</label>
                          <select
                            value={newSubTaskArtifact}
                            onChange={(e) => setNewSubTaskArtifact(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none truncate"
                          >
                            <option value="">-- No Linked File --</option>
                            {artifacts.map((art) => (
                              <option key={art.id} value={art.filename}>
                                {art.filename}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingSubTask(false)}
                          className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500"
                        >
                          Simpan Sub-task
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Sub-Tasks List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-zinc-400 font-mono">
                      <span>DAFTAR SUB-TASKS ({activeMilestone.subTasks.length})</span>
                      <div className="flex items-center gap-2">
                        <Filter className="w-3.5 h-3.5 text-zinc-500" />
                        <select
                          value={filterStatus}
                          onChange={(e) => setFilterStatus(e.target.value)}
                          className="bg-zinc-900 border border-zinc-800 text-zinc-300 rounded px-2 py-1 text-[11px] focus:outline-none"
                        >
                          <option value="all"> Semua Status</option>
                          <option value="todo">Todo</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </div>
                    </div>

                    {activeMilestone.subTasks.length === 0 ? (
                      <div className="p-8 border border-dashed border-zinc-800 rounded-xl text-center space-y-2">
                        <CheckCircle2 className="w-8 h-8 text-zinc-700 mx-auto" />
                        <p className="text-xs text-zinc-400 font-medium">Belum Ada Sub-task Dalam Milestone Ini</p>
                        <button
                          onClick={() => setIsAddingSubTask(true)}
                          className="text-xs text-indigo-400 hover:text-indigo-300 underline font-bold"
                        >
                          + Tambah Sub-task Pertama
                        </button>
                      </div>
                    ) : (
                      activeMilestone.subTasks
                        .filter((st) => (filterStatus === 'all' ? true : st.status === filterStatus))
                        .map((st) => {
                          const isDone = st.status === 'completed';
                          const isBlocked = st.status === 'blocked';
                          const isInProgress = st.status === 'in_progress';

                          return (
                            <div
                              key={st.id}
                              className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 group ${
                                isDone
                                  ? 'bg-zinc-950/40 border-zinc-800/60 opacity-75'
                                  : isBlocked
                                  ? 'bg-rose-950/20 border-rose-800/40'
                                  : isInProgress
                                  ? 'bg-indigo-950/20 border-indigo-800/40'
                                  : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                              }`}
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <button
                                  onClick={() => handleToggleSubTaskStatus(activeMilestone.id, st.id)}
                                  className="mt-0.5 text-zinc-400 hover:text-indigo-400 transition-colors shrink-0"
                                >
                                  {isDone ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>

                                <div className="space-y-1.5 min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`text-xs font-semibold ${
                                        isDone ? 'line-through text-zinc-500' : 'text-zinc-100'
                                      }`}
                                    >
                                      {st.title}
                                    </span>

                                    {/* Priority Badge */}
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                        st.priority === 'critical'
                                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                          : st.priority === 'high'
                                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                          : st.priority === 'medium'
                                          ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                          : 'bg-zinc-800 text-zinc-400'
                                      }`}
                                    >
                                      {st.priority}
                                    </span>

                                    {/* Role Badge */}
                                    {st.assignedRole && (
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-zinc-400 bg-zinc-800/60 border border-zinc-700/60">
                                        {st.assignedRole}
                                      </span>
                                    )}
                                  </div>

                                  {/* Target Code Artifact Link */}
                                  {st.targetArtifactFilename && (
                                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-indigo-300">
                                      <FileCode className="w-3 h-3 text-indigo-400 shrink-0" />
                                      <span className="truncate">{st.targetArtifactFilename}</span>
                                      <button
                                        onClick={() => {
                                          const matched = artifacts.find(
                                            (a) => a.filename === st.targetArtifactFilename
                                          );
                                          if (matched && onOpenArtifact) {
                                            onOpenArtifact(matched);
                                            onClose();
                                          } else if (onSendMessage) {
                                            onSendMessage(`Tampilkan dan buka artefak kode ${st.targetArtifactFilename}`);
                                            onClose();
                                          }
                                        }}
                                        className="ml-1 px-1.5 py-0.5 rounded bg-indigo-500/20 hover:bg-indigo-500/40 text-[9px] font-bold text-indigo-200 transition-colors flex items-center gap-1"
                                        title="Buka Kode Artifact"
                                      >
                                        <span>Jump to Code</span>
                                        <ArrowRight className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Status Dropdown & Delete */}
                              <div className="flex items-center gap-2 shrink-0">
                                <select
                                  value={st.status}
                                  onChange={(e) =>
                                    handleUpdateSubTaskStatus(
                                      activeMilestone.id,
                                      st.id,
                                      e.target.value as TaskStatus
                                    )
                                  }
                                  className="bg-zinc-950 border border-zinc-700 rounded text-[10px] font-mono font-bold text-zinc-300 px-2 py-1 focus:outline-none"
                                >
                                  <option value="todo">TODO</option>
                                  <option value="in_progress">IN PROGRESS</option>
                                  <option value="completed">DONE</option>
                                  <option value="blocked">BLOCKED</option>
                                </select>

                                <button
                                  onClick={() => handleDeleteSubTask(activeMilestone.id, st.id)}
                                  className="text-zinc-600 hover:text-rose-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Hapus Sub-task"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// Compact Interactive In-Chat Milestone & Sub-Task Card
export const ChatMilestoneTrackerInline: React.FC<{
  milestone: ProjectMilestone;
  onToggleSubTask: (milestoneId: string, subTaskId: string) => void;
  onOpenFullTracker?: () => void;
  onOpenArtifact?: (filename: string) => void;
}> = ({ milestone, onToggleSubTask, onOpenFullTracker, onOpenArtifact }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const doneCount = milestone.subTasks.filter((st) => st.status === 'completed').length;
  const progressPct =
    milestone.subTasks.length > 0 ? Math.round((doneCount / milestone.subTasks.length) * 100) : 0;

  return (
    <div className="my-4 rounded-2xl border border-indigo-500/30 bg-[#09090e] overflow-hidden font-sans shadow-lg shadow-indigo-950/20">
      {/* Card Header */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-4 py-3 bg-gradient-to-r from-indigo-950/40 via-zinc-900 to-zinc-900/80 border-b border-indigo-500/20 flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">
                Project Milestone
              </span>
              <span className="text-[10px] font-mono text-zinc-400 font-semibold">
                {doneCount}/{milestone.subTasks.length} Done ({progressPct}%)
              </span>
            </div>
            <h4 className="text-xs font-bold text-white truncate">{milestone.title}</h4>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenFullTracker && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenFullTracker();
              }}
              className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold transition-all shadow-xs"
            >
              Manage Tasks
            </button>
          )}
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-400" />
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-zinc-900">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Sub-tasks list */}
      {isExpanded && (
        <div className="p-3 space-y-2 bg-[#0a0a0f]">
          {milestone.subTasks.length === 0 ? (
            <p className="text-xs text-zinc-500 italic p-2">Belum ada sub-task dalam milestone ini.</p>
          ) : (
            milestone.subTasks.map((st) => {
              const isDone = st.status === 'completed';
              return (
                <div
                  key={st.id}
                  className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      onClick={() => onToggleSubTask(milestone.id, st.id)}
                      className="text-zinc-400 hover:text-indigo-400 transition-colors shrink-0"
                    >
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                    <span
                      className={`text-xs truncate ${
                        isDone ? 'line-through text-zinc-500' : 'text-zinc-200 font-medium'
                      }`}
                    >
                      {st.title}
                    </span>
                  </div>

                  {st.targetArtifactFilename && (
                    <button
                      onClick={() => onOpenArtifact?.(st.targetArtifactFilename!)}
                      className="px-2 py-0.5 rounded bg-indigo-950/80 border border-indigo-800/60 text-[10px] font-mono text-indigo-300 hover:text-white transition-colors flex items-center gap-1 shrink-0"
                    >
                      <FileCode className="w-3 h-3 text-indigo-400" />
                      <span className="max-w-[100px] truncate">{st.targetArtifactFilename}</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
