import React from 'react';
import { ChatSession, AgentPreset, ModelConfig, ChatFolder } from '../types';
import { AGENT_PRESETS } from '../data/presets';
import {
  MessageSquarePlus,
  MessageSquare,
  Trash2,
  Sparkles,
  Cpu,
  BrainCircuit,
  Code2,
  Globe,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Shield,
  Search,
  X,
  Pin,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  BookOpen,
  Folder,
  FolderPlus,
  FolderOpen,
  ChevronDown,
  Pencil,
  MoreVertical,
  Server,
  List,
  Layers,
  GitBranch,
  Wrench,
  GitFork,
  Target,
  Database,
  Wand2,
  Compass,
  Share2,
  BarChart3,
  Activity,
  Zap,
  UserCheck,
  Package,
  Workflow,
  Paintbrush,
  Library,
  TestTube,
  Accessibility,
  Webhook,
  PieChart,
} from 'lucide-react';
import { AgenticOrchestrationSidebar } from './AgenticOrchestrationSidebar';
import { TaskQueueSidebar } from './TaskQueueSidebar';
import { AgenticMemoryTimeline } from './AgenticMemoryTimeline';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onTogglePinSession?: (id: string) => void;
  onNewChat: () => void;
  onSelectPreset: (preset: AgentPreset) => void;
  modelConfig: ModelConfig;
  onChangeConfig: (config: ModelConfig) => void;
  systemPrompt: string;
  onChangeSystemPrompt: (prompt: string) => void;
  onOpenPromptLibrary?: () => void;
  folders: ChatFolder[];
  onCreateFolder: (name: string, parentId: string | null) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onToggleFolderOpen: (folderId: string) => void;
  onMoveSessionToFolder: (sessionId: string, folderId: string | null) => void;
  customPresets: AgentPreset[];
  onCreatePreset: (preset: Omit<AgentPreset, 'id' | 'category' | 'icon'>) => void;
  onDeletePreset: (id: string) => void;
  onUpdatePreset: (id: string, updatedFields: Partial<AgentPreset>) => void;
  onOpenAgenticPlayground?: () => void;
  onOpenPromptChainEditor?: () => void;
  onOpenPromptTemplateEngine?: () => void;
  onOpenRolePlayPersonas?: () => void;
  onOpenAssetBundler?: () => void;
  onOpenApiIntegration?: () => void;
  onOpenCiCdPipeline?: () => void;
  onOpenTailwindLinter?: () => void;
  onOpenComponentRegistry?: () => void;
  onOpenUnitTestGenerator?: () => void;
  onOpenTaskTracker?: () => void;
  onOpenKnowledgeBase?: () => void;
  onOpenAgentTopology?: () => void;
  onOpenBatchRefactor?: () => void;
  onOpenCollabShare?: () => void;
  onOpenDeepResearch?: () => void;
  onOpenMetricsModal?: () => void;
  onOpenTelemetryOverlay?: () => void;
  onOpenPerformanceDashboard?: () => void;
  onOpenAutoDocumenter?: () => void;
  onOpenArtifactCleanup?: () => void;
  onOpenAccessibilityLinter?: () => void;
  onOpenLocalSync?: () => void;
  onOpenSecurityScanner?: () => void;
  onOpenWorkflowOrchestrator?: () => void;
  onOpenCodeContextizer?: () => void;
  onOpenKnowledgeGraph?: () => void;
  onOpenIncomingWebhook?: () => void;
  onOpenContextMemoryManager?: () => void;
  isCollabActive?: boolean;
  collabUsersCount?: number;
  onUpdateSession: (session: ChatSession) => void;
  activeSession: ChatSession | undefined;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onTogglePinSession,
  onNewChat,
  onSelectPreset,
  modelConfig,
  onChangeConfig,
  systemPrompt,
  onChangeSystemPrompt,
  onOpenPromptLibrary,
  folders,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onToggleFolderOpen,
  onMoveSessionToFolder,
  customPresets,
  onCreatePreset,
  onDeletePreset,
  onUpdatePreset,
  onOpenAgenticPlayground,
  onOpenPromptChainEditor,
  onOpenPromptTemplateEngine,
  onOpenRolePlayPersonas,
  onOpenAssetBundler,
  onOpenApiIntegration,
  onOpenCiCdPipeline,
  onOpenTailwindLinter,
  onOpenComponentRegistry,
  onOpenUnitTestGenerator,
  onOpenTaskTracker,
  onOpenKnowledgeBase,
  onOpenAgentTopology,
  onOpenBatchRefactor,
  onOpenCollabShare,
  onOpenDeepResearch,
  onOpenMetricsModal,
  onOpenTelemetryOverlay,
  onOpenPerformanceDashboard,
  onOpenAutoDocumenter,
  onOpenArtifactCleanup,
  onOpenLocalSync,
  onOpenSecurityScanner,
  onOpenWorkflowOrchestrator,
  onOpenAccessibilityLinter,
  onOpenCodeContextizer,
  onOpenKnowledgeGraph,
  onOpenIncomingWebhook,
  onOpenContextMemoryManager,
  isCollabActive = false,
  collabUsersCount = 0,
  onUpdateSession,
  activeSession,
}) => {
  const [activeTab, setActiveTab] = React.useState<'history' | 'tools' | 'presets' | 'config' | 'orchestrator' | 'queue' | 'memory'>('history');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isCollapsed, setIsCollapsed] = React.useState(true);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const filteredSessions = React.useMemo(() => {
    let list = sessions;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = sessions.filter((s) => {
        const titleMatch = (s.title || '').toLowerCase().includes(q);
        const providerMatch = (s.provider || '').toLowerCase().includes(q);
        const modelMatch = (s.model || '').toLowerCase().includes(q);
        const contentMatch = s.messages && s.messages.some((m) => (m.content || '').toLowerCase().includes(q));
        return titleMatch || providerMatch || modelMatch || contentMatch;
      });
    }

    return [...list].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [sessions, searchQuery]);

  const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState('');
  const [creatingFolderParentId, setCreatingFolderParentId] = React.useState<string | null>(null);

  const [editingFolderId, setEditingFolderId] = React.useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = React.useState('');

  const handleSaveNewFolder = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim(), creatingFolderParentId);
      setNewFolderName('');
      setIsCreatingFolder(false);
      setCreatingFolderParentId(null);
    }
  };

  const handleSaveRenameFolder = (folderId: string) => {
    if (editingFolderName.trim()) {
      onRenameFolder(folderId, editingFolderName.trim());
      setEditingFolderId(null);
      setEditingFolderName('');
    }
  };

  const getDropdownFolders = React.useMemo(() => {
    const list: { id: string; name: string; depth: number }[] = [];
    const traverse = (parentId: string | null, depth = 0) => {
      const children = folders.filter((f) => f.parentId === parentId);
      children.sort((a, b) => a.name.localeCompare(b.name));
      children.forEach((c) => {
        list.push({ id: c.id, name: c.name, depth });
        traverse(c.id, depth + 1);
      });
    };
    traverse(null, 0);
    return list;
  }, [folders]);

  const sortedUncategorizedSessions = React.useMemo(() => {
    const list = sessions.filter((s) => {
      if (!s.folderId) return true;
      return !folders.some((f) => f.id === s.folderId);
    });
    return [...list].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [sessions, folders]);

  const renderSessionRow = (s: ChatSession) => {
    const isActive = s.id === activeSessionId;
    return (
      <div
        key={s.id}
        onClick={() => onSelectSession(s.id)}
        className={`group/session flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all border ${
          isActive
            ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200 shadow-sm'
            : 'border-zinc-800/10 bg-zinc-900/10 hover:bg-zinc-85/40 hover:border-zinc-800/50 text-zinc-300'
        }`}
      >
        <div className="flex items-center gap-2 truncate flex-1 min-w-0">
          {s.pinned ? (
            <Pin className="w-3 h-3 shrink-0 text-amber-400 fill-amber-400" />
          ) : (
            <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`} />
          )}
          <div className="truncate text-xs flex-1 min-w-0">
            <div className="truncate text-zinc-200 font-medium text-[11px] flex items-center gap-1">
              <span>{s.title || 'AI Session'}</span>
            </div>
            <div className="text-[9px] text-zinc-500 font-mono tracking-wider truncate flex items-center gap-1.5 mt-0.5">
              <span>{s.provider.toUpperCase()} • {s.model}</span>
              {s.folderId && (
                <>
                  <span className="text-zinc-700">•</span>
                  <span className="text-indigo-400 px-1 py-0.2 bg-indigo-950/40 border border-indigo-900/50 rounded text-[8px] truncate max-w-[80px]">
                    {folders.find((f) => f.id === s.folderId)?.name || 'Folder'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-1">
          {/* Quick Folder Move Selector */}
          <div className="relative group-hover/session:opacity-100 opacity-0 transition-opacity">
            <select
              value={s.folderId || ''}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                e.stopPropagation();
                const val = e.target.value;
                onMoveSessionToFolder(s.id, val === '' ? null : val);
              }}
              className="bg-zinc-950 text-[10px] text-zinc-400 border border-zinc-800 rounded px-1.5 py-0.5 focus:outline-none focus:border-indigo-500 cursor-pointer font-sans"
              title="Organize folder"
            >
              <option value="">📁 Root</option>
              {getDropdownFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {'\u00A0'.repeat(f.depth * 1.5)}📁 {f.name}
                </option>
              ))}
            </select>
          </div>

          {onTogglePinSession && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePinSession(s.id);
              }}
              className={`p-0.5 rounded transition-all ${
                s.pinned
                  ? 'text-amber-400 bg-amber-400/10 hover:bg-amber-400/20'
                  : 'text-zinc-500 opacity-0 group-hover/session:opacity-100 hover:text-amber-400 hover:bg-amber-400/10'
              }`}
              title={s.pinned ? 'Unpin Session' : 'Pin Session'}
            >
              <Pin className={`w-3 h-3 ${s.pinned ? 'fill-amber-400' : ''}`} />
            </button>
          )}
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSession(s.id);
            }}
            className="p-0.5 rounded text-zinc-500 opacity-0 group-hover/session:opacity-100 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
            title="Delete Session"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  const renderFolderTree = (parentId: string | null, depth = 0): React.ReactNode => {
    const currentFolders = folders.filter((f) => f.parentId === parentId);
    currentFolders.sort((a, b) => a.name.localeCompare(b.name));

    return currentFolders.map((folder) => {
      const isFolderOpen = folder.isOpen ?? true;
      const folderSessions = sessions.filter((s) => s.folderId === folder.id);
      
      const sortedFolderSessions = [...folderSessions].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.updatedAt - a.updatedAt;
      });

      const isEditing = editingFolderId === folder.id;

      return (
        <div key={folder.id} className="space-y-1" style={{ marginLeft: depth > 0 ? '8px' : '0px' }}>
          {/* Folder Header Row */}
          <div className="group flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-zinc-900/55 transition-all text-zinc-300">
            <div 
              className="flex items-center gap-1.5 flex-1 min-w-0 cursor-pointer"
              onClick={() => onToggleFolderOpen(folder.id)}
            >
              <span className="text-zinc-500 hover:text-zinc-300 shrink-0">
                {isFolderOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </span>
              
              <span className="text-indigo-400 shrink-0">
                {isFolderOpen ? <FolderOpen className="w-4 h-4 fill-indigo-400/10" /> : <Folder className="w-4 h-4 fill-indigo-400/10" />}
              </span>

              {isEditing ? (
                <input
                  type="text"
                  value={editingFolderName}
                  onChange={(e) => setEditingFolderName(e.target.value)}
                  onBlur={() => handleSaveRenameFolder(folder.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRenameFolder(folder.id);
                    if (e.key === 'Escape') setEditingFolderId(null);
                  }}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                  className="bg-zinc-950 border border-indigo-500 rounded px-1.5 py-0.5 text-xs text-zinc-100 focus:outline-none w-full font-sans"
                />
              ) : (
                <span className="truncate text-[11px] font-semibold text-zinc-200 select-none">
                  {folder.name}
                  <span className="text-[10px] text-zinc-500 font-normal ml-1.5 font-mono">({folderSessions.length})</span>
                </span>
              )}
            </div>

            {!isEditing && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCreatingFolderParentId(folder.id);
                    setIsCreatingFolder(true);
                  }}
                  className="p-1 rounded text-zinc-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                  title="Buat subfolder"
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingFolderId(folder.id);
                    setEditingFolderName(folder.name);
                  }}
                  className="p-1 rounded text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                  title="Ubah nama"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Apakah Anda yakin ingin menghapus folder "${folder.name}"? Sesi di dalamnya akan dipindahkan ke kategori induk.`)) {
                      onDeleteFolder(folder.id);
                    }
                  }}
                  className="p-1 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Hapus folder"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Folder Children */}
          {isFolderOpen && (
            <div className="pl-3.5 border-l border-zinc-800/40 space-y-1 pt-0.5 pb-1">
              {/* Nested Subfolders */}
              {renderFolderTree(folder.id, depth + 1)}

              {/* Sessions */}
              {sortedFolderSessions.map((s) => renderSessionRow(s))}
              
              {folderSessions.length === 0 && folders.filter((f) => f.parentId === folder.id).length === 0 && (
                <div className="text-[10px] text-zinc-600 font-mono pl-6 py-0.5 select-none italic">
                  Folder kosong
                </div>
              )}
            </div>
          )}
        </div>
      );
    });
  };

  const STANDARD_MODELS: Record<string, string[]> = {
    gemini: ['gemini-3.7-flash', 'gemini-3.1-flash-lite', 'gemini-3.1-pro-preview', 'gemini-3.1-flash-live-preview'],
    openai: ['gpt-4o', 'gpt-4o-mini', 'o1-mini', 'o1-preview'],
    anthropic: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', 'claude-3-opus-20240229'],
    llamacpp: ['local-model', 'llama-3', 'deepseek-r1', 'mistral'],
    custom: []
  };

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingPresetId, setEditingPresetId] = React.useState<string | null>(null);

  const [personaName, setPersonaName] = React.useState('');
  const [personaDesc, setPersonaDesc] = React.useState('');
  const [personaProvider, setPersonaProvider] = React.useState<'gemini' | 'llamacpp' | 'openai' | 'anthropic' | 'custom'>('gemini');
  const [personaModel, setPersonaModel] = React.useState('gemini-3.7-flash');
  const [personaSystem, setPersonaSystem] = React.useState('');
  const [personaTemp, setPersonaTemp] = React.useState(0.7);

  const [useCustomModelInput, setUseCustomModelInput] = React.useState(false);
  const [customModelText, setCustomModelText] = React.useState('');

  const handleSavePersona = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personaName.trim()) return;

    const modelToSave = useCustomModelInput ? customModelText.trim() : personaModel;

    const payload = {
      name: personaName.trim(),
      description: personaDesc.trim() || 'Custom AI Assistant',
      provider: personaProvider,
      model: modelToSave || 'gemini-3.7-flash',
      systemPrompt: personaSystem.trim() || 'Anda adalah asisten kecerdasan buatan.',
      samplePrompt: 'Halo, siapa Anda?',
      temperature: personaTemp,
    };

    if (editingPresetId) {
      onUpdatePreset(editingPresetId, payload);
    } else {
      onCreatePreset(payload);
    }

    handleCancelForm();
  };

  const handleCancelForm = () => {
    setIsFormOpen(false);
    setEditingPresetId(null);
    setPersonaName('');
    setPersonaDesc('');
    setPersonaProvider('gemini');
    setPersonaModel('gemini-3.7-flash');
    setPersonaSystem('');
    setPersonaTemp(0.7);
    setUseCustomModelInput(false);
    setCustomModelText('');
  };

  const handleStartEditPersona = (p: AgentPreset) => {
    setEditingPresetId(p.id);
    setPersonaName(p.name);
    setPersonaDesc(p.description);
    setPersonaProvider(p.provider as any);
    
    const standardForProv = STANDARD_MODELS[p.provider] || [];
    if (standardForProv.includes(p.model)) {
      setPersonaModel(p.model);
      setUseCustomModelInput(false);
    } else {
      setUseCustomModelInput(true);
      setCustomModelText(p.model);
    }

    setPersonaSystem(p.systemPrompt);
    setPersonaTemp(p.temperature ?? 0.7);
    setIsFormOpen(true);
  };

  const getPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'Code2':
        return <Code2 className="w-4 h-4 text-cyan-400" />;
      case 'Cpu':
        return <Cpu className="w-4 h-4 text-emerald-400" />;
      case 'BrainCircuit':
        return <BrainCircuit className="w-4 h-4 text-violet-400" />;
      case 'Globe':
        return <Globe className="w-4 h-4 text-amber-400" />;
      case 'Layers':
        return <Layers className="w-4 h-4 text-indigo-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-indigo-400" />;
    }
  };

  if (!isOpen) return null;

  // COMPACT / NARROW COLLAPSED SIDEBAR VIEW
  if (isCollapsed) {
    return (
      <aside className="w-[58px] h-full border-r border-zinc-800/60 bg-[#080808] flex flex-col items-center py-2 text-zinc-200 shrink-0 z-20 font-sans shadow-2xl transition-all duration-300">
        {/* Toggle Expand Button */}
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors mb-2.5"
          title="Expand Sidebar"
        >
          <ChevronsRight className="w-3.5 h-3.5 text-indigo-400" />
        </button>

        {/* New Session Button */}
        <button
          onClick={onNewChat}
          className="p-2 rounded-lg bg-zinc-200 hover:bg-white text-black transition-all active:scale-95 shadow-md mb-3"
          title="New Session"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Tab Switcher Icons */}
        <div className="flex flex-col gap-1.5 p-0.5 rounded-lg bg-zinc-900/80 border border-zinc-800/80 text-xs mb-3">
          <button
            onClick={() => {
              setActiveTab('history');
              setIsCollapsed(false);
              setTimeout(() => searchInputRef.current?.focus(), 100);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'history' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Cari & Riwayat Chat"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('tools');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'tools' ? 'bg-zinc-800 text-fuchsia-400 shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Studio Tools Hub (Prompt Chains, Topology, RAG, Research)"
          >
            <Wrench className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('presets');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'presets' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Agent Presets"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('config');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'config' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Model Parameters"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('orchestrator');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'orchestrator' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Agent Orchestrator"
          >
            <Server className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('queue');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'queue' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Task Queue"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('memory');
              setIsCollapsed(false);
            }}
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'memory' ? 'bg-zinc-800 text-indigo-400 shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Agentic Memory Timeline"
          >
            <BrainCircuit className="w-3.5 h-3.5" />
          </button>
          {onOpenPromptLibrary && (
            <button
              onClick={onOpenPromptLibrary}
              className="p-1.5 rounded-md text-indigo-400 hover:bg-zinc-855 hover:text-indigo-300 transition-all"
              title="Open Prompt Library"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Compact Sessions List */}
        <div className="flex-1 w-full overflow-y-auto px-1.5 space-y-1.5 scrollbar-none flex flex-col items-center">
          {filteredSessions.slice(0, 10).map((s) => {
            const isActive = s.id === activeSessionId;
            return (
              <button
                key={s.id}
                onClick={() => onSelectSession(s.id)}
                className={`relative group p-2 rounded-lg border transition-all ${
                  isActive
                    ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200 shadow-sm'
                    : 'border-zinc-800/60 bg-zinc-900/40 hover:bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                }`}
                title={`${s.title || 'AI Session'} (${s.provider.toUpperCase()})`}
              >
                {s.pinned ? (
                  <Pin className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                ) : (
                  <MessageSquare className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-400' : 'text-zinc-400'}`} />
                )}
                {/* Tooltip on Hover */}
                <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-xl font-sans">
                  <div className="font-medium">{s.title || 'AI Session'}</div>
                  <div className="text-[10px] text-zinc-400 font-mono uppercase">{s.provider} • {s.model}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expand Indicator Footer */}
        <button
          onClick={() => setIsCollapsed(false)}
          className="mt-auto p-1.5 text-zinc-500 hover:text-zinc-300 transition-colors"
          title="Expand Sidebar"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </aside>
    );
  }

  // FULL EXPANDED SIDEBAR VIEW
  return (
    <aside className="w-72 h-full border-r border-zinc-800/60 bg-[#080808] flex flex-col text-zinc-200 shrink-0 z-20 font-sans shadow-2xl transition-all duration-300">
      {/* Action Header */}
      <div className="p-4 border-b border-zinc-800/60 space-y-3 bg-[#0a0a0a]">
        <div className="flex items-center gap-2">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-zinc-200 hover:bg-white text-black font-bold text-xs uppercase tracking-widest shadow-md transition-all active:scale-[0.98]"
          >
            <MessageSquarePlus className="w-4 h-4 stroke-[2.2]" />
            <span>New Session</span>
          </button>

          {/* Narrow / Collapse Sidebar Button */}
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title="Narrow Sidebar"
          >
            <ChevronsLeft className="w-4 h-4 text-zinc-400" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex p-1 rounded-lg bg-zinc-900/60 border border-zinc-800/80 text-xs">
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'history' ? 'bg-zinc-800 text-white font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            History
          </button>
          <button
            onClick={() => setActiveTab('tools')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'tools' ? 'bg-zinc-800 text-fuchsia-300 font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Studio Workspace Tools Hub"
          >
            Tools
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'presets' ? 'bg-zinc-800 text-white font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Presets
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'config' ? 'bg-zinc-800 text-white font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Params
          </button>
          <button
            onClick={() => setActiveTab('orchestrator')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'orchestrator' ? 'bg-zinc-800 text-white font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Agents
          </button>
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'queue' ? 'bg-zinc-800 text-white font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Queue
          </button>
          <button
            onClick={() => setActiveTab('memory')}
            className={`flex-1 py-1.5 rounded font-mono uppercase tracking-wider text-[11px] transition-all text-center ${
              activeTab === 'memory' ? 'bg-zinc-800 text-indigo-400 font-semibold shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Mem
          </button>
        </div>
      </div>

      {/* Sidebar Content Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-zinc-800">
        {/* TAB 1: SESSIONS HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul sesi atau isi percakapan..."
                className="w-full pl-8 pr-8 py-2 bg-[#050505] border border-zinc-800 focus:border-indigo-500/70 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all font-sans"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                  title="Bersihkan pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-zinc-400 px-1 flex justify-between items-center">
              <span>
                {searchQuery ? `Hasil Pencarian (${filteredSessions.length})` : `Semua Sesi (${sessions.length})`}
              </span>
              {!searchQuery && (
                <button
                  onClick={() => {
                    setCreatingFolderParentId(null);
                    setIsCreatingFolder(true);
                  }}
                  className="flex items-center gap-1 text-[9px] text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider font-semibold"
                  title="Tambah Folder Utama"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>+ Folder</span>
                </button>
              )}
            </div>

            {isCreatingFolder && (
              <form onSubmit={handleSaveNewFolder} className="p-2.5 bg-zinc-900/50 border border-zinc-800 rounded-lg space-y-2">
                <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">
                  {creatingFolderParentId ? 'Buat Subfolder Baru' : 'Buat Folder Utama Baru'}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Nama folder..."
                    autoFocus
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 font-sans"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs transition-colors"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingFolder(false);
                      setNewFolderName('');
                      setCreatingFolderParentId(null);
                    }}
                    className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded text-xs transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {sessions.length === 0 && folders.length === 0 ? (
              <div className="text-center py-8 px-4 text-xs text-zinc-500 space-y-1">
                <MessageSquare className="w-8 h-8 mx-auto opacity-30 text-zinc-400" />
                <p>Belum ada riwayat percakapan.</p>
                <p className="text-[10px]">Mulai sesi baru dengan tombol di atas!</p>
              </div>
            ) : searchQuery ? (
              filteredSessions.length === 0 ? (
                <div className="text-center py-8 px-4 text-xs text-zinc-500 space-y-2">
                  <Search className="w-7 h-7 mx-auto opacity-30 text-zinc-400" />
                  <p>Tidak ada sesi yang cocok dengan "{searchQuery}".</p>
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-[11px] text-indigo-400 hover:underline font-mono"
                  >
                    Bersihkan pencarian
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredSessions.map((s) => renderSessionRow(s))}
                </div>
              )
            ) : (
              <div className="space-y-2">
                {/* Render root-level folders recursively */}
                {renderFolderTree(null)}

                {/* Render uncategorized sessions */}
                {sortedUncategorizedSessions.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-zinc-900/40">
                    <div className="text-[9px] font-mono font-bold uppercase tracking-[0.15em] text-zinc-500 px-1 py-0.5 select-none font-semibold">
                      Tanpa Folder
                    </div>
                    {sortedUncategorizedSessions.map((s) => renderSessionRow(s))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: STUDIO TOOLS HUB */}
        {activeTab === 'tools' && (
          <div className="space-y-3 font-sans">
            <div className="px-1 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Studio Tools & Agents
              </span>
              <span className="text-[10px] font-mono text-fuchsia-400 bg-fuchsia-950/60 border border-fuchsia-800/50 px-2 py-0.5 rounded-full">
                10 Modul
              </span>
            </div>

            {/* Category 1: Pipelines & Multi-Agent Network */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-1 font-semibold flex items-center gap-1.5">
                <GitBranch className="w-3 h-3 text-fuchsia-400" />
                <span>Pipelines & Topologies</span>
              </div>

              {/* Agentic Workflow Orchestrator */}
              {onOpenWorkflowOrchestrator && (
                <button
                  type="button"
                  onClick={onOpenWorkflowOrchestrator}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/50 via-zinc-900/90 to-purple-950/40 border border-indigo-500/50 hover:border-indigo-400 hover:bg-indigo-950/60 transition-all group shadow-sm shadow-indigo-950/40 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl pointer-events-none" />
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-900/50 border border-indigo-500/50 text-indigo-300 group-hover:scale-105 transition-transform shrink-0 shadow-inner">
                      <Workflow className="w-4 h-4 text-indigo-400 animate-pulse" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors flex items-center gap-1.5">
                          Workflow Orchestrator
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/60 text-indigo-300 font-bold">
                          Nodes
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Visual node-based interface to chain Security, A11Y, Batch Refactor & Test Generators.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 1. Prompt Chain Editor */}
              {onOpenPromptChainEditor && (
                <button
                  type="button"
                  onClick={onOpenPromptChainEditor}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-fuchsia-950/30 via-zinc-900/90 to-zinc-950 border border-fuchsia-500/30 hover:border-fuchsia-400 hover:bg-fuchsia-950/40 transition-all group shadow-sm shadow-fuchsia-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-fuchsia-900/40 border border-fuchsia-600/40 text-fuchsia-300 group-hover:scale-105 transition-transform shrink-0">
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-fuchsia-300 transition-colors">
                          Prompt Chain Editor
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-700/50 text-fuchsia-300">
                          DAG Flow
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Rancang alur sekuensial AI multi-langkah dengan evaluasi percabangan dinamis.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Dynamic Prompt Template Engine */}
              {onOpenPromptTemplateEngine && (
                <button
                  type="button"
                  onClick={onOpenPromptTemplateEngine}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-purple-950/40 via-zinc-900/90 to-zinc-950 border border-purple-500/40 hover:border-purple-400 hover:bg-purple-950/60 transition-all group shadow-sm shadow-purple-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-purple-900/40 border border-purple-600/40 text-purple-300 group-hover:scale-105 transition-transform shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-purple-300 transition-colors">
                          Dynamic Prompt Engine
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-950 border border-purple-700/50 text-purple-300">
                          Variables
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Re-usable prompt blocks with {"{{variable_name}}"} placeholders for chat injection.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Dynamic Role-Play Personas */}
              {onOpenRolePlayPersonas && (
                <button
                  type="button"
                  onClick={onOpenRolePlayPersonas}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/40 via-zinc-900/90 to-zinc-950 border border-indigo-500/40 hover:border-indigo-400 hover:bg-indigo-950/60 transition-all group shadow-sm shadow-indigo-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-900/40 border border-indigo-600/40 text-indigo-300 group-hover:scale-105 transition-transform shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                          Role-Play Personas
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300">
                          Traits
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Assign personality traits & expert levels to secondary agents.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Asset Bundler */}
              {onOpenAssetBundler && (
                <button
                  type="button"
                  onClick={onOpenAssetBundler}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-emerald-950/40 via-zinc-900/90 to-zinc-950 border border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/60 transition-all group shadow-sm shadow-emerald-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-900/40 border border-emerald-600/40 text-emerald-300 group-hover:scale-105 transition-transform shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-emerald-300 transition-colors">
                          Asset Bundler
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-700/50 text-emerald-300">
                          Build
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Minify & bundle generated artifacts for production.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* API Integration Agent */}
              {onOpenApiIntegration && (
                <button
                  type="button"
                  onClick={onOpenApiIntegration}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-zinc-900/90 to-zinc-950 border border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/60 transition-all group shadow-sm shadow-cyan-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-900/40 border border-cyan-600/40 text-cyan-300 group-hover:scale-105 transition-transform shrink-0">
                      <Server className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors">
                          API Integration
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/50 text-cyan-300">
                          Agent
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Inspect artifacts & generate OpenAPI specs.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Local Project Sync Agent */}
              {onOpenLocalSync && (
                <button
                  type="button"
                  onClick={onOpenLocalSync}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-emerald-950/40 via-zinc-900/90 to-zinc-950 border border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/60 transition-all group shadow-sm shadow-emerald-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-900/40 border border-emerald-600/40 text-emerald-300 group-hover:scale-105 transition-transform shrink-0">
                      <Zap className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-emerald-300 transition-colors">
                          Local Project Sync
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-700/50 text-emerald-300 font-bold">
                          FS API
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Map local directory & enable bi-directional sync with IDE.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Security Scanner Agent */}
              {onOpenSecurityScanner && (
                <button
                  type="button"
                  onClick={onOpenSecurityScanner}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-red-950/40 via-zinc-900/90 to-zinc-950 border border-red-500/40 hover:border-red-400 hover:bg-red-950/60 transition-all group shadow-sm shadow-red-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-red-900/40 border border-red-600/40 text-red-300 group-hover:scale-105 transition-transform shrink-0">
                      <Shield className="w-4 h-4 text-red-400 animate-pulse" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-red-300 transition-colors">
                          Security Scanner
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-red-950 border border-red-700/50 text-red-300 font-bold">
                          Shield
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Scan active source code for security vulnerabilities and apply auto-fixes.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Accessibility Linter Agent */}
              {onOpenAccessibilityLinter && (
                <button
                  type="button"
                  onClick={onOpenAccessibilityLinter}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-blue-950/40 via-zinc-900/90 to-zinc-950 border border-blue-500/40 hover:border-blue-400 hover:bg-blue-950/60 transition-all group shadow-sm shadow-blue-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-600/40 text-blue-300 group-hover:scale-105 transition-transform shrink-0">
                      <Accessibility className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-blue-300 transition-colors">
                          Accessibility Linter
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-950 border border-blue-700/50 text-blue-300 font-bold">
                          A11Y
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Check for ARIA compliance, color contrast, and keyboard gaps.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Agentic Code Contextizer */}
              {onOpenCodeContextizer && (
                <button
                  type="button"
                  onClick={onOpenCodeContextizer}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-zinc-900/90 to-zinc-950 border border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/60 transition-all group shadow-sm shadow-cyan-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-900/40 border border-cyan-600/40 text-cyan-300 group-hover:scale-105 transition-transform shrink-0">
                      <BrainCircuit className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors">
                          Agentic Code Contextizer
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/50 text-cyan-300 font-bold">
                          Context
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Parsel dependensi & struktur kode untuk ringkasan konteks AI yang akurat.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Global Knowledge Graph Agent */}
              {onOpenKnowledgeGraph && (
                <button
                  type="button"
                  onClick={onOpenKnowledgeGraph}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-zinc-900/90 to-zinc-950 border border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/60 transition-all group shadow-sm shadow-cyan-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-900/40 border border-cyan-600/40 text-cyan-300 group-hover:scale-105 transition-transform shrink-0">
                      <Compass className="w-4 h-4 text-cyan-400 animate-spin-slow" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors">
                          Knowledge Graph
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/50 text-cyan-300 font-bold">
                          Cognitive
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Visualize references, relationships, and hidden concepts across docs and chats.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* CI/CD Pipeline Agent */}
              {onOpenCiCdPipeline && (
                <button
                  type="button"
                  onClick={onOpenCiCdPipeline}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/40 via-zinc-900/90 to-zinc-950 border border-indigo-500/40 hover:border-indigo-400 hover:bg-indigo-950/60 transition-all group shadow-sm shadow-indigo-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-900/40 border border-indigo-600/40 text-indigo-300 group-hover:scale-105 transition-transform shrink-0">
                      <Workflow className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                          Automated CI/CD
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300">
                          Deploy
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Generate actions & simulate pipelines.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Tailwind Linter Agent */}
              {onOpenTailwindLinter && (
                <button
                  type="button"
                  onClick={onOpenTailwindLinter}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-fuchsia-950/40 via-zinc-900/90 to-zinc-950 border border-fuchsia-500/40 hover:border-fuchsia-400 hover:bg-fuchsia-950/60 transition-all group shadow-sm shadow-fuchsia-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-fuchsia-900/40 border border-fuchsia-600/40 text-fuchsia-300 group-hover:scale-105 transition-transform shrink-0">
                      <Paintbrush className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-fuchsia-300 transition-colors">
                          Tailwind Linter
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-700/50 text-fuchsia-300">
                          Design
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Fix arbitrary values & theme consistency.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Component Registry Agent */}
              {onOpenComponentRegistry && (
                <button
                  type="button"
                  onClick={onOpenComponentRegistry}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-teal-950/40 via-zinc-900/90 to-zinc-950 border border-teal-500/40 hover:border-teal-400 hover:bg-teal-950/60 transition-all group shadow-sm shadow-teal-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-teal-900/40 border border-teal-600/40 text-teal-300 group-hover:scale-105 transition-transform shrink-0">
                      <Library className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-teal-300 transition-colors">
                          Component Registry
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-teal-950 border border-teal-700/50 text-teal-300">
                          Visual
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Drag & drop UI components visually.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Unit Test Generator */}
              {onOpenUnitTestGenerator && (
                <button
                  type="button"
                  onClick={onOpenUnitTestGenerator}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-zinc-900/90 to-zinc-950 border border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/60 transition-all group shadow-sm shadow-cyan-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-900/40 border border-cyan-600/40 text-cyan-300 group-hover:scale-105 transition-transform shrink-0">
                      <TestTube className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors">
                          Unit Test Generator
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/50 text-cyan-300">
                          QA
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Auto-generate Vitest/Jest suites.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Accessibility Linter */}
              {onOpenAccessibilityLinter && (
                <button
                  type="button"
                  onClick={onOpenAccessibilityLinter}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-amber-950/40 via-zinc-900/90 to-zinc-950 border border-amber-500/40 hover:border-amber-400 hover:bg-amber-950/60 transition-all group shadow-sm shadow-amber-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-900/40 border border-amber-600/40 text-amber-300 group-hover:scale-105 transition-transform shrink-0">
                      <Accessibility className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-amber-300 transition-colors">
                          Accessibility Linter
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-950 border border-amber-700/50 text-amber-300">
                          UI/UX
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Scan & fix ARIA, contrast & keyboard gaps.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Performance Dashboard */}
              {onOpenPerformanceDashboard && (
                <button
                  type="button"
                  onClick={onOpenPerformanceDashboard}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-rose-950/40 via-zinc-900/90 to-zinc-950 border border-rose-500/40 hover:border-rose-400 hover:bg-rose-950/60 transition-all group shadow-sm shadow-rose-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-rose-900/40 border border-rose-600/40 text-rose-300 group-hover:scale-105 transition-transform shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-rose-300 transition-colors">
                          Agentic Performance
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-rose-950 border border-rose-700/50 text-rose-300">
                          Telemetry
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Real-time token & latency monitoring.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Incoming Webhook Agent */}
              {onOpenIncomingWebhook && (
                <button
                  type="button"
                  onClick={onOpenIncomingWebhook}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-purple-950/40 via-zinc-900/90 to-zinc-950 border border-purple-500/40 hover:border-purple-400 hover:bg-purple-950/60 transition-all group shadow-sm shadow-purple-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-purple-900/40 border border-purple-600/40 text-purple-300 group-hover:scale-105 transition-transform shrink-0">
                      <Webhook className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-purple-300 transition-colors">
                          Incoming Webhook Agent
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-950 border border-purple-700/50 text-purple-300 font-bold">
                          Trigger
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        External webhook payloads & live trigger ingestion into chat context.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Context Memory Manager */}
              {onOpenContextMemoryManager && (
                <button
                  type="button"
                  onClick={onOpenContextMemoryManager}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-blue-950/40 via-zinc-900/90 to-zinc-950 border border-blue-500/40 hover:border-blue-400 hover:bg-blue-950/60 transition-all group shadow-sm shadow-blue-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-600/40 text-blue-300 group-hover:scale-105 transition-transform shrink-0">
                      <PieChart className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-blue-300 transition-colors">
                          Context Memory Manager
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-950 border border-blue-700/50 text-blue-300 font-bold">
                          Budget
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Monitor token allocations, memory limits & pin critical milestones.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {onOpenAgentTopology && (
                <button
                  type="button"
                  onClick={onOpenAgentTopology}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/30 via-zinc-900/90 to-zinc-950 border border-indigo-500/30 hover:border-indigo-400 hover:bg-indigo-950/40 transition-all group shadow-sm shadow-indigo-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-900/40 border border-indigo-600/40 text-indigo-300 group-hover:scale-105 transition-transform shrink-0">
                      <GitFork className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                          Agent Topology
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300">
                          Network
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Visualisasi diagram jaringan spesialis agen (Lead, Critic, Security, QA).
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 3. Multi-Agent Swarm Orchestrator */}
              <button
                type="button"
                onClick={() => setActiveTab('orchestrator')}
                className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-purple-950/30 via-zinc-900/90 to-zinc-950 border border-purple-500/30 hover:border-purple-400 hover:bg-purple-950/40 transition-all group shadow-sm shadow-purple-950/20"
              >
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-purple-900/40 border border-purple-600/40 text-purple-300 group-hover:scale-105 transition-transform shrink-0">
                    <Server className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-100 group-hover:text-purple-300 transition-colors">
                        Swarm Orchestrator
                      </span>
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-950 border border-purple-700/50 text-purple-300">
                        Multi-Agent
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                      Konfigurasi tim agen otonom dan strategi konsensus pemecahan masalah.
                    </p>
                  </div>
                </div>
              </button>
            </div>

            {/* Category 2: Code & Project Engineering */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-1 font-semibold flex items-center gap-1.5">
                <Target className="w-3 h-3 text-emerald-400" />
                <span>Code & Tasks</span>
              </div>

              {/* 4. Task Tracker */}
              {onOpenTaskTracker && (
                <button
                  type="button"
                  onClick={onOpenTaskTracker}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-emerald-950/30 via-zinc-900/90 to-zinc-950 border border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-950/40 transition-all group shadow-sm shadow-emerald-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-900/40 border border-emerald-600/40 text-emerald-300 group-hover:scale-105 transition-transform shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-emerald-300 transition-colors">
                          Task Tracker
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-700/50 text-emerald-300">
                          Milestones
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Pantau milestone proyek, sub-tasks kode artifact, dan status penyelesaian.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Auto-Documenter Agent */}
              {onOpenAutoDocumenter && (
                <button
                  type="button"
                  onClick={onOpenAutoDocumenter}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-blue-950/30 via-zinc-900/90 to-zinc-950 border border-blue-500/30 hover:border-blue-400 hover:bg-blue-950/40 transition-all group shadow-sm shadow-blue-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-600/40 text-blue-300 group-hover:scale-105 transition-transform shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-blue-300 transition-colors">
                          Auto-Documenter
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          Architecture
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Otomatis update ARCHITECTURE.md berbasis perubahan kode.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Artifact Cleanup Agent */}
              {onOpenArtifactCleanup && (
                <button
                  type="button"
                  onClick={onOpenArtifactCleanup}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-amber-950/30 via-zinc-900/90 to-zinc-950 border border-amber-500/30 hover:border-amber-400 hover:bg-amber-950/40 transition-all group shadow-sm shadow-amber-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-900/40 border border-amber-600/40 text-amber-300 group-hover:scale-105 transition-transform shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-amber-300 transition-colors">
                          Artifact Cleanup
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Workspace
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Identifikasi & bersihkan artifact usang atau redundan.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 5. Document Knowledge Base (RAG) */}
              {onOpenKnowledgeBase && (
                <button
                  type="button"
                  onClick={onOpenKnowledgeBase}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-teal-950/30 via-zinc-900/90 to-zinc-950 border border-teal-500/30 hover:border-teal-400 hover:bg-teal-900/30 transition-all group shadow-sm shadow-teal-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-teal-900/40 border border-teal-600/40 text-teal-300 group-hover:scale-105 transition-transform shrink-0">
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-teal-300 transition-colors">
                          Knowledge Base (RAG)
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-teal-950 border border-teal-700/50 text-teal-300">
                          Vector DB
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Index berkas dokumen proyek sebagai referensi semantik jawaban model.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 6. Batch Refactor Agent */}
              {onOpenBatchRefactor && (
                <button
                  type="button"
                  onClick={onOpenBatchRefactor}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-purple-950/30 via-zinc-900/90 to-zinc-950 border border-purple-500/30 hover:border-purple-400 hover:bg-purple-900/30 transition-all group shadow-sm shadow-purple-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-purple-900/40 border border-purple-600/40 text-purple-300 group-hover:scale-105 transition-transform shrink-0">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-purple-300 transition-colors">
                          Batch Refactor Agent
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-950 border border-purple-700/50 text-purple-300">
                          Refactor
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Refactoring massal kode otomatis untuk security audit dan perbaikan syntax.
                      </p>
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Category 3: Research & Observability */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-1 font-semibold flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-cyan-400" />
                <span>Research & Analytics</span>
              </div>

              {/* 7. Deep Research Agent */}
              {onOpenDeepResearch && (
                <button
                  type="button"
                  onClick={onOpenDeepResearch}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-cyan-950/30 via-zinc-900/90 to-zinc-950 border border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-900/30 transition-all group shadow-sm shadow-cyan-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-900/40 border border-cyan-600/40 text-cyan-300 group-hover:scale-105 transition-transform shrink-0">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-cyan-300 transition-colors">
                          Deep Research Agent
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/50 text-cyan-300">
                          Search
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Eksplorasi web otonom multi-query dengan sitasi Google Grounding real-time.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 8. Live Collab Share */}
              {onOpenCollabShare && (
                <button
                  type="button"
                  onClick={onOpenCollabShare}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/30 via-zinc-900/90 to-zinc-950 border border-indigo-500/30 hover:border-indigo-400 hover:bg-indigo-900/30 transition-all group shadow-sm shadow-indigo-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className={`p-2 rounded-lg border group-hover:scale-105 transition-transform shrink-0 ${
                      isCollabActive ? 'bg-emerald-900/50 border-emerald-500 text-emerald-300' : 'bg-indigo-900/40 border-indigo-600/40 text-indigo-300'
                    }`}>
                      <Share2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                          Live Collab Share
                        </span>
                        <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                          isCollabActive ? 'bg-emerald-950 border-emerald-600 text-emerald-300' : 'bg-indigo-950 border-indigo-700/50 text-indigo-300'
                        }`}>
                          {isCollabActive ? `Active (${collabUsersCount})` : 'SSE Room'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Bagikan tautan sesi kerja kolaboratif sinkron real-time antar pengguna.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 9. Efficiency Chart & Metrics */}
              {onOpenMetricsModal && (
                <button
                  type="button"
                  onClick={onOpenMetricsModal}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-indigo-950/30 via-zinc-900/90 to-zinc-950 border border-indigo-500/30 hover:border-indigo-400 hover:bg-indigo-900/30 transition-all group shadow-sm shadow-indigo-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-900/40 border border-indigo-600/40 text-indigo-300 group-hover:scale-105 transition-transform shrink-0">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                          Efficiency & Latency
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300">
                          Metrics
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Grafik token throughput, breakdown biaya, dan latensi respons model.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 10. Global Telemetry Overlay */}
              {onOpenTelemetryOverlay && (
                <button
                  type="button"
                  onClick={onOpenTelemetryOverlay}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-purple-950/30 via-zinc-900/90 to-zinc-950 border border-purple-500/30 hover:border-purple-400 hover:bg-purple-900/30 transition-all group shadow-sm shadow-purple-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-purple-900/40 border border-purple-600/40 text-purple-300 group-hover:scale-105 transition-transform shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100 group-hover:text-purple-300 transition-colors">
                          Telemetry Monitor
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-950 border border-purple-700/50 text-purple-300">
                          Real-Time
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Overlay pemantauan throughput token dan latensi sub-agen global.
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* 11. Prompt Library */}
              {onOpenPromptLibrary && (
                <button
                  type="button"
                  onClick={onOpenPromptLibrary}
                  className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-zinc-900/90 to-zinc-950 border border-zinc-800 hover:border-indigo-500/40 transition-all group"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 group-hover:text-indigo-300 group-hover:scale-105 transition-transform shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-200 group-hover:text-indigo-300 transition-colors">
                          Prompt Library
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-400">
                          Personas
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        Koleksi sistem persona dan template instruksi prompt siap pakai.
                      </p>
                    </div>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PRESETS LIBRARY */}
        {activeTab === 'presets' && (
          <div className="space-y-3 font-sans">
            {onOpenPromptChainEditor && (
              <button
                type="button"
                onClick={onOpenPromptChainEditor}
                className="w-full p-2.5 rounded-xl bg-gradient-to-r from-purple-950/50 to-indigo-950/50 border border-purple-800/40 hover:border-purple-500/60 text-purple-200 text-xs font-bold flex items-center justify-between transition-all group shadow-sm shadow-purple-950/20"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-purple-900/60 border border-purple-700/60 shrink-0">
                    <GitBranch className="w-3.5 h-3.5 text-purple-300" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-zinc-100 group-hover:text-purple-300">Prompt Chain Editor</div>
                    <div className="text-[10px] text-zinc-400 font-normal">DAG sekuens & auto-branching gate</div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            )}

            {/* Custom Personas Form */}
            {isFormOpen ? (
              <form onSubmit={handleSavePersona} className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl space-y-3 font-sans">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-zinc-400">
                    {editingPresetId ? 'Edit Persona Kustom' : 'Buat Persona Kustom'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelForm}
                    className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550 block">Nama Persona</label>
                  <input
                    type="text"
                    value={personaName}
                    onChange={(e) => setPersonaName(e.target.value)}
                    placeholder="Contoh: Django Expert, Copywriter"
                    required
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-sans"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550 block">Deskripsi Singkat</label>
                  <input
                    type="text"
                    value={personaDesc}
                    onChange={(e) => setPersonaDesc(e.target.value)}
                    placeholder="Membantu menulis kode backend python..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-sans"
                  />
                </div>

                {/* Provider & Model Row */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550 block">Provider</label>
                    <select
                      value={personaProvider}
                      onChange={(e) => {
                        const prov = e.target.value as any;
                        setPersonaProvider(prov);
                        const models = STANDARD_MODELS[prov] || [];
                        if (models.length > 0) {
                          setPersonaModel(models[0]);
                          setUseCustomModelInput(false);
                        } else {
                          setUseCustomModelInput(true);
                          setPersonaModel('');
                        }
                      }}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-sans cursor-pointer"
                    >
                      <option value="gemini">Google Gemini</option>
                      <option value="openai">OpenAI GPT</option>
                      <option value="anthropic">Anthropic Claude</option>
                      <option value="llamacpp">Llama.cpp (Lokal)</option>
                      <option value="custom">Lainnya / Kustom</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550 block">Model Preset</label>
                    {useCustomModelInput ? (
                      <div className="flex gap-1 items-center">
                        <input
                          type="text"
                          value={customModelText}
                          onChange={(e) => setCustomModelText(e.target.value)}
                          placeholder="ID model..."
                          className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-sans"
                        />
                        {personaProvider !== 'custom' && (
                          <button
                            type="button"
                            onClick={() => setUseCustomModelInput(false)}
                            className="p-1.5 bg-zinc-800 text-zinc-400 hover:text-white rounded text-[10px]"
                            title="Kembali ke standar"
                          >
                            List
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex gap-1 items-center">
                        <select
                          value={personaModel}
                          onChange={(e) => {
                            if (e.target.value === '__custom__') {
                              setUseCustomModelInput(true);
                            } else {
                              setPersonaModel(e.target.value);
                            }
                          }}
                          className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-sans cursor-pointer"
                        >
                          {(STANDARD_MODELS[personaProvider] || []).map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                          <option value="__custom__">+ Tulis Kustom...</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* System Prompt Instructions */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550 block">System Instructions</label>
                  <textarea
                    value={personaSystem}
                    onChange={(e) => setPersonaSystem(e.target.value)}
                    placeholder="Instruksi sistem / cara agen bertindak..."
                    rows={4}
                    required
                    className="w-full p-2 bg-zinc-950 border border-zinc-850 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 resize-none font-sans"
                  />
                </div>

                {/* Temperature Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-550">Temperature</label>
                    <span className="text-xs font-mono font-bold text-indigo-400">{personaTemp.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={personaTemp}
                    onChange={(e) => setPersonaTemp(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-zinc-600">
                    <span>Konsisten (0.0)</span>
                    <span>Kreatif (1.0)</span>
                  </div>
                </div>

                {/* Submit / Cancel Buttons */}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs transition-colors shadow"
                  >
                    Simpan Persona
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelForm}
                    className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-lg text-xs transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : null}

            {/* Custom Personas Section */}
            {!isFormOpen && (
              <div className="space-y-2">
                <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 px-1 flex justify-between items-center">
                  <span>Persona Kustom ({customPresets.length})</span>
                  <button
                    onClick={() => {
                      setIsFormOpen(true);
                      setEditingPresetId(null);
                    }}
                    className="flex items-center gap-1 text-[9px] text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider font-bold"
                    title="Buat Persona Kustom"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat</span>
                  </button>
                </div>

                {customPresets.length === 0 ? (
                  <div className="text-center py-5 px-4 bg-zinc-900/10 border border-zinc-900/60 border-dashed rounded-xl text-[11px] text-zinc-500 italic">
                    Belum ada persona kustom. Klik "Buat" di atas!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {customPresets.map((p) => (
                      <div
                        key={p.id}
                        className="group/preset w-full p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/80 hover:border-indigo-500/50 hover:bg-zinc-900 transition-all space-y-1.5 relative"
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className="flex items-center gap-2 flex-1 cursor-pointer min-w-0"
                            onClick={() => onSelectPreset(p)}
                          >
                            <div className="p-1.5 rounded-lg bg-zinc-800/80 border border-zinc-700/60 shrink-0">
                              {getPresetIcon('Sparkles')}
                            </div>
                            <div className="truncate flex-1 min-w-0">
                              <span className="font-semibold text-xs text-zinc-200 group-hover/preset:text-indigo-300 block truncate">
                                {p.name}
                              </span>
                            </div>
                          </div>
                          
                          {/* Hover Actions */}
                          <div className="flex items-center gap-1 opacity-0 group-hover/preset:opacity-100 transition-opacity shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEditPersona(p);
                              }}
                              className="p-1 rounded text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                              title="Edit Persona"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Apakah Anda yakin ingin menghapus persona kustom "${p.name}"?`)) {
                                  onDeletePreset(p.id);
                                }
                              }}
                              className="p-1 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Hapus Persona"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          
                          <ChevronRight 
                            onClick={() => onSelectPreset(p)}
                            className="w-3.5 h-3.5 text-zinc-500 group-hover/preset:text-indigo-400 transition-transform group-hover/preset:translate-x-0.5 cursor-pointer shrink-0 ml-1 group-hover/preset:opacity-0" 
                          />
                        </div>
                        
                        <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-2">
                          {p.description}
                        </p>
                        
                        <div className="flex items-center justify-between text-[9px] font-mono pt-1 text-zinc-500">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase shrink-0">
                              {p.provider}
                            </span>
                            <span className="truncate max-w-[120px] text-zinc-400">{p.model}</span>
                          </div>
                          {p.temperature !== undefined && (
                            <span className="shrink-0 text-zinc-450">T: {p.temperature.toFixed(1)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Divider line if form is not open */}
            {!isFormOpen && <div className="border-t border-zinc-900/60 my-2" />}

            {/* Standard Agent Archetypes */}
            {!isFormOpen && (
              <div className="space-y-2">
                <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 px-1">
                  Arketipe Agen Standar
                </div>
                {AGENT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => onSelectPreset(preset)}
                    className="w-full text-left p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/80 hover:border-indigo-500/50 hover:bg-zinc-900 transition-all group space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-zinc-800/80 border border-zinc-700/60">
                          {getPresetIcon(preset.icon)}
                        </div>
                        <span className="font-semibold text-xs text-zinc-200 group-hover:text-indigo-300">
                          {preset.name}
                        </span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-2">
                      {preset.description}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1 text-[9px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                        {preset.provider}
                      </span>
                      <span className="text-zinc-500">{preset.model}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONFIG & PARAMETERS */}
        {activeTab === 'config' && (
          <div className="space-y-5 text-xs">
            {/* System Prompt Instruction */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                  SYSTEM PERSONA
                </label>
                {onOpenPromptLibrary && (
                  <button
                    type="button"
                    onClick={onOpenPromptLibrary}
                    className="flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 hover:underline font-mono"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Browse Library</span>
                  </button>
                )}
              </div>
              <textarea
                value={systemPrompt}
                onChange={(e) => onChangeSystemPrompt(e.target.value)}
                placeholder="Instruksikan cara agen merespons..."
                rows={4}
                className="w-full p-2.5 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 resize-none font-sans"
              />
            </div>

            {/* Temperature Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-mono text-zinc-400">
                <span>TEMPERATURE</span>
                <span className="text-indigo-400 font-bold">{modelConfig.temperature}</span>
              </div>
              <div className="h-1 bg-zinc-800 rounded-full overflow-hidden relative">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={modelConfig.temperature}
                  onChange={(e) =>
                    onChangeConfig({ ...modelConfig, temperature: parseFloat(e.target.value) })
                  }
                  className="w-full accent-indigo-500 bg-transparent h-full rounded-lg cursor-pointer absolute inset-0 opacity-100"
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-zinc-500">
                <span>PRECISE (0.0)</span>
                <span>CREATIVE (1.0)</span>
              </div>
            </div>

            {/* Google Search Grounding Toggle */}
            <div className="p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium text-zinc-200 flex items-center gap-1.5 text-xs">
                  <Search className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Google Grounding</span>
                </div>
                <div className="text-[10px] text-zinc-500">Pencarian web otomatis untuk data terkini</div>
              </div>
              <input
                type="checkbox"
                checked={modelConfig.googleSearch}
                onChange={(e) =>
                  onChangeConfig({ ...modelConfig, googleSearch: e.target.checked })
                }
                className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-900/20 border border-zinc-800/60 text-[11px] text-zinc-400 space-y-1">
              <div className="font-semibold text-zinc-300 flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero-Knowledge Local Integrity</span>
              </div>
              <p className="leading-relaxed text-zinc-500 text-[10px]">
                Gemini diproses melalui Server API aman. Model Ollama diproses 100% lokal tanpa kebocoran data.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: AGENT ORCHESTRATOR */}
        {activeTab === 'orchestrator' && (
          <AgenticOrchestrationSidebar 
            onOpenPlayground={onOpenAgenticPlayground} 
            activeSession={activeSession}
            onUpdateSession={onUpdateSession}
          />
        )}

        {/* TAB 5: TASK QUEUE */}
        {activeTab === 'queue' && (
          <TaskQueueSidebar />
        )}

        {/* TAB 6: MEMORY TIMELINE */}
        {activeTab === 'memory' && (
          <AgenticMemoryTimeline />
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-zinc-800/60 bg-[#0a0a0a] text-[10px] text-zinc-500 flex justify-between items-center font-mono">
        <span className="uppercase tracking-widest text-zinc-500">Antigravity Nexus</span>
        <span className="text-emerald-400 font-bold">24ms LATENCY</span>
      </div>
    </aside>
  );
};

