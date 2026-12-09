import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  ChatSession,
  ChatMessage,
  AIProvider,
  LlamaCppStatus,
  ModelConfig,
  CustomProviderConfig,
  AgentPreset,
  CodeArtifact,
  ArtifactVersion,
  PromptTemplate,
  ChatFolder,
  EnvVar,
  AgentPerformanceMetric,
} from './types';
import { DEFAULT_PROMPT_LIBRARY } from './data/promptLibrary';
import { DEFAULT_STARTER_ARTIFACT } from './data/defaultArtifact';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { X, Loader2, GripVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatWorkspace } from './components/ChatWorkspace';
import { ArtifactViewer, NetworkThrottling } from './components/ArtifactViewer';
import { LlamaCppModal } from './components/LlamaCppModal';
import { StdioBridge } from './components/StdioBridge';
import { SettingsModal } from './components/SettingsModal';
import { PromptLibraryModal } from './components/PromptLibraryModal';
import { GlobalTelemetryOverlay } from './components/GlobalTelemetryOverlay';
import metadata from '../metadata.json';
import { detectFilename } from './utils/filenameDetector';
import { parseVariationsFromText } from './utils/variations';
import { AgenticPlaygroundModal } from './components/AgenticPlaygroundModal';
import { SessionMetricsVisualization } from './components/SessionMetricsVisualization';
import { ProjectTaskTrackerModal } from './components/ProjectTaskTracker';
import { DeepResearchAgentModal } from './components/DeepResearchAgentModal';
import { DocumentKnowledgeBaseModal } from './components/DocumentKnowledgeBaseModal';
import { VisualAgentTopologyModal } from './components/VisualAgentTopologyModal';
import { CollaborativeShareModal } from './components/CollaborativeShareModal';
import { BatchRefactorAgentModal } from './components/BatchRefactorAgentModal';
import { AgenticPromptChainEditorModal } from './components/AgenticPromptChainEditorModal';
import { PromptTemplateEngineModal } from './components/PromptTemplateEngineModal';
import { RolePlayPersonaModal, RolePlayPersona } from './components/RolePlayPersonaModal';
import { AssetBundlerModal } from './components/AssetBundlerModal';
import { ApiIntegrationModal } from './components/ApiIntegrationModal';
import { LocalProjectSyncAgent } from './components/LocalProjectSyncAgent';
import { SecurityScannerAgent } from './components/SecurityScannerAgent';
import { GlobalKnowledgeGraphAgent } from './components/GlobalKnowledgeGraphAgent';
import { CiCdPipelineModal } from './components/CiCdPipelineModal';
import { TailwindLinterModal } from './components/TailwindLinterModal';
import { AccessibilityLinterAgent } from './components/AccessibilityLinterAgent';
import { CodeContextizerAgent } from './components/CodeContextizerAgent';
import { PerformanceDashboardAgent } from './components/PerformanceDashboardAgent';
import { AutoDocumenterModal } from './components/AutoDocumenterModal';
import { ArtifactCleanupModal } from './components/ArtifactCleanupModal';
import { ComponentRegistryModal } from './components/ComponentRegistryModal';
import { UnitTestGeneratorModal } from './components/UnitTestGeneratorModal';
import { AgenticWorkflowOrchestratorModal } from './components/AgenticWorkflowOrchestratorModal';
import { IncomingWebhookAgentModal } from './components/IncomingWebhookAgentModal';
import { ContextMemoryManagerModal } from './components/ContextMemoryManagerModal';
import { ProjectMilestone, KnowledgeDocument, CollabUser, RefactoredFileResult } from './types';
import { useAuth } from './context/AuthContext';
import { Auth } from './components/Auth';

const STORAGE_KEY = 'antigravity_ai_sessions_v1';
const STORAGE_KEY_ARCHIVE = 'antigravity_ai_sessions_archive_v1';
const PROMPT_LIB_STORAGE_KEY = 'antigravity_prompt_library_v1';
const MILESTONES_STORAGE_KEY = 'antigravity_project_milestones_v1';
const KNOWLEDGE_DOCS_STORAGE_KEY = 'antigravity_knowledge_docs_v1';

const FEATURE_SCOPE_MILESTONE: ProjectMilestone = {
  id: 'ms_feature_scope_next',
  title: 'Feature Scope: Next Iteration & Autonomous Refinement',
  description: 'Dokumen ruang lingkup fitur (Feature Scope) untuk iterasi berikutnya berdasarkan analisis arsitektur kode dan agen refactoring.',
  status: 'active',
  isPinned: true,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  subTasks: [
    {
      id: 'st_fs_1',
      title: 'Validasi metadata kode-aksi granular pada Refactoring Agent',
      status: 'completed',
      priority: 'critical',
      assignedRole: 'architect',
      targetArtifactFilename: 'src/components/AISuggestionRefactorAgent.tsx',
      createdAt: Date.now(),
      completedAt: Date.now(),
    },
    {
      id: 'st_fs_2',
      title: 'Implementasi analisis berbasis kode pada engine AI Suggestion',
      status: 'completed',
      priority: 'high',
      assignedRole: 'backend',
      targetArtifactFilename: 'server.ts',
      createdAt: Date.now(),
      completedAt: Date.now(),
    },
    {
      id: 'st_fs_3',
      title: 'Setup Firestore Cloud Persistence & Security Rules untuk state aplikasi',
      status: 'todo',
      priority: 'high',
      assignedRole: 'database',
      targetArtifactFilename: 'firestore.rules',
      createdAt: Date.now(),
    },
    {
      id: 'st_fs_4',
      title: 'Generate unit test suite lengkap menggunakan Vitest untuk komponen utama',
      status: 'todo',
      priority: 'medium',
      assignedRole: 'qa',
      targetArtifactFilename: 'src/components/ChatWorkspace.tsx',
      createdAt: Date.now(),
    },
  ],
};

const DEFAULT_INITIAL_MILESTONES: ProjectMilestone[] = [
  {
    id: 'ms_default_1',
    title: 'Milestone 1: Visual Telemetry & Token Efficiency',
    description: 'Pengembangan komponen visualisasi efisiensi token, latensi, dan benchmarking AI model.',
    status: 'completed',
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
    subTasks: [
      {
        id: 'st_default_1',
        title: 'Buat SessionMetricsVisualization.tsx dengan Recharts area & bar charts',
        status: 'completed',
        priority: 'high',
        assignedRole: 'frontend',
        targetArtifactFilename: 'src/components/SessionMetricsVisualization.tsx',
        createdAt: Date.now() - 3600000,
        completedAt: Date.now() - 3000000,
      },
      {
        id: 'st_default_2',
        title: 'Integrasikan tombol Efficiency Chart ke Header.tsx & ChatWorkspace.tsx',
        status: 'completed',
        priority: 'medium',
        assignedRole: 'frontend',
        targetArtifactFilename: 'src/components/Header.tsx',
        createdAt: Date.now() - 3600000,
        completedAt: Date.now() - 2500000,
      },
    ],
  },
  {
    id: 'ms_default_2',
    title: 'Milestone 2: Task Tracking & Milestone Artifact Management',
    description: 'Integrasi komponen pelacakan milestone dan sub-tasks yang terhubung langsung ke kode artifact.',
    status: 'active',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    subTasks: [
      {
        id: 'st_default_3',
        title: 'Definisikan tipe data ProjectMilestone & SubTask di src/types.ts',
        status: 'completed',
        priority: 'high',
        assignedRole: 'types',
        targetArtifactFilename: 'src/types.ts',
        createdAt: Date.now(),
        completedAt: Date.now(),
      },
      {
        id: 'st_default_4',
        title: 'Implementasikan ProjectTaskTracker.tsx dengan filter status & tautan artifact',
        status: 'in_progress',
        priority: 'critical',
        assignedRole: 'frontend',
        targetArtifactFilename: 'src/components/ProjectTaskTracker.tsx',
        createdAt: Date.now(),
      },
      {
        id: 'st_default_5',
        title: 'Uji ekspor laporan milestone ke file Markdown & sinkronisasi Firestore',
        status: 'todo',
        priority: 'medium',
        assignedRole: 'qa',
        createdAt: Date.now(),
      },
    ],
  },
];

export default function App() {
  const { user, loading } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading sessions:', e);
    }
    // Default initial session
    const defaultSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: 'Percakapan Antigravity Baru',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      provider: 'gemini',
      model: 'gemini-3.6-flash',
      systemPrompt: 'Anda adalah Antigravity AI Code Architect, sebuah agen AI canggih dari Google DeepMind. Selalu berikan respons yang terstruktur dalam beberapa bagian yang jelas: 1. Analisis Kebutuhan, 2. Arsitektur & Desain Solusi, 3. Implementasi Kode Modular, dan 4. Panduan Eksekusi.',
    };
    return [defaultSession];
  });

  const [archivedSessions, setArchivedSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ARCHIVE);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading archived sessions:', e);
    }
    return [];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(
    sessions[0]?.id || `session_${Date.now()}`
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isLlamaCppModalOpen, setIsLlamaCppModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isPromptLibraryOpen, setIsPromptLibraryOpen] = useState<boolean>(false);
  const [isAgenticPlaygroundOpen, setIsAgenticPlaygroundOpen] = useState<boolean>(false);
  const [isTelemetryOverlayOpen, setIsTelemetryOverlayOpen] = useState<boolean>(false);
  const [isMetricsModalOpen, setIsMetricsModalOpen] = useState<boolean>(false);
  const [isTaskTrackerOpen, setIsTaskTrackerOpen] = useState<boolean>(false);
  const [isDeepResearchOpen, setIsDeepResearchOpen] = useState<boolean>(false);
  const [isKnowledgeBaseOpen, setIsKnowledgeBaseOpen] = useState<boolean>(false);
  const [isAgentTopologyOpen, setIsAgentTopologyOpen] = useState<boolean>(false);
  const [isPromptChainEditorOpen, setIsPromptChainEditorOpen] = useState<boolean>(false);
  const [isPromptTemplateEngineOpen, setIsPromptTemplateEngineOpen] = useState<boolean>(false);
  const [isRolePlayPersonaOpen, setIsRolePlayPersonaOpen] = useState<boolean>(false);
  const [isAssetBundlerOpen, setIsAssetBundlerOpen] = useState<boolean>(false);
  const [isApiIntegrationOpen, setIsApiIntegrationOpen] = useState<boolean>(false);
  const [isLocalSyncOpen, setIsLocalSyncOpen] = useState<boolean>(false);
  const [isSecurityScannerOpen, setIsSecurityScannerOpen] = useState<boolean>(false);
  const [isWorkflowOrchestratorOpen, setIsWorkflowOrchestratorOpen] = useState<boolean>(false);
  const [isKnowledgeGraphOpen, setIsKnowledgeGraphOpen] = useState<boolean>(false);
  const [isCiCdPipelineOpen, setIsCiCdPipelineOpen] = useState<boolean>(false);
  const [isTailwindLinterOpen, setIsTailwindLinterOpen] = useState<boolean>(false);
  const [isAccessibilityLinterOpen, setIsAccessibilityLinterOpen] = useState<boolean>(false);
  const [isPerformanceDashboardOpen, setIsPerformanceDashboardOpen] = useState<boolean>(false);
  const [isAutoDocumenterOpen, setIsAutoDocumenterOpen] = useState<boolean>(false);
  const [isArtifactCleanupOpen, setIsArtifactCleanupOpen] = useState<boolean>(false);
  const [isCodeContextizerOpen, setIsCodeContextizerOpen] = useState<boolean>(false);
  const [performanceMetrics, setPerformanceMetrics] = useState<AgentPerformanceMetric[]>([]);
  const [sandboxThrottling, setSandboxThrottling] = useState<'none' | 'fast3g' | 'slow3g' | 'offline'>('none');
  const [agenticThrottlingEnabled, setAgenticThrottlingEnabled] = useState<boolean>(true);
  const [isComponentRegistryOpen, setIsComponentRegistryOpen] = useState<boolean>(false);
  const [isBatchRefactorOpen, setIsBatchRefactorOpen] = useState<boolean>(false);
  const [isUnitTestGeneratorOpen, setIsUnitTestGeneratorOpen] = useState<boolean>(false);
  const [isIncomingWebhookOpen, setIsIncomingWebhookOpen] = useState<boolean>(false);
  const [isContextMemoryManagerOpen, setIsContextMemoryManagerOpen] = useState<boolean>(false);
  const [isCollabModalOpen, setIsCollabModalOpen] = useState<boolean>(false);
  const [collabToken, setCollabToken] = useState<string | null>(null);
  const [collabUsers, setCollabUsers] = useState<CollabUser[]>([]);
  const [isCollabConnected, setIsCollabConnected] = useState<boolean>(false);
  const [predictiveBranchingEnabled, setPredictiveBranchingEnabled] = useState<boolean>(false);
  const [heuristicTuning, setHeuristicTuning] = useState<number>(50);
  const [myCollabUserId] = useState<string>(() => {
    return 'user_' + Math.random().toString(36).substring(2, 9);
  });

  const [knowledgeDocuments, setKnowledgeDocuments] = useState<KnowledgeDocument[]>(() => {
    try {
      const saved = localStorage.getItem(KNOWLEDGE_DOCS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.some((d: any) => d.id === 'doc_feature_scope_next')) {
          parsed.unshift({
            id: 'doc_feature_scope_next',
            title: 'Feature Scope: Next Iteration & Autonomous Refinement',
            category: 'architecture',
            content: `# Feature Scope Document: Next Iteration\n\n## Overview\nDokumen ruang lingkup fitur ini merumuskan target pengembangan berikutnya berdasarkan analisis state artefak aktif dan kapabilitas Agen Refactoring.\n\n## Core Objectives\n1. **Granular Code-Action Metadata**: Menyediakan tindakan terstruktur untuk optimasi komponen, penambahan dokumentasi, ekstraksi subkomponen, dan verifikasi tipe.\n2. **Code-Aware AI Suggestion Engine**: Menganalisis riwayat percakapan serta isi kode aktual untuk memberikan saran arsitektur yang presisi.\n3. **Cloud Persistence & Security**: Integrasi Firestore database dan security rules untuk penyimpanan data state pengguna yang aman.\n4. **Automated Testing Suite**: Cakupan unit testing komprehensif menggunakan Vitest & React Testing Library.`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error loading knowledge documents:', e);
    }
    return [
      {
        id: 'doc_feature_scope_next',
        title: 'Feature Scope: Next Iteration & Autonomous Refinement',
        category: 'architecture',
        content: `# Feature Scope Document: Next Iteration\n\n## Overview\nDokumen ruang lingkup fitur ini merumuskan target pengembangan berikutnya berdasarkan analisis state artefak aktif dan kapabilitas Agen Refactoring.\n\n## Core Objectives\n1. **Granular Code-Action Metadata**: Menyediakan tindakan terstruktur untuk optimasi komponen, penambahan dokumentasi, ekstraksi subkomponen, dan verifikasi tipe.\n2. **Code-Aware AI Suggestion Engine**: Menganalisis riwayat percakapan serta isi kode aktual untuk memberikan saran arsitektur yang presisi.\n3. **Cloud Persistence & Security**: Integrasi Firestore database dan security rules untuk penyimpanan data state pengguna yang aman.\n4. **Automated Testing Suite**: Cakupan unit testing komprehensif menggunakan Vitest & React Testing Library.`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
  });

  const handleUpdateKnowledgeDocs = (updated: KnowledgeDocument[]) => {
    setKnowledgeDocuments(updated);
    try {
      localStorage.setItem(KNOWLEDGE_DOCS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Error saving knowledge documents:', e);
    }
  };

  const [milestones, setMilestones] = useState<ProjectMilestone[]>(() => {
    try {
      const saved = localStorage.getItem(MILESTONES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.some((m: any) => m.id === 'ms_feature_scope_next')) {
          parsed.unshift(FEATURE_SCOPE_MILESTONE);
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error loading milestones:', e);
    }
    return [FEATURE_SCOPE_MILESTONE, ...DEFAULT_INITIAL_MILESTONES];
  });

  const handleUpdateMilestones = (updated: ProjectMilestone[]) => {
    setMilestones(updated);
    try {
      localStorage.setItem(MILESTONES_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Error saving milestones:', e);
    }
  };

  const handleToggleSubTask = (milestoneId: string, subTaskId: string) => {
    const updated = milestones.map((m) => {
      if (m.id === milestoneId) {
        const updatedSubTasks = m.subTasks.map((st) => {
          if (st.id === subTaskId) {
            const nextStatus = st.status === 'completed' ? 'todo' : 'completed';
            return {
              ...st,
              status: nextStatus as any,
              completedAt: nextStatus === 'completed' ? Date.now() : undefined,
            };
          }
          return st;
        });
        return { ...m, subTasks: updatedSubTasks, updatedAt: Date.now() };
      }
      return m;
    });
    handleUpdateMilestones(updated);
  };

  const handleTogglePinMilestone = (milestoneId: string) => {
    const updated = milestones.map((m) => {
      if (m.id === milestoneId) {
        return { ...m, isPinned: !m.isPinned, updatedAt: Date.now() };
      }
      return m;
    });
    handleUpdateMilestones(updated);
  };

  // Auto-detect ?collabToken=... from URL on initial load
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('collabToken') || urlParams.get('shareToken');
    if (tokenFromUrl) {
      setCollabToken(tokenFromUrl);
      fetch(`/api/collab/session/${tokenFromUrl}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.session) {
            setSessions((prev) => {
              const exists = prev.find((s) => s.id === data.session.id);
              if (exists) {
                return prev.map((s) => (s.id === data.session.id ? data.session : s));
              }
              return [data.session, ...prev];
            });
            setActiveSessionId(data.session.id);
          }
        })
        .catch((err) => console.error('Error auto-loading collab session:', err));
    }
  }, []);

  // Real-Time SSE Stream Listener for Collaboration Workspace
  useEffect(() => {
    if (!collabToken) {
      setIsCollabConnected(false);
      setCollabUsers([]);
      return;
    }

    const myUserName = user?.displayName || user?.email?.split('@')[0] || 'Rekan Antigravity';
    const sseUrl = `/api/collab/stream/${collabToken}?userId=${myCollabUserId}&userName=${encodeURIComponent(myUserName)}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onopen = () => {
      setIsCollabConnected(true);
    };

    eventSource.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.type === 'init_state') {
          setIsCollabConnected(true);
          if (payload.collaborators) setCollabUsers(payload.collaborators);
          if (payload.session) {
            setSessions((prev) => {
              const exists = prev.find((s) => s.id === payload.session.id);
              if (exists) {
                return prev.map((s) => (s.id === payload.session.id ? payload.session : s));
              }
              return [payload.session, ...prev];
            });
          }
        } else if (payload.type === 'collaborators_updated') {
          if (payload.collaborators) setCollabUsers(payload.collaborators);
        } else if (payload.type === 'workspace_update') {
          if (payload.collaborators) setCollabUsers(payload.collaborators);
          if (payload.session && payload.senderId !== myCollabUserId) {
            setSessions((prev) =>
              prev.map((s) => (s.id === payload.session.id ? payload.session : s))
            );
          }
        }
      } catch (err) {
        console.error('Error parsing collab SSE event:', err);
      }
    };

    eventSource.onerror = () => {
      setIsCollabConnected(false);
    };

    return () => {
      eventSource.close();
      setIsCollabConnected(false);
    };
  }, [collabToken, myCollabUserId, user]);

  const handleGenerateCollabToken = async (): Promise<string | null> => {
    if (!activeSession) return null;
    try {
      const myUserName = user?.displayName || user?.email?.split('@')[0] || 'Pengguna Utama';
      const res = await fetch('/api/collab/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session: activeSession,
          hostName: myUserName,
          hostId: myCollabUserId,
        }),
      });
      const data = await res.json();
      if (data.success && data.token) {
        setCollabToken(data.token);
        const newUrl = `${window.location.pathname}?collabToken=${data.token}`;
        window.history.pushState({}, '', newUrl);
        return data.token;
      }
    } catch (e) {
      console.error('Gagal generate token kolaborasi:', e);
    }
    return null;
  };

  const syncCollabWorkspace = (
    updatedSession: ChatSession,
    eventType: 'chat_message' | 'system_prompt' | 'model_change' | 'title_change' = 'chat_message'
  ) => {
    if (!collabToken) return;
    const myUserName = user?.displayName || user?.email?.split('@')[0] || 'Pengguna Utama';
    fetch('/api/collab/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: collabToken,
        session: updatedSession,
        senderId: myCollabUserId,
        senderName: myUserName,
        eventType,
      }),
    }).catch((e) => console.error('Error syncing collab workspace:', e));
  };
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeArtifacts, setActiveArtifacts] = useState<CodeArtifact[]>([]);
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | undefined>(undefined);

  const extractArtifactsFromSession = (session: ChatSession | undefined): CodeArtifact[] => {
    if (!session || !session.messages || session.messages.length === 0) {
      return [];
    }
    const extractedArts: CodeArtifact[] = [];
    let artCount = 1;

    session.messages.forEach((msg) => {
      if (msg.role === 'assistant' && msg.content) {
        const codeBlockRegex = /```([a-zA-Z0-9_+#-]*)\s*\n?([\s\S]*?)```/g;
        let match;
        while ((match = codeBlockRegex.exec(msg.content)) !== null) {
          const rawLang = (match[1] || '').trim().toLowerCase();
          let rawCode = match[2] || '';
          let cleanedCode = rawCode
            .replace(/^```[a-zA-Z0-9_+#-]*\n?/, '')
            .replace(/\n?```$/, '')
            .replace(/[\uFEFF\u200B]/g, '')
            .trim();

          if (!cleanedCode) continue;

          const lang = rawLang || 'plaintext';
          const filename = detectFilename(cleanedCode, lang, artCount);

          extractedArts.push({
            id: `art_${session.id}_${artCount}`,
            filename,
            language: lang,
            code: cleanedCode,
          });
          artCount++;
        }
      }
    });

    return extractedArts;
  };

  // Keyboard Shortcuts Manager
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if Ctrl or Meta (Cmd on Mac) is pressed
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'n':
            e.preventDefault();
            handleNewChat();
            break;
          case 'b':
            e.preventDefault();
            setIsSidebarOpen((prev) => !prev);
            break;
          case 's':
            e.preventDefault();
            // Dispatch custom event for Commit Artifact
            window.dispatchEvent(new CustomEvent('global-shortcut', { detail: 'commit-artifact' }));
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Automatically update active artifacts when active session or messages change
  useEffect(() => {
    const currentSess = sessions.find((s) => s.id === activeSessionId);
    if (!currentSess) {
      setActiveArtifacts([]);
      setSelectedArtifactId(undefined);
      return;
    }

    const arts = extractArtifactsFromSession(currentSess);
    setActiveArtifacts(arts);
    if (arts.length > 0) {
      // Prioritize selecting renderable web artifacts (HTML, TSX, JSX, SVG)
      const renderableArt = arts.find((a) => {
        const code = a.code || '';
        const isTree = code.includes('├──') || code.includes('└──');
        if (isTree) return false;
        const isHtml =
          code.toLowerCase().includes('<!doctype html') ||
          code.toLowerCase().includes('<html') ||
          a.filename.endsWith('.html');
        const isReact =
          code.includes('return (') ||
          code.includes('function ') ||
          a.filename.endsWith('.tsx') ||
          a.filename.endsWith('.jsx');
        const isSvg =
          code.trim().startsWith('<svg') || a.filename.endsWith('.svg');
        return isHtml || isReact || isSvg;
      });

      setSelectedArtifactId(renderableArt ? renderableArt.id : arts[0].id);
      // Automatically show preview panel whenever artifacts exist
      setIsPreviewPanelOpen(true);
    } else {
      setSelectedArtifactId(undefined);
    }
  }, [activeSessionId, sessions]);

  const [prompts, setPrompts] = useState<PromptTemplate[]>(() => {
    try {
      const saved = localStorage.getItem(PROMPT_LIB_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading prompt library:', e);
    }
    return DEFAULT_PROMPT_LIBRARY;
  });

  // Save custom prompt library to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PROMPT_LIB_STORAGE_KEY, JSON.stringify(prompts));
    } catch (e) {
      console.error('Error saving prompt library:', e);
    }
  }, [prompts]);

  // Save archived sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ARCHIVE, JSON.stringify(archivedSessions));
    } catch (e) {
      console.error('Error saving archived sessions:', e);
    }
  }, [archivedSessions]);

  const handleSavePrompt = (newPrompt: PromptTemplate) => {
    setPrompts((prev) => {
      const exists = prev.some((p) => p.id === newPrompt.id);
      if (exists) {
        return prev.map((p) => (p.id === newPrompt.id ? newPrompt : p));
      }
      return [newPrompt, ...prev];
    });
  };

  const handleDeletePrompt = (promptId: string) => {
    setPrompts((prev) => prev.filter((p) => p.id !== promptId));
  };

  const handleApplyPromptFromLibrary = (prompt: PromptTemplate, useSamplePrompt = false) => {
    setSystemPrompt(prompt.systemPrompt);
    // Update active session system prompt
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, systemPrompt: prompt.systemPrompt } : s))
    );
    if (useSamplePrompt && prompt.samplePrompt) {
      handleSendMessage(prompt.samplePrompt);
    }
  };

  const [currentProvider, setCurrentProvider] = useState<AIProvider>('gemini');
  const [currentModel, setCurrentModel] = useState<string>('gemini-3.7-flash');

  const [llamacppStatus, setLlamacppStatus] = useState<LlamaCppStatus>(() => {
    try {
      const savedUrl = localStorage.getItem('antigravity_llamacpp_url');
      return {
        online: false,
        baseUrl: savedUrl || 'http://localhost:8080',
        models: [],
      };
    } catch (e) {
      return {
        online: false,
        baseUrl: 'http://localhost:8080',
        models: [],
      };
    }
  });

  const [modelConfig, setModelConfig] = useState<ModelConfig>({
    temperature: 0.7,
    topP: 0.95,
    maxTokens: 4096,
    thinkingLevel: 'HIGH',
    googleSearch: false,
  });

  const [customConfig, setCustomConfig] = useState<CustomProviderConfig>({
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o',
  });

  const [isKeyLoaded, setIsKeyLoaded] = useState<boolean>(false);

  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('antigravity_gemini_api_key') || '';
    } catch (e) {
      return '';
    }
  });

  // Load Gemini API Key from DB on mount
  useEffect(() => {
    const loadApiKey = async () => {
      try {
        const response = await fetch('/api/db/settings/antigravity_gemini_api_key');
        const data = await response.json();
        if (data.success && data.value) {
          setGeminiApiKey(data.value);
        }
      } catch (e) {
        console.warn('Could not load Gemini API Key from SQLite, using local fallback:', e);
      } finally {
        setIsKeyLoaded(true);
      }
    };
    loadApiKey();
  }, []);

  useEffect(() => {
    if (!isKeyLoaded) return;
    try {
      localStorage.setItem('antigravity_gemini_api_key', geminiApiKey);
      // Also save to SQLite database settings
      fetch('/api/db/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'antigravity_gemini_api_key', value: geminiApiKey }),
      }).catch(err => console.error('Failed to save API key to SQLite settings:', err));
    } catch (e) {
      console.error('Error saving Gemini API key:', e);
    }
  }, [geminiApiKey, isKeyLoaded]);

  const [geminiCustomModel, setGeminiCustomModel] = useState<string>(() => {
    try {
      return localStorage.getItem('antigravity_gemini_custom_model') || '';
    } catch (e) {
      return '';
    }
  });

  const WORKING_DIR_STORAGE_KEY = 'antigravity_working_directory_v1';
  const [workingDirectory, setWorkingDirectory] = useState<string>(() => {
    try {
      return localStorage.getItem(WORKING_DIR_STORAGE_KEY) || '/app/applet';
    } catch (e) {
      return '/app/applet';
    }
  });

  const handleUpdateWorkingDirectory = (dir: string) => {
    setWorkingDirectory(dir);
    try {
      localStorage.setItem(WORKING_DIR_STORAGE_KEY, dir);
    } catch (e) {
      console.error('Error saving working directory:', e);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('antigravity_gemini_custom_model', geminiCustomModel);
    } catch (e) {
      console.error('Error saving Gemini Custom Model ID:', e);
    }
  }, [geminiCustomModel]);

  // Auto-select custom model if user defines it, or reset to default if cleared
  useEffect(() => {
    if (currentProvider === 'gemini') {
      if (geminiCustomModel && currentModel !== geminiCustomModel) {
        setCurrentModel(geminiCustomModel);
      } else if (!geminiCustomModel && !['gemini-3.7-flash', 'gemini-3.1-pro-preview', 'gemini-3.1-flash-lite', 'gemini-flash-latest'].includes(currentModel)) {
        setCurrentModel('gemini-3.7-flash');
      }
    }
  }, [geminiCustomModel, currentProvider]);

  const [systemPrompt, setSystemPrompt] = useState<string>(
    'Anda adalah Antigravity AI Code Architect, sebuah agen AI canggih dari Google DeepMind.'
  );

  const [draftVariationsEnabled, setDraftVariationsEnabled] = useState<boolean>(false);

  const [folders, setFolders] = useState<ChatFolder[]>(() => {
    try {
      const saved = localStorage.getItem('antigravity_folders_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading folders:', e);
    }
    return [];
  });

  // Load folders from DB on mount
  useEffect(() => {
    const loadFolders = async () => {
      try {
        const response = await fetch('/api/db/settings/antigravity_folders');
        const data = await response.json();
        if (data.success && data.value) {
          const parsed = JSON.parse(data.value);
          if (Array.isArray(parsed)) {
            setFolders(parsed);
          }
        }
      } catch (e) {
        console.warn('Could not load folders from SQLite, using local fallback:', e);
      }
    };
    loadFolders();
  }, []);

  // Save folders to localStorage and DB
  useEffect(() => {
    try {
      localStorage.setItem('antigravity_folders_v1', JSON.stringify(folders));
    } catch (e) {
      console.error('Error saving folders:', e);
    }
    
    fetch('/api/db/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'antigravity_folders', value: JSON.stringify(folders) }),
    }).catch((e) => console.warn('Could not save folders to SQLite:', e));
  }, [folders]);

  const handleCreateFolder = (name: string, parentId: string | null = null) => {
    const newFolder: ChatFolder = {
      id: `folder_${Date.now()}`,
      name,
      parentId,
      createdAt: Date.now(),
      isOpen: true,
    };
    setFolders((prev) => [...prev, newFolder]);
  };

  const handleRenameFolder = (folderId: string, newName: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, name: newName } : f))
    );
  };

  const handleDeleteFolder = (folderId: string) => {
    const folderToDelete = folders.find((f) => f.id === folderId);
    const parentId = folderToDelete ? folderToDelete.parentId : null;

    setFolders((prev) =>
      prev
        .filter((f) => f.id !== folderId)
        .map((f) => (f.parentId === folderId ? { ...f, parentId } : f))
    );

    setSessions((prev) =>
      prev.map((s) => (s.folderId === folderId ? { ...s, folderId: parentId, updatedAt: Date.now() } : s))
    );
  };

  const handleToggleFolderOpen = (folderId: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, isOpen: !f.isOpen } : f))
    );
  };

  const handleMoveSessionToFolder = (sessionId: string, folderId: string | null) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, folderId, updatedAt: Date.now() } : s))
    );
  };

  const [customPresets, setCustomPresets] = useState<AgentPreset[]>(() => {
    try {
      const saved = localStorage.getItem('antigravity_custom_presets_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading custom presets:', e);
    }
    return [];
  });

  // Load custom presets from DB on mount
  useEffect(() => {
    const loadPresets = async () => {
      try {
        const response = await fetch('/api/db/settings/antigravity_custom_presets');
        const data = await response.json();
        if (data.success && data.value) {
          const parsed = JSON.parse(data.value);
          if (Array.isArray(parsed)) {
            setCustomPresets(parsed);
          }
        }
      } catch (e) {
        console.warn('Could not load custom presets from SQLite, using local fallback:', e);
      }
    };
    loadPresets();
  }, []);

  // Save custom presets to localStorage and DB
  useEffect(() => {
    try {
      localStorage.setItem('antigravity_custom_presets_v1', JSON.stringify(customPresets));
    } catch (e) {
      console.error('Error saving custom presets:', e);
    }
    
    fetch('/api/db/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'antigravity_custom_presets', value: JSON.stringify(customPresets) }),
    }).catch((e) => console.warn('Could not save custom presets to SQLite:', e));
  }, [customPresets]);

  const [envVars, setEnvVars] = useState<EnvVar[]>(() => {
    try {
      const saved = localStorage.getItem('antigravity_env_vars_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading env vars:', e);
    }
    return [];
  });

  // Load envVars from DB on mount
  useEffect(() => {
    const loadEnvVars = async () => {
      try {
        const response = await fetch('/api/db/settings/antigravity_env_vars');
        const data = await response.json();
        if (data.success && data.value) {
          const parsed = JSON.parse(data.value);
          if (Array.isArray(parsed)) {
            setEnvVars(parsed);
          }
        }
      } catch (e) {
        console.warn('Could not load env vars from SQLite, using local fallback:', e);
      }
    };
    loadEnvVars();
  }, []);

  // Save envVars to localStorage and DB
  useEffect(() => {
    try {
      localStorage.setItem('antigravity_env_vars_v1', JSON.stringify(envVars));
    } catch (e) {
      console.error('Error saving env vars:', e);
    }
    
    fetch('/api/db/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'antigravity_env_vars', value: JSON.stringify(envVars) }),
    }).catch((e) => console.warn('Could not save env vars to SQLite:', e));
  }, [envVars]);

  const handleCreatePreset = (preset: Omit<AgentPreset, 'id' | 'category' | 'icon'>) => {
    const newPreset: AgentPreset = {
      ...preset,
      id: `preset_${Date.now()}`,
      icon: 'Sparkles',
      category: 'custom',
    };
    setCustomPresets((prev) => [...prev, newPreset]);
  };

  const handleUpdatePreset = (id: string, updatedFields: Partial<AgentPreset>) => {
    setCustomPresets((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
    );
  };

  const handleDeletePreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSelectVariation = (messageId: string, variationIndex: number) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSessionId) return session;
        const updatedMessages = session.messages.map((msg) => {
          if (msg.id !== messageId || !msg.variations || !msg.variations[variationIndex]) return msg;
          const selectedVar = msg.variations[variationIndex];
          if (selectedVar.artifacts && selectedVar.artifacts.length > 0) {
            setActiveArtifacts(selectedVar.artifacts);
            setSelectedArtifactId(selectedVar.artifacts[0].id);
            setIsPreviewPanelOpen(true);
          }
          return {
            ...msg,
            selectedVariationIndex: variationIndex,
          };
        });
        return {
          ...session,
          updatedAt: Date.now(),
          messages: updatedMessages,
        };
      })
    );
  };

  const handleBranchArtifact = (artifactId: string, branchName: string) => {
    const parent = activeArtifacts.find(a => a.id === artifactId);
    if (!parent) return;

    const newBranch: CodeArtifact = {
      ...parent,
      id: `art_branch_${Date.now()}`,
      isBranch: true,
      branchName,
      parentArtifactId: parent.id,
      versions: []
    };

    setActiveArtifacts(prev => [...prev, newBranch]);
    setSelectedArtifactId(newBranch.id);
  };

  const handleMergeBranch = (branchId: string) => {
    const branch = activeArtifacts.find(a => a.id === branchId);
    if (!branch || !branch.parentArtifactId) return;

    const parent = activeArtifacts.find(a => a.id === branch.parentArtifactId);
    if (!parent) return;

    const updatedArtifacts = activeArtifacts.map(a => {
      if (a.id === parent.id) {
        return {
          ...a,
          code: branch.code,
          lastRefactorTimestamp: Date.now(),
          refactorNote: `Merged from branch: ${branch.branchName}`
        };
      }
      return a;
    }).filter(a => a.id !== branchId);

    setActiveArtifacts(updatedArtifacts);
    setSelectedArtifactId(parent.id);
  };

  // Get active session
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  // Load sessions from SQLite on mount
  useEffect(() => {
    const loadFromDb = async () => {
      try {
        const res = await fetch('/api/db/sessions');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.sessions) && data.sessions.length > 0) {
            setSessions(data.sessions);
            setActiveSessionId(data.sessions[0].id);
          }
        }
      } catch (e) {
        console.warn('Could not load sessions from SQLite, falling back to local state:', e);
      }
    };
    loadFromDb();
  }, []);

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');

  // Save active session to SQLite database with 5s debounce & immediate localStorage sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch (e) {
      console.error('Error saving sessions:', e);
    }

    if (!activeSession) return;

    setSaveStatus('saving');
    const timer = setTimeout(() => {
      fetch('/api/db/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeSession),
      })
        .then((res) => {
          if (res.ok) setSaveStatus('saved');
          else setSaveStatus('idle');
        })
        .catch((e) => {
          console.warn('Error auto-saving session to SQLite:', e);
          setSaveStatus('idle');
        });
    }, 5000);

    return () => clearTimeout(timer);
  }, [sessions, activeSession]);

  // Real-time auto-sync to collaborative peers when active session updates
  useEffect(() => {
    if (!collabToken || !activeSession) return;
    const timer = setTimeout(() => {
      syncCollabWorkspace(activeSession, 'chat_message');
    }, 800);
    return () => clearTimeout(timer);
  }, [activeSession?.messages.length, activeSession?.systemPrompt, activeSession?.model, collabToken]);

  // Initial check for Llama.cpp connection status
  useEffect(() => {
    const initialUrl = llamacppStatus.baseUrl || 'http://localhost:8080';
    checkLlamacppStatus(initialUrl);
  }, []);

  const checkLlamacppStatus = async (baseUrl: string) => {
    try {
      localStorage.setItem('antigravity_llamacpp_url', baseUrl);
    } catch (e) {
      console.error('Failed to save llama.cpp URL to localStorage:', e);
    }

    const cleanedUrl = baseUrl.replace(/\/v1\/?$/, '').replace(/\/+$/, '');
    const isLocal = cleanedUrl.includes('localhost') || cleanedUrl.includes('127.0.0.1') || cleanedUrl.includes('0.0.0.0');
    const isAppRunningLocally = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname === '0.0.0.0';

    if (isLocal) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        
        // Direct browser-side fetch to localhost bypasses the Cloud container limitation
        const res = await fetch(`${cleanedUrl}/v1/models`, {
          signal: controller.signal,
          headers: { 'Accept': 'application/json' },
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const models = Array.isArray(data.data) ? data.data : [];
          setLlamacppStatus({
            online: true,
            baseUrl,
            models: models.length > 0 ? models : [{ id: 'local-model', owned_by: 'llama.cpp' }],
            version: 'Llama.cpp Active (Direct Browser Link)',
          });
          return;
        }
      } catch (err: any) {
        console.warn('Direct browser-side check failed, falling back to server-side proxy check:', err);
      }
    }

    try {
      const res = await fetch('/api/llamacpp/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        let statusError = data.error;

        if (!data.online && isLocal) {
          if (isAppRunningLocally) {
            statusError = `${data.error || 'Connection failed.'} \n\nℹ️ Catatan: Aplikasi berjalan lokal di PC Anda. Pastikan server Llama.cpp Anda aktif di port tersebut dan fitur CORS diaktifkan (jalankan: "llama-server --cors" atau nyalakan header CORS di llama.cpp).`;
          } else {
            statusError = `${data.error || 'Connection failed.'} \n\nℹ️ Catatan: Aplikasi ini berjalan di Cloud Server (Cloud Run). Host 'localhost'/'127.0.0.1' di dalam cloud mengacu pada cloud server itu sendiri, bukan PC fisik Anda. Silakan gunakan terowongan publik seperti ngrok (jalankan: "ngrok http 22225" atau sesuaikan dengan port Anda, lalu masukkan URL HTTPS publik ngrok di atas) agar cloud server bisa terhubung ke PC Anda.`;
          }
        }

        setLlamacppStatus({
          online: data.online,
          baseUrl: data.baseUrl,
          models: data.models || [],
          version: data.version,
          error: statusError,
        });
      }
    } catch (err: any) {
      let statusError = err.message;
      if (isLocal) {
        if (isAppRunningLocally) {
          statusError = `${err.message || 'Connection failed.'} \n\nℹ️ Catatan: Aplikasi berjalan lokal di PC Anda. Pastikan server Llama.cpp Anda aktif di port tersebut dan fitur CORS diaktifkan (jalankan: "llama-server --cors" atau nyalakan header CORS di llama.cpp).`;
        } else {
          statusError = `${err.message || 'Connection failed.'} \n\nℹ️ Catatan: Aplikasi ini berjalan di Cloud Server (Cloud Run). Host 'localhost'/'127.0.0.1' di dalam cloud mengacu pada cloud server itu sendiri, bukan PC fisik Anda. Silakan gunakan terowongan publik seperti ngrok (jalankan: "ngrok http 22225" atau sesuaikan dengan port Anda, lalu masukkan URL HTTPS publik ngrok di atas) agar cloud server bisa terhubung ke PC Anda.`;
        }
      }
      setLlamacppStatus((prev) => ({
        ...prev,
        online: false,
        baseUrl,
        error: statusError,
      }));
    }
  };

  const handleSelectModel = (provider: AIProvider, model: string) => {
    setCurrentProvider(provider);
    setCurrentModel(model);

    // Update active session metadata
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSessionId
          ? { ...s, provider, model, updatedAt: Date.now() }
          : s
      )
    );
  };

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: 'Percakapan Antigravity Baru',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      provider: currentProvider,
      model: currentModel,
      systemPrompt,
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const handleDeleteSession = (id: string) => {
    fetch(`/api/db/sessions/${id}`, { method: 'DELETE' }).catch((e) =>
      console.warn('Error deleting session from SQLite:', e)
    );

    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const fallback: ChatSession = {
          id: `session_${Date.now()}`,
          title: 'Percakapan Antigravity Baru',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
          provider: currentProvider,
          model: currentModel,
          systemPrompt,
        };
        setActiveSessionId(fallback.id);
        return [fallback];
      }
      if (activeSessionId === id) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleTogglePinSession = (id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s))
    );
  };

  const handleUpdateMessageReaction = (messageId: string, reaction?: 'upvote' | 'downvote' | null, bookmarked?: boolean) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSessionId) return session;
        const updatedMessages = session.messages.map((msg) => {
          if (msg.id !== messageId) return msg;
          return {
            ...msg,
            reaction: reaction !== undefined ? reaction : msg.reaction,
            bookmarked: bookmarked !== undefined ? bookmarked : msg.bookmarked,
          };
        });
        return {
          ...session,
          updatedAt: Date.now(),
          messages: updatedMessages,
        };
      })
    );
  };

  const handleUpdateSession = (updatedSession: ChatSession) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === updatedSession.id ? updatedSession : s))
    );
  };

  const handleArchiveOldSessions = (daysThreshold: number = 30) => {
    const thresholdDate = Date.now() - daysThreshold * 24 * 60 * 60 * 1000;
    const sessionsToArchive = sessions.filter(
      (s) => s.updatedAt < thresholdDate && !s.pinned && s.id !== activeSessionId
    );

    if (sessionsToArchive.length === 0) return 0;

    setArchivedSessions((prev) => [...prev, ...sessionsToArchive]);
    setSessions((prev) =>
      prev.filter((s) => !sessionsToArchive.some((ta) => ta.id === s.id))
    );

    // Also remove from SQLite
    sessionsToArchive.forEach((s) => {
      fetch(`/api/db/sessions/${s.id}`, { method: 'DELETE' }).catch((e) =>
        console.warn('Error deleting session from SQLite during archive:', e)
      );
    });

    return sessionsToArchive.length;
  };

  const handleRestoreSession = (id: string) => {
    const sessionToRestore = archivedSessions.find((s) => s.id === id);
    if (!sessionToRestore) return;

    setSessions((prev) => [sessionToRestore, ...prev]);
    setArchivedSessions((prev) => prev.filter((s) => s.id !== id));
    setActiveSessionId(id);
  };

  const handleDeleteArchivedSession = (id: string) => {
    setArchivedSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleDownloadArchive = () => {
    const blob = new Blob([JSON.stringify(archivedSessions, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `antigravity_archive_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePurgeArchive = () => {
    if (confirm('Are you sure you want to permanently delete ALL archived sessions? This cannot be undone.')) {
      setArchivedSessions([]);
    }
  };

  const handleSelectPreset = (preset: AgentPreset) => {
    setCurrentProvider(preset.provider);
    setCurrentModel(preset.model);
    setSystemPrompt(preset.systemPrompt);

    if (preset.temperature !== undefined) {
      setModelConfig((prev) => ({ ...prev, temperature: preset.temperature! }));
    }

    const newSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: preset.id === 'antigravity-foundation-generator' ? preset.name : `Preset: ${preset.name}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      provider: preset.provider,
      model: preset.model,
      systemPrompt: preset.systemPrompt,
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const getOptimizedMessages = (messages: ChatMessage[]) => {
    // Keep pinned messages always
    const pinned = messages.filter(m => m.isPinned);
    // Keep last 15 messages regardless of pinning for recent context
    const recent = messages.filter(m => !m.isPinned).slice(-15);
    
    // Sort combined by timestamp
    const combined = [...pinned, ...recent].sort((a, b) => a.timestamp - b.timestamp);
    
    // Remove duplicates (in case a recent message was pinned)
    const unique = Array.from(new Map(combined.map(m => [m.id, m])).values());
    
    return unique;
  };

  const trackPerformance = (metric: AgentPerformanceMetric) => {
    setPerformanceMetrics(prev => [...prev.slice(-100), metric]);
  };

  const handleSendMessage = async (content: string, imageAttachment?: string) => {
    console.log('[App.tsx:handleSendMessage] Function reached. Parameters:', {
      content: content ? `"${content}"` : 'empty',
      hasImageAttachment: !!imageAttachment,
      activeSessionId,
      sessionsCount: sessions.length
    });

    if (!content.trim() && !imageAttachment) {
      console.warn('[App.tsx:handleSendMessage] Cancelled early due to empty content & attachment.');
      return;
    }

    // Track used suggestion if it looks like one of our generated tasks
    const usedSuggestions = JSON.parse(localStorage.getItem('used_suggestions') || '[]');
    const normalizedContent = content.toLowerCase().trim();
    
    // Check if content matches any known suggestion pattern (simple check)
    if (!usedSuggestions.some((s: string) => s.toLowerCase().trim() === normalizedContent)) {
      usedSuggestions.push(content);
      localStorage.setItem('used_suggestions', JSON.stringify(usedSuggestions.slice(-100)));
    }

    const userMessage: ChatMessage = {
      id: `msg_usr_${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now(),
      imageAttachment,
    };

    let currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
    const updatedMessages = [...(currentSession?.messages || []), userMessage];

    // Generate dynamic title if first message
    const dynamicTitle =
      (currentSession?.messages?.length || 0) === 0
        ? content.slice(0, 30) + (content.length > 30 ? '...' : '')
        : currentSession?.title;

    if (!currentSession) {
      // Create a brand new fallback session if the session array is empty
      const newSessionId = activeSessionId || `session_${Date.now()}`;
      const newSession: ChatSession = {
        id: newSessionId,
        title: content.slice(0, 30) + (content.length > 30 ? '...' : ''),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: updatedMessages,
        provider: currentProvider,
        model: currentModel,
        systemPrompt,
      };
      setSessions([newSession]);
      setActiveSessionId(newSessionId);
      currentSession = newSession;
    } else {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? {
                ...s,
                title: dynamicTitle || s.title,
                messages: updatedMessages,
                updatedAt: Date.now(),
              }
            : s
        )
      );
    }

    setIsLoading(true);
    setIsPreviewPanelOpen(true);
    const requestStartTime = Date.now();

    try {
      let data;
      let latencyMs;

      const cleanedUrl = (llamacppStatus.baseUrl || 'http://localhost:8080').replace(/\/v1\/?$/, '').replace(/\/+$/, '');
      const isLocal = cleanedUrl.includes('localhost') || cleanedUrl.includes('127.0.0.1') || cleanedUrl.includes('0.0.0.0');

      if (currentProvider === 'llamacpp' && isLocal) {
        // Direct local browser chat inference
        const optimizedMessages = getOptimizedMessages(updatedMessages);
        const formattedMessages = optimizedMessages.map((m: any) => ({
          role: m.role,
          content: m.content,
        }));

        if (systemPrompt) {
          formattedMessages.unshift({ role: 'system', content: systemPrompt });
        }

        const llamacppRes = await fetch(`${cleanedUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: currentModel || 'local-model',
            messages: formattedMessages,
            stream: false,
            temperature: Number(modelConfig.temperature) || 0.7,
          }),
        });

        latencyMs = Date.now() - requestStartTime;

        if (llamacppRes.ok) {
          const resData = await llamacppRes.json();
          const reply = resData.choices?.[0]?.message?.content || 'Respons kosong dari Llama.cpp.';
          data = {
            success: true,
            provider: 'llamacpp',
            model: currentModel || 'local-model',
            content: reply,
            thinkingProcess: [
              `[Direct Browser Link] Terhubung langsung dari browser Anda ke Llama.cpp di ${cleanedUrl}`,
              `[Model Lokal] Menjalankan inferensi lokal pada model '${currentModel || 'local-model'}'`,
              `[Data Privacy] Pemrosesan 100% lokal, bebas limit dan latency cloud proxy.`
            ],
          };
        } else {
          throw new Error(`Llama.cpp local server returned HTTP error ${llamacppRes.status}. Pastikan server berjalan.`);
        }
      } else {
        const optimizedMessages = getOptimizedMessages(updatedMessages);
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: currentProvider,
            model: currentModel,
            messages: optimizedMessages,
            systemInstruction: systemPrompt,
            temperature: modelConfig.temperature,
            googleSearch: modelConfig.googleSearch,
            llamacppConfig: { baseUrl: llamacppStatus.baseUrl, model: currentModel },
            customConfig,
            geminiApiKey,
            imageAttachment,
            draftVariations: draftVariationsEnabled,
            knowledgeBaseDocs: knowledgeDocuments.filter((d) => d.isActive),
          }),
        });

        latencyMs = Date.now() - requestStartTime;

        if (!res.ok) {
          throw new Error(`HTTP Error ${res.status}`);
        }

        data = await res.json();
      }

      const promptCharCount = (content || '').length + (systemPrompt || '').length;
      const completionCharCount = (data.content || '').length;
      const estimatedPromptTokens = Math.max(1, Math.round(promptCharCount / 4));
      const estimatedCompletionTokens = Math.max(1, Math.round(completionCharCount / 4));

      const tokensUsage = data.tokensUsage || {
        promptTokens: estimatedPromptTokens,
        completionTokens: estimatedCompletionTokens,
        totalTokens: estimatedPromptTokens + estimatedCompletionTokens,
      };

      // Track performance for dashboard
      trackPerformance({
        agentId: currentProvider,
        agentName: currentModel || currentProvider,
        latency: latencyMs,
        tokens: {
          prompt: tokensUsage.promptTokens || 0,
          completion: tokensUsage.completionTokens || 0,
          total: tokensUsage.totalTokens || 0,
        },
        timestamp: Date.now(),
        status: 'success',
        endpoint: currentProvider === 'llamacpp' ? 'local' : 'api/ai/chat'
      });

      const variations = parseVariationsFromText(data.content);

      const assistantMessage: ChatMessage = {
        id: `msg_ast_${Date.now()}`,
        role: 'assistant',
        content: data.content || 'Gagal menerima tanggapan.',
        timestamp: Date.now(),
        provider: data.provider || currentProvider,
        model: data.model || currentModel,
        thinkingProcess: data.thinkingProcess,
        groundingUrls: data.groundingUrls,
        variations: variations.length > 0 ? variations : undefined,
        selectedVariationIndex: variations.length > 0 ? 0 : undefined,
        latencyMs,
        tokensUsage,
      };

      // If variations exist, set active artifacts to variation 0
      if (variations.length > 0 && variations[0].artifacts.length > 0) {
        setActiveArtifacts(variations[0].artifacts);
        setSelectedArtifactId(variations[0].artifacts[0].id);
        setIsPreviewPanelOpen(true);
      } else if (data.content) {
        // Regex handles code blocks with optional language tags and optional file attributes/whitespace
        const codeBlockRegex = /```([a-zA-Z0-9_+#-]*)\s*\n?([\s\S]*?)```/g;
        let match;
        const extractedArts: CodeArtifact[] = [];
        let artCount = 1;

        while ((match = codeBlockRegex.exec(data.content)) !== null) {
          const rawLang = (match[1] || '').trim().toLowerCase();
          let rawCode = match[2] || '';

          // Thoroughly clean and unwrap code
          let cleanedCode = rawCode
            .replace(/^```[a-zA-Z0-9_+#-]*\n?/, '')
            .replace(/\n?```$/, '')
            .replace(/[\uFEFF\u200B]/g, '') // strip BOM and zero-width spaces
            .trim();

          if (!cleanedCode) continue;

          const lang = rawLang || 'plaintext';

          const extMap: Record<string, string> = {
            tsx: 'tsx',
            jsx: 'jsx',
            typescript: 'ts',
            ts: 'ts',
            javascript: 'js',
            js: 'js',
            html: 'html',
            css: 'css',
            json: 'json',
            svg: 'svg',
            python: 'py',
            py: 'py',
            sql: 'sql',
            sh: 'sh',
            bash: 'sh',
            md: 'md',
            markdown: 'md',
          };

          const ext = extMap[lang] || (lang !== 'plaintext' ? lang : 'txt');

          extractedArts.push({
            id: `art_${artCount}_${Date.now()}`,
            filename: detectFilename(cleanedCode, lang, artCount),
            language: lang,
            code: cleanedCode,
          });
          artCount++;
        }

        if (extractedArts.length > 0) {
          setActiveArtifacts(extractedArts);
          setSelectedArtifactId(extractedArts[0].id);
          setIsPreviewPanelOpen(true);
        }
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? {
                ...s,
                messages: [...s.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            : s
        )
      );
    } catch (err: any) {
      console.error('[App.tsx:handleSendMessage] Detailed Error:', {
        error: err,
        message: err.message,
        stack: err.stack,
        type: typeof err
      });
      const errorMessage: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        content: `### ❌ Gagal Memproses Pesan\n\n${err.message || 'Terjadi masalah koneksi.'}\n\nSaran: Pastikan API Key Gemini atau server Ollama lokal aktif.`,
        timestamp: Date.now(),
        provider: currentProvider,
        model: currentModel,
        status: 'error',
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? { ...s, messages: [...s.messages, errorMessage] }
            : s
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayTTS = async (text: string) => {
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, geminiApiKey }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audio) {
          // Play PCM / Base64 Audio via Web Audio API or Audio Blob
          const binary = atob(data.audio);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'audio/wav' });
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.play();
          return;
        }
      }
    } catch (e) {
      console.warn('Backend TTS error, falling back to Web Speech API:', e);
    }

    // Fallback: Browser Web Speech API
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 300));
      utterance.lang = 'id-ID';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleExportChat = async () => {
    const zip = new JSZip();

    // 1. Gather all current active artifacts
    const allArtifacts: CodeArtifact[] = [...activeArtifacts];

    // 2. Scan activeSession messages for any additional code blocks
    if (activeSession) {
      let codeCount = 1;
      activeSession.messages.forEach((msg) => {
        if (msg.role === 'assistant') {
          const codeBlockRegex = /```([a-zA-Z0-9_+#-]+)?\n([\s\S]*?)```/g;
          let match;
          while ((match = codeBlockRegex.exec(msg.content)) !== null) {
            const lang = (match[1] || 'plaintext').trim();
            let code = (match[2] || '').trim();
            if (code) {
              const ext =
                lang === 'tsx' || lang === 'jsx' ? 'tsx' :
                lang === 'javascript' || lang === 'js' ? 'js' :
                lang === 'html' ? 'html' :
                lang === 'css' ? 'css' :
                lang === 'json' ? 'json' :
                lang === 'python' || lang === 'py' ? 'py' : 'txt';

              const fname = `src/Component_${codeCount}.${ext}`;
              if (!allArtifacts.some((a) => a.code === code)) {
                allArtifacts.push({
                  id: `zip_art_${codeCount}_${Date.now()}`,
                  filename: fname,
                  language: lang,
                  code,
                });
              }
              codeCount++;
            }
          }
        }
      });
    }

    // 3. Add files to the ZIP
    const addedFilenames = new Set<string>();
    allArtifacts.forEach((art, idx) => {
      let name = art.filename || `src/App_${idx + 1}.${art.language || 'tsx'}`;
      if (addedFilenames.has(name)) {
        name = `src/File_${idx + 1}_${art.filename || 'code.tsx'}`;
      }
      addedFilenames.add(name);
      zip.file(name, art.code);
    });

    // 4. Add a README.md summary in the ZIP
    if (activeSession) {
      let mdContent = `# ${activeSession.title}\n\n`;
      mdContent += `Generated with SEMPATIN AI Studio Workspace on ${new Date().toLocaleString()}\n\n`;
      mdContent += `## Chat Conversation Log\n\n`;
      for (const msg of activeSession.messages) {
        const sender = msg.role === 'user' ? '👤 User' : '🤖 Antigravity AI';
        mdContent += `### ${sender} (${new Date(msg.timestamp).toLocaleTimeString()})\n\n`;
        mdContent += `${msg.content}\n\n---\n\n`;
      }
      zip.file('CHAT_LOG.md', mdContent);
    }

    // 5. Generate and download ZIP file
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const projectName = (metadata.name || 'project').toLowerCase().replace(/[^a-z0-9]/gi, '_');
    a.download = `${projectName}_source_code.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateArtifact = (
    filename: string,
    code: string,
    explanation: string,
    isCommit: boolean = false,
    versionType: 'initial' | 'batch_refactor' | 'single_refactor' | 'manual_edit' | 'rollback' | 'snapshot' = isCommit ? 'manual_edit' : 'single_refactor'
  ) => {
    // Dispatch global artifact-saved custom event for StdioBridge Build Watcher
    window.dispatchEvent(
      new CustomEvent('artifact-saved', {
        detail: { filename, timestamp: Date.now(), content: code },
      })
    );

    const timestamp = Date.now();

    // Agentic Auto-Documenter Trigger
    fetch('/api/docs/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        changes: {
          filename,
          summary: explanation || (versionType === 'rollback' ? 'Rollback' : 'Refactor'),
          type: versionType,
          timestamp
        },
        geminiApiKey
      })
    }).catch(e => console.error('Documentation sync failed:', e));

    // Update activeArtifacts with version tracking
    setActiveArtifacts((prev) => {
      const updated = [...prev];
      const index = updated.findIndex((a) => (a.filename || a.id) === filename || a.id === filename);
      if (index !== -1) {
        const currentArt = updated[index];
        const prevVersions = currentArt.versions || [
          {
            id: `v_init_${currentArt.id}`,
            code: currentArt.code,
            timestamp: currentArt.lastRefactorTimestamp || timestamp - 1000,
            label: 'Versi Asal (Original)',
            type: 'initial',
          },
        ];

        const newVersion: ArtifactVersion = {
          id: `v_${versionType}_${timestamp}_${Math.random().toString(36).substring(2, 6)}`,
          code: code,
          timestamp,
          label: explanation || (versionType === 'rollback' ? 'Rollback ke Versi Sebelumnya' : 'Pembaruan Kode'),
          type: versionType,
        };

        updated[index] = {
          ...currentArt,
          previousCode: currentArt.code,
          refactorNote: explanation,
          lastRefactorTimestamp: timestamp,
          versions: [...prevVersions, newVersion],
          code: code,
        };
      }
      return updated;
    });

    if (activeSessionId) {
      const isRollback = versionType === 'rollback';
      const assistantMessage: ChatMessage = {
        id: isCommit ? `msg_commit_${Date.now()}` : isRollback ? `msg_rollback_${Date.now()}` : `msg_refactor_${Date.now()}`,
        role: 'assistant',
        content: isCommit
          ? explanation
          : isRollback
          ? `### ⏪ Code Rollback: ${filename}\n\nKode untuk **${filename}** telah berhasil di-rollback ke versi sebelumnya:\n\n> 📝 *Keterangan:* ${explanation}\n\n\`\`\`tsx\n// filename: ${filename}\n${code}\n\`\`\``
          : `### 🛠️ AI Refactor: ${filename}\n\nSaya telah merefaktor kode untuk **${filename}** dengan beberapa peningkatan dan optimasi pola:\n\n\`\`\`tsx\n// filename: ${filename}\n${code}\n\`\`\`\n\n#### 📈 Penjelasan Refactor:\n${explanation}`,
        timestamp: Date.now(),
      };
      
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                messages: [...s.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            : s
        )
      );
    }
  };

  const handleDeleteArtifact = (id: string) => {
    setActiveArtifacts(prev => prev.filter(art => art.id !== id));
  };

  const handleMergeArtifact = (sourceId: string, targetId: string) => {
    setActiveArtifacts(prev => {
      const source = prev.find(a => a.id === sourceId);
      const targetIndex = prev.findIndex(a => a.id === targetId);
      
      if (!source || targetIndex === -1) return prev;

      const updated = [...prev];
      const target = updated[targetIndex];
      
      // Merge: update target with source code and remove source
      updated[targetIndex] = {
        ...target,
        code: source.code,
        lastRefactorTimestamp: Date.now(),
        refactorNote: `Merged from branch: ${source.branchName || 'unknown'}`
      };

      return updated.filter(a => a.id !== sourceId);
    });
  };

  const handleUpdateArtifactFromRefactor = (filename: string, code: string, explanation: string) => {
    setActiveArtifacts((prev) => {
      const updated = [...prev];
      const index = updated.findIndex((a) => (a.filename || a.id) === filename || a.id === filename);
      const timestamp = Date.now();
      if (index !== -1) {
        const currentArt = updated[index];
        const prevVersions = currentArt.versions || [
          {
            id: `v_init_${currentArt.id}`,
            code: currentArt.code,
            timestamp: currentArt.lastRefactorTimestamp || timestamp - 1000,
            label: 'Versi Asal (Original)',
            type: 'initial',
          },
        ];
        const newVersion: ArtifactVersion = {
          id: `v_refactor_${timestamp}_${Math.random().toString(36).substring(2, 6)}`,
          code,
          timestamp,
          label: explanation || 'Pembaruan dari Refactoring Agent',
          type: 'single_refactor',
        };
        updated[index] = {
          ...currentArt,
          previousCode: currentArt.code,
          code,
          refactorNote: explanation,
          lastRefactorTimestamp: timestamp,
          versions: [...prevVersions, newVersion],
        };
      }
      return updated;
    });
  };
  const handleApplyRefactoredFiles = (results: RefactoredFileResult[]) => {
    if (!results || results.length === 0) return;

    let targetArtifactIdToSelect: string | null = null;

    setActiveArtifacts((prev) => {
      const updated = [...prev];
      results.forEach((res) => {
        const index = updated.findIndex((a) => (a.filename || a.id) === res.filename || a.id === res.filename);
        const timestamp = Date.now();
        if (index !== -1) {
          const currentArt = updated[index];
          const prevVersions = currentArt.versions || [
            {
              id: `v_init_${currentArt.id}`,
              code: currentArt.code,
              timestamp: currentArt.lastRefactorTimestamp || timestamp - 1000,
              label: 'Versi Asal (Original)',
              type: 'initial',
            },
          ];

          const newVersion: ArtifactVersion = {
            id: `v_refactor_${timestamp}_${Math.random().toString(36).substring(2, 6)}`,
            code: res.refactoredCode,
            timestamp,
            label: res.changesSummary || 'Batch Refactor Applied',
            type: 'batch_refactor',
          };

          updated[index] = {
            ...currentArt,
            previousCode: currentArt.code, // preserve before-refactor code for direct diff
            refactorNote: res.changesSummary || res.explanation,
            lastRefactorTimestamp: timestamp,
            versions: [...prevVersions, newVersion],
            code: res.refactoredCode,
            language: res.language || currentArt.language,
          };

          if (!targetArtifactIdToSelect) {
            targetArtifactIdToSelect = currentArt.id;
          }
        } else {
          const newId = `art_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
          const newArt: CodeArtifact = {
            id: newId,
            filename: res.filename,
            code: res.refactoredCode,
            language: res.language || 'typescript',
            previousCode: res.originalCode || '',
            refactorNote: res.changesSummary || res.explanation,
            lastRefactorTimestamp: timestamp,
            versions: [
              {
                id: `v_orig_${newId}`,
                code: res.originalCode || '',
                timestamp: timestamp - 1000,
                label: 'Versi Asli',
                type: 'initial',
              },
              {
                id: `v_refactored_${newId}`,
                code: res.refactoredCode,
                timestamp,
                label: res.changesSummary || 'Batch Refactor Applied',
                type: 'batch_refactor',
              },
            ],
          };
          updated.push(newArt);
          if (!targetArtifactIdToSelect) {
            targetArtifactIdToSelect = newId;
          }
        }
      });
      return updated;
    });

    if (targetArtifactIdToSelect) {
      setSelectedArtifactId(targetArtifactIdToSelect);
      setIsPreviewPanelOpen(true);
    }

    const summaryMsg = `🛠️ **Batch Refactor Selesai Diterapkan**\n\nTelah memperbarui **${results.length} berkas artefak** dengan perbaikan kode:\n` +
      results.map((r) => `- \`${r.filename}\`: ${r.changesSummary || r.explanation}`).join('\n') +
      `\n\n> 💡 *Tips: Buka tab **Diff Mode** di panel kanan Artifact Viewer untuk membandingkan secara visual baris-per-baris antara kode sebelum dan sesudah refactoring.*`;
    
    handleSendMessage(summaryMsg);
  };

  const PREVIEW_WIDTH_STORAGE_KEY = 'antigravity_preview_panel_width_px';
  const [isPreviewPanelOpen, setIsPreviewPanelOpen] = useState(true);
  const [isEnlargedPreview, setIsEnlargedPreview] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  
  const [previewPanelWidth, setPreviewPanelWidth] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(PREVIEW_WIDTH_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 320 && parsed <= 1800) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading saved preview width:', e);
    }
    if (typeof window !== 'undefined') {
      return Math.min(680, Math.max(480, Math.floor(window.innerWidth * 0.44)));
    }
    return 600;
  });
  const [isDraggingPreview, setIsDraggingPreview] = useState<boolean>(false);

  // Global mouse and touch listeners for smooth panel resizing
  useEffect(() => {
    if (!isDraggingPreview) return;

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const windowWidth = window.innerWidth;
      // Calculate right pane width from distance between pointer and right screen edge
      const rawWidth = windowWidth - clientX;
      
      // Ensure minimum and maximum boundaries so chat remains usable
      const minWidth = 320;
      const maxAllowedWidth = Math.max(minWidth, windowWidth - (isSidebarOpen ? 288 : 58) - 340);
      const clampedWidth = Math.max(minWidth, Math.min(rawWidth, maxAllowedWidth));

      setPreviewPanelWidth(clampedWidth);
      if (isEnlargedPreview) {
        setIsEnlargedPreview(false);
      }
    };

    const handlePointerUp = () => {
      setIsDraggingPreview(false);
      try {
        setPreviewPanelWidth((curr) => {
          localStorage.setItem(PREVIEW_WIDTH_STORAGE_KEY, String(curr));
          return curr;
        });
      } catch (e) {
        console.error('Error saving preview width:', e);
      }
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isDraggingPreview, isSidebarOpen, isEnlargedPreview]);

  const handleResetPreviewWidth = () => {
    const defaultWidth = Math.min(680, Math.max(480, Math.floor(window.innerWidth * 0.44)));
    setPreviewPanelWidth(defaultWidth);
    setIsEnlargedPreview(false);
    try {
      localStorage.setItem(PREVIEW_WIDTH_STORAGE_KEY, String(defaultWidth));
    } catch (e) {}
  };

  const handleOpenArtifact = (artifact: CodeArtifact) => {
    setActiveArtifacts((prev) => {
      const exists = prev.some((a) => a.id === artifact.id);
      return exists ? prev : [...prev, artifact];
    });
    setSelectedArtifactId(artifact.id);
    setIsPreviewPanelOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <p className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest">Initializing Core Neural Interface...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden select-none">
      {/* Top Header */}
      <Header
        currentProvider={currentProvider}
        currentModel={currentModel}
        onSelectModel={handleSelectModel}
        llamacppStatus={llamacppStatus}
        onOpenLlamaCppModal={() => setIsLlamaCppModalOpen(true)}
        onNewChat={handleNewChat}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onExportChat={handleExportChat}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isPreviewOpen={isPreviewPanelOpen}
        onTogglePreview={() => setIsPreviewPanelOpen(!isPreviewPanelOpen)}
        isTerminalOpen={isTerminalOpen}
        onToggleTerminal={() => setIsTerminalOpen(!isTerminalOpen)}
        saveStatus={saveStatus}
        geminiCustomModel={geminiCustomModel}
        onOpenContextMemoryManager={() => setIsContextMemoryManagerOpen(true)}
        onOpenIncomingWebhook={() => setIsIncomingWebhookOpen(true)}
      />

      {isSettingsModalOpen && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          config={modelConfig}
          onChangeConfig={setModelConfig}
          customConfig={customConfig}
          onChangeCustomConfig={setCustomConfig}
          systemPrompt={systemPrompt}
          onChangeSystemPrompt={setSystemPrompt}
          llamacppUrl={llamacppStatus.baseUrl}
          onChangeLlamacppUrl={(url) => setLlamacppStatus((p) => ({ ...p, baseUrl: url }))}
          geminiApiKey={geminiApiKey}
          onChangeGeminiApiKey={setGeminiApiKey}
          geminiCustomModel={geminiCustomModel}
          onChangeGeminiCustomModel={setGeminiCustomModel}
          envVars={envVars}
          onChangeEnvVars={setEnvVars}
          archivedSessions={archivedSessions}
          onArchiveOldSessions={handleArchiveOldSessions}
          onRestoreSession={handleRestoreSession}
          onDeleteArchivedSession={handleDeleteArchivedSession}
          onDownloadArchive={handleDownloadArchive}
          onPurgeArchive={handlePurgeArchive}
          workingDirectory={workingDirectory}
          onChangeWorkingDirectory={handleUpdateWorkingDirectory}
          agenticThrottlingEnabled={agenticThrottlingEnabled}
          onChangeAgenticThrottlingEnabled={setAgenticThrottlingEnabled}
          predictiveBranchingEnabled={predictiveBranchingEnabled}
          onChangePredictiveBranchingEnabled={setPredictiveBranchingEnabled}
          heuristicTuning={heuristicTuning}
          onChangeHeuristicTuning={setHeuristicTuning}
        />
      )}

      {/* Main Container Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Navigator Sidebar */}
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={(id) => setActiveSessionId(id)}
          onDeleteSession={handleDeleteSession}
          onTogglePinSession={handleTogglePinSession}
          onNewChat={handleNewChat}
          onSelectPreset={handleSelectPreset}
          modelConfig={modelConfig}
          onChangeConfig={setModelConfig}
          systemPrompt={systemPrompt}
          onChangeSystemPrompt={setSystemPrompt}
          onOpenPromptLibrary={() => setIsPromptLibraryOpen(true)}
          folders={folders}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
          onToggleFolderOpen={handleToggleFolderOpen}
          onMoveSessionToFolder={handleMoveSessionToFolder}
          customPresets={customPresets}
          onCreatePreset={handleCreatePreset}
          onDeletePreset={handleDeletePreset}
          onUpdatePreset={handleUpdatePreset}
          onOpenAgenticPlayground={() => setIsAgenticPlaygroundOpen(true)}
          onOpenPromptChainEditor={() => setIsPromptChainEditorOpen(true)}
          onOpenPromptTemplateEngine={() => setIsPromptTemplateEngineOpen(true)}
          onOpenRolePlayPersonas={() => setIsRolePlayPersonaOpen(true)}
          onOpenAssetBundler={() => setIsAssetBundlerOpen(true)}
          onOpenApiIntegration={() => setIsApiIntegrationOpen(true)}
          onOpenLocalSync={() => setIsLocalSyncOpen(true)}
          onOpenSecurityScanner={() => setIsSecurityScannerOpen(true)}
          onOpenWorkflowOrchestrator={() => setIsWorkflowOrchestratorOpen(true)}
          onOpenAccessibilityLinter={() => setIsAccessibilityLinterOpen(true)}
          onOpenPerformanceDashboard={() => setIsPerformanceDashboardOpen(true)}
          onOpenAutoDocumenter={() => setIsAutoDocumenterOpen(true)}
          onOpenArtifactCleanup={() => setIsArtifactCleanupOpen(true)}
          onOpenCodeContextizer={() => setIsCodeContextizerOpen(true)}
          onOpenKnowledgeGraph={() => setIsKnowledgeGraphOpen(true)}
          onOpenIncomingWebhook={() => setIsIncomingWebhookOpen(true)}
          onOpenContextMemoryManager={() => setIsContextMemoryManagerOpen(true)}
          onOpenCiCdPipeline={() => setIsCiCdPipelineOpen(true)}
          onOpenTailwindLinter={() => setIsTailwindLinterOpen(true)}
          onOpenComponentRegistry={() => setIsComponentRegistryOpen(true)}
          onOpenUnitTestGenerator={() => setIsUnitTestGeneratorOpen(true)}
          onOpenTaskTracker={() => setIsTaskTrackerOpen(true)}
          onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
          onOpenAgentTopology={() => setIsAgentTopologyOpen(true)}
          onOpenBatchRefactor={() => setIsBatchRefactorOpen(true)}
          onOpenCollabShare={() => setIsCollabModalOpen(true)}
          onOpenDeepResearch={() => setIsDeepResearchOpen(true)}
          onOpenMetricsModal={() => setIsMetricsModalOpen(true)}
          onOpenTelemetryOverlay={() => setIsTelemetryOverlayOpen(true)}
          isCollabActive={isCollabConnected}
          collabUsersCount={collabUsers.length}
          onUpdateSession={handleUpdateSession}
          activeSession={activeSession}
        />

        {/* Center Main Workspace (Chat & Prompt Input) */}
        <div className={`flex-1 flex flex-col h-full min-w-0 transition-all ${isEnlargedPreview && isPreviewPanelOpen ? 'hidden md:flex' : 'flex'}`}>
          <ChatWorkspace
            messages={activeSession?.messages || []}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            provider={currentProvider}
            model={currentModel}
            onOpenArtifact={handleOpenArtifact}
            onPlayTTS={handlePlayTTS}
            onUpdateMessageReaction={handleUpdateMessageReaction}
            draftVariationsEnabled={draftVariationsEnabled}
            onToggleDraftVariations={() => setDraftVariationsEnabled(!draftVariationsEnabled)}
            onSelectVariation={handleSelectVariation}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onOpenMetricsModal={() => setIsMetricsModalOpen(true)}
            onOpenTaskTracker={() => setIsTaskTrackerOpen(true)}
            onOpenDeepResearch={() => setIsDeepResearchOpen(true)}
            onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
            onOpenAgentTopology={() => setIsAgentTopologyOpen(true)}
            onOpenPromptChainEditor={() => setIsPromptChainEditorOpen(true)}
            onOpenPromptTemplateEngine={() => setIsPromptTemplateEngineOpen(true)}
            onOpenRolePlayPersonas={() => setIsRolePlayPersonaOpen(true)}
            onOpenAssetBundler={() => setIsAssetBundlerOpen(true)}
            onOpenApiIntegration={() => setIsApiIntegrationOpen(true)}
            onOpenCiCdPipeline={() => setIsCiCdPipelineOpen(true)}
            onOpenTailwindLinter={() => setIsTailwindLinterOpen(true)}
            onOpenComponentRegistry={() => setIsComponentRegistryOpen(true)}
            onOpenUnitTestGenerator={() => setIsUnitTestGeneratorOpen(true)}
            onOpenBatchRefactor={() => setIsBatchRefactorOpen(true)}
            onOpenCollabShare={() => setIsCollabModalOpen(true)}
            collabUsersCount={collabUsers.length}
            isCollabActive={isCollabConnected}
            collabToken={collabToken}
            googleSearchEnabled={modelConfig.googleSearch}
            onToggleGoogleSearch={() => setModelConfig((prev) => ({ ...prev, googleSearch: !prev.googleSearch }))}
            milestones={milestones}
            onToggleSubTask={handleToggleSubTask}
            geminiApiKey={geminiApiKey}
            artifacts={activeArtifacts}
            onUpdateArtifact={handleUpdateArtifactFromRefactor}
            agenticThrottlingEnabled={agenticThrottlingEnabled}
            predictiveBranchingEnabled={predictiveBranchingEnabled}
          />
        </div>

        {/* Resizable Divider & Right Preview, Code & Workspace Panel */}
        {isPreviewPanelOpen && (
          <>
            {/* Draggable Splitter Handle between Chat and Preview Panel */}
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                setIsDraggingPreview(true);
              }}
              onTouchStart={() => setIsDraggingPreview(true)}
              onDoubleClick={handleResetPreviewWidth}
              className={`group relative hidden md:flex items-center justify-center w-2 cursor-col-resize z-20 select-none transition-colors shrink-0 ${
                isDraggingPreview
                  ? 'bg-purple-600 shadow-[0_0_12px_rgba(168,85,247,0.6)]'
                  : 'bg-[#08080c] hover:bg-purple-600/40 border-x border-zinc-800/80 hover:border-purple-500/60'
              }`}
              title="Tarik ke kiri / kanan untuk mengubah lebar kolom artefak (Klik 2x untuk reset lebar)"
            >
              {/* Extended Grab Hit Area */}
              <div className="absolute inset-y-0 -left-2 -right-2 w-6 cursor-col-resize" />

              {/* Center Grip Indicator Pill */}
              <div
                className={`flex flex-col items-center justify-center py-4 px-0.5 rounded-full transition-all ${
                  isDraggingPreview
                    ? 'bg-purple-500 text-white shadow-lg scale-110'
                    : 'bg-zinc-800/90 group-hover:bg-purple-500/80 text-zinc-400 group-hover:text-white'
                }`}
              >
                <GripVertical className="w-3 h-3 stroke-[2.5]" />
              </div>

              {/* Live drag dimension badge */}
              {isDraggingPreview && (
                <div className="absolute top-12 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-purple-950/95 border border-purple-500/60 rounded-lg text-[10px] font-mono font-bold text-purple-200 shadow-2xl pointer-events-none whitespace-nowrap z-50 animate-in fade-in">
                  {previewPanelWidth}px ({Math.round((previewPanelWidth / (typeof window !== 'undefined' ? window.innerWidth : 1920)) * 100)}%)
                </div>
              )}
            </div>

            {/* Global Drag Blocker Overlay to prevent iframe from trapping mouse events */}
            {isDraggingPreview && (
              <div
                className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent"
                style={{ cursor: 'col-resize' }}
              />
            )}

            {/* Right Preview, Code & Workspace Panel */}
            <div
              style={{
                width: isEnlargedPreview ? undefined : `${previewPanelWidth}px`,
              }}
              className={`h-full z-10 flex flex-col min-w-0 md:min-w-[320px] shrink-0 ${
                isDraggingPreview ? 'select-none pointer-events-none transition-none' : 'transition-[width] duration-150 ease-out'
              } ${
                isEnlargedPreview
                  ? 'w-full md:w-[88%] lg:w-[92%]'
                  : 'w-full md:w-auto'
              }`}
            >
              <ArtifactViewer
                artifacts={activeArtifacts}
                activeArtifactId={selectedArtifactId}
                allSessionMessages={activeSession?.messages}
                onClose={() => setIsPreviewPanelOpen(false)}
                isEnlarged={isEnlargedPreview}
                onToggleEnlarge={() => setIsEnlargedPreview(!isEnlargedPreview)}
                onLoadDefaultArtifact={() => {
                  setActiveArtifacts([DEFAULT_STARTER_ARTIFACT]);
                  setSelectedArtifactId(DEFAULT_STARTER_ARTIFACT.id);
                }}
                onUpdateArtifact={handleUpdateArtifact}
                onBranchArtifact={handleBranchArtifact}
                onMergeBranch={handleMergeBranch}
                throttling={sandboxThrottling}
                onThrottlingChange={setSandboxThrottling}
              />
            </div>
          </>
        )}
      </div>

        {/* Terminal Panel */}
        <AnimatePresence>
          {isTerminalOpen && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute bottom-0 left-0 right-0 z-50 bg-[#050505] border-t border-zinc-800 shadow-2xl h-[400px] flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-1.5 bg-[#0a0a0a] border-b border-zinc-800 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                  <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">Active System Terminal (Stdio Bridge)</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsTerminalOpen(false)}
                    className="p-1 text-zinc-500 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-hidden">
                <StdioBridge />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      {/* Llama.cpp Modal */}
      <LlamaCppModal
        isOpen={isLlamaCppModalOpen}
        onClose={() => setIsLlamaCppModalOpen(false)}
        status={llamacppStatus}
        onTestConnection={checkLlamacppStatus}
        onSelectModel={(modelName) => handleSelectModel('llamacpp', modelName)}
        sessionTitle={activeSession?.title}
      />

      {/* Settings Modal */}
      {/* Prompt Library Modal */}
      <PromptLibraryModal
        isOpen={isPromptLibraryOpen}
        onClose={() => setIsPromptLibraryOpen(false)}
        prompts={prompts}
        onApplyPrompt={handleApplyPromptFromLibrary}
        onSavePrompt={handleSavePrompt}
        onDeletePrompt={handleDeletePrompt}
      />
      <AgenticPlaygroundModal
        isOpen={isAgenticPlaygroundOpen}
        onClose={() => setIsAgenticPlaygroundOpen(false)}
      />

      <GlobalTelemetryOverlay
        isOpen={isTelemetryOverlayOpen}
        onClose={() => setIsTelemetryOverlayOpen(false)}
        activeProvider={currentProvider}
        activeModel={currentModel}
      />

      <SessionMetricsVisualization
        isOpen={isMetricsModalOpen}
        onClose={() => setIsMetricsModalOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => setActiveSessionId(id)}
      />

      <ProjectTaskTrackerModal
        isOpen={isTaskTrackerOpen}
        onClose={() => setIsTaskTrackerOpen(false)}
        milestones={milestones}
        onUpdateMilestones={handleUpdateMilestones}
        activeSession={activeSession}
        artifacts={activeArtifacts}
        onOpenArtifact={handleOpenArtifact}
        onSendMessage={handleSendMessage}
      />

      <DeepResearchAgentModal
        isOpen={isDeepResearchOpen}
        onClose={() => setIsDeepResearchOpen(false)}
        onInjectToChat={(content) => handleSendMessage(content)}
        geminiApiKey={geminiApiKey}
      />

      <DocumentKnowledgeBaseModal
        isOpen={isKnowledgeBaseOpen}
        onClose={() => setIsKnowledgeBaseOpen(false)}
        documents={knowledgeDocuments}
        onUpdateDocuments={handleUpdateKnowledgeDocs}
        onInjectKnowledgeToChat={(contextText) => handleSendMessage(contextText)}
      />

      <VisualAgentTopologyModal
        isOpen={isAgentTopologyOpen}
        onClose={() => setIsAgentTopologyOpen(false)}
        onInjectResultToChat={(resultText) => handleSendMessage(resultText)}
      />

      <BatchRefactorAgentModal
        isOpen={isBatchRefactorOpen}
        onClose={() => setIsBatchRefactorOpen(false)}
        artifacts={activeArtifacts}
        onApplyRefactoredFiles={handleApplyRefactoredFiles}
        geminiApiKey={geminiApiKey}
      />

      <AgenticPromptChainEditorModal
        isOpen={isPromptChainEditorOpen}
        onClose={() => setIsPromptChainEditorOpen(false)}
        geminiApiKey={geminiApiKey}
        activeArtifacts={activeArtifacts}
        activeSessionMessages={activeSession?.messages}
        onApplyChainOutputToChat={(output, chainName) => {
          handleSendMessage(`[PROMPT CHAIN HASIL: ${chainName}]\n\n${output}`);
          setIsPromptChainEditorOpen(false);
        }}
        onCreateArtifactFromOutput={(filename, code, language) => {
          const newArt: CodeArtifact = {
            id: `art_chain_${Date.now()}`,
            filename,
            language,
            code,
          };
          setActiveArtifacts((prev) => [newArt, ...prev]);
          setSelectedArtifactId(newArt.id);
          setIsPreviewPanelOpen(true);
        }}
      />

      <PromptTemplateEngineModal
        isOpen={isPromptTemplateEngineOpen}
        onClose={() => setIsPromptTemplateEngineOpen(false)}
        onInjectPrompt={(compiledPrompt) => {
          handleSendMessage(compiledPrompt);
        }}
      />

      <RolePlayPersonaModal
        isOpen={isRolePlayPersonaOpen}
        onClose={() => setIsRolePlayPersonaOpen(false)}
        onSelectPersonaForChat={(persona) => {
          if (activeSession) {
            handleUpdateSession({
              ...activeSession,
              systemPrompt: persona.systemPrompt,
              updatedAt: Date.now(),
            });
            handleSendMessage(`[PERSONA ASSIGNED: ${persona.name} - ${persona.title}]\nTone: ${persona.tone}\nEvaluation Logic: ${persona.evaluationLogic}`);
          }
        }}
      />

      <AssetBundlerModal
        isOpen={isAssetBundlerOpen}
        onClose={() => setIsAssetBundlerOpen(false)}
      />

      <ApiIntegrationModal
        isOpen={isApiIntegrationOpen}
        onClose={() => setIsApiIntegrationOpen(false)}
      />

      <LocalProjectSyncAgent
        isOpen={isLocalSyncOpen}
        onClose={() => setIsLocalSyncOpen(false)}
        activeArtifacts={activeArtifacts}
        onUpdateArtifact={handleUpdateArtifact}
      />

      <SecurityScannerAgent
        isOpen={isSecurityScannerOpen}
        onClose={() => setIsSecurityScannerOpen(false)}
        artifacts={activeArtifacts}
        onUpdateArtifact={handleUpdateArtifact}
      />

      <GlobalKnowledgeGraphAgent
        isOpen={isKnowledgeGraphOpen}
        onClose={() => setIsKnowledgeGraphOpen(false)}
        artifacts={activeArtifacts}
        documents={knowledgeDocuments}
        sessions={sessions}
        onOpenChatSession={(sessionId) => {
          setActiveSessionId(sessionId);
          setIsKnowledgeGraphOpen(false);
        }}
        onInjectKnowledge={(content) => {
          // Find if we can inject to the chat input
          const promptInput = document.getElementById('chat-prompt-input') as HTMLTextAreaElement;
          if (promptInput) {
            promptInput.value = content;
            promptInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setIsKnowledgeGraphOpen(false);
        }}
      />

      <CiCdPipelineModal
        isOpen={isCiCdPipelineOpen}
        onClose={() => setIsCiCdPipelineOpen(false)}
      />

      <TailwindLinterModal
        isOpen={isTailwindLinterOpen}
        onClose={() => setIsTailwindLinterOpen(false)}
      />

      <PerformanceDashboardAgent
        isOpen={isPerformanceDashboardOpen}
        onClose={() => setIsPerformanceDashboardOpen(false)}
        metrics={performanceMetrics}
      />

      <AutoDocumenterModal
        isOpen={isAutoDocumenterOpen}
        onClose={() => setIsAutoDocumenterOpen(false)}
      />

      <ArtifactCleanupModal
        isOpen={isArtifactCleanupOpen}
        onClose={() => setIsArtifactCleanupOpen(false)}
        artifacts={activeArtifacts}
        onDeleteArtifact={handleDeleteArtifact}
        onMergeArtifact={handleMergeArtifact}
      />

      <AccessibilityLinterAgent
        isOpen={isAccessibilityLinterOpen}
        onClose={() => setIsAccessibilityLinterOpen(false)}
        artifacts={activeArtifacts}
        onUpdateArtifact={handleUpdateArtifact}
      />

      <CodeContextizerAgent
        isOpen={isCodeContextizerOpen}
        onClose={() => setIsCodeContextizerOpen(false)}
        artifacts={activeArtifacts}
        selectedArtifactId={selectedArtifactId}
      />

      <ComponentRegistryModal
        isOpen={isComponentRegistryOpen}
        onClose={() => setIsComponentRegistryOpen(false)}
        artifacts={activeArtifacts}
      />

      <UnitTestGeneratorModal
        isOpen={isUnitTestGeneratorOpen}
        onClose={() => setIsUnitTestGeneratorOpen(false)}
        artifacts={activeArtifacts}
        geminiApiKey={geminiApiKey || undefined}
      />

      <AgenticWorkflowOrchestratorModal
        isOpen={isWorkflowOrchestratorOpen}
        onClose={() => setIsWorkflowOrchestratorOpen(false)}
        artifacts={activeArtifacts}
        onApplyRefactoredFiles={handleApplyRefactoredFiles}
        onUpdateArtifact={handleUpdateArtifact}
        onInjectResultToChat={(resultText) => handleSendMessage(resultText)}
        onAddNewArtifact={(artifact) => {
          setActiveArtifacts((prev) => [artifact, ...prev]);
          setSelectedArtifactId(artifact.id);
          setIsPreviewPanelOpen(true);
        }}
        geminiApiKey={geminiApiKey}
      />

      <IncomingWebhookAgentModal
        isOpen={isIncomingWebhookOpen}
        onClose={() => setIsIncomingWebhookOpen(false)}
        activeSession={activeSession}
        onInjectWebhookIntoChat={(content, summary) => {
          handleSendMessage(`[INCOMING WEBHOOK TRIGGER: ${summary}]\n\n${content}`);
          setIsIncomingWebhookOpen(false);
        }}
      />

      <ContextMemoryManagerModal
        isOpen={isContextMemoryManagerOpen}
        onClose={() => setIsContextMemoryManagerOpen(false)}
        milestones={milestones}
        onTogglePinMilestone={handleTogglePinMilestone}
        messages={activeSession?.messages || []}
        artifacts={activeArtifacts}
        knowledgeDocs={knowledgeDocuments}
        systemPrompt={activeSession?.systemPrompt || ''}
      />

      {activeSession && (
        <CollaborativeShareModal
          isOpen={isCollabModalOpen}
          onClose={() => setIsCollabModalOpen(false)}
          currentSession={activeSession}
          collabToken={collabToken}
          collaborators={collabUsers}
          isConnected={isCollabConnected}
          onGenerateToken={handleGenerateCollabToken}
          currentUserId={myCollabUserId}
        />
      )}
    </div>
  );
}
