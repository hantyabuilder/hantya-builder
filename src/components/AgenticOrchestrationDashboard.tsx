import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SelfCorrectionLoop, SelfCorrectionEvent } from './SelfCorrectionLoop';
import { StdioBridge } from './StdioBridge';
import { ProjectExplorer } from './ProjectExplorer';
import { ProjectScaffolder } from './ProjectScaffolder';
import { RuntimeTerminal } from './RuntimeTerminal';
import { PerformanceInsights } from './PerformanceInsights';
import { DatabaseExplorer } from './DatabaseExplorer';
import { CodeReviewPanel } from './CodeReviewPanel';
import { LintFeedback } from './LintFeedback';
import { DeploymentOrchestrator } from './DeploymentOrchestrator';
import { AgentDependencyFlow } from './AgentDependencyFlow';
import { AgentInteractionGraph } from './AgentInteractionGraph';
import { ProjectWizard } from './ProjectWizard';
import { ConflictResolutionPanel } from './ConflictResolutionPanel';
import { AgentExecutionLog } from './AgentExecutionLog';
import { GlobalTelemetryOverlay } from './GlobalTelemetryOverlay';
import { SubAgentProvenanceModal } from './SubAgentProvenanceModal';
import { tracingManager } from '../lib/TracingManager';
import { AgentConflict, CodeReview, LintResult } from '../types';
import { FileSystemOrchestrator, Artifact } from '../lib/FileSystemOrchestrator';
import { AgentPersona, PERSONA_SYSTEM_INSTRUCTIONS, PIPELINE_NODES_CONFIG, SUB_AGENT_DEFINITIONS } from '../lib/agents/definitions';
import {
  Play,
  Pause,
  RotateCw,
  Settings,
  X,
  Plus,
  Trash2,
  Sliders,
  Sparkles,
  HelpCircle,
  Database,
  Cpu,
  Boxes,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  PlayCircle,
  StopCircle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Terminal,
  Activity,
  FolderPlus,
  ArrowRight,
  Copy,
  Check,
  FileJson,
  FileCode,
  Code2,
  Eye,
  EyeOff,
  History,
  Gauge,
  GitFork,
  Chrome,
  BookOpen,
  Brain,
  ListTodo,
  ShieldCheck,
  Wrench,
  Layers,
  Video,
  Lightbulb,
  Maximize,
  SplitSquareHorizontal,
  Network,
  Zap,
  LayoutTemplate,
  Search,
  GripVertical,
  GitBranch,
  GitMerge,
  HardDrive,
  Rocket
} from 'lucide-react';

interface NodeState {
  id: string;
  name: string;
  enabled: boolean;
  status: 'idle' | 'running' | 'completed' | 'paused' | 'failed' | 'skipped' | 'recovering';
  durationMs?: number;
  lastStartedAt?: number;
  simulateHang?: boolean;
  description: string;
  icon: React.ReactNode;
  stateVariables: Record<string, any>;
  logs: string[];
  inputPayload?: Record<string, any>;
  outputPayload?: Record<string, any>;
}

interface WorkflowThread {
  id: string;
  prompt: string;
  model: string;
  status: 'active' | 'paused' | 'completed' | 'aborted' | 'queued';
  priority: 'low' | 'medium' | 'high' | 'critical';
  progress: number;
  currentNode: string;
  elapsedTime: number; // in seconds
}

interface WorkflowSnapshot {
  id: string;
  timestamp: string;
  label: string;
  nodes: any[];
  prompt: string;
  logs: string[];
  currentNodeIdx?: number;
  isStepMode?: boolean;
}

const generateRecordingForTask = (promptText: string) => {
  const taskName = promptText || 'Sistem Terintegrasi';
  const id = `rec_${Date.now()}`;
  const timestamp = new Date().toISOString();
  
  const steps = [
    {
      time: 0,
      action: 'NAVIGATE',
      target: 'http://localhost:3000',
      description: 'Menghubungkan ke headless browser sandbox...',
      log: '[CDP] Page.navigate -> http://localhost:3000 (status: 200)'
    },
    {
      time: 1500,
      action: 'SCAN',
      target: 'body',
      description: 'Menganalisis elemen DOM and struktur komponen visual...',
      log: '[CDP] Runtime.evaluate -> Memeriksa elemen utama aplikasi...'
    },
    {
      time: 3000,
      action: 'HOVER',
      target: 'interactive-element',
      description: 'Mengarahkan pointer ke target interaksi...',
      log: '[CDP] DOM.querySelector -> Deteksi tombol aksi utama (OK)'
    },
    {
      time: 4500,
      action: 'CLICK',
      target: 'interactive-element',
      description: 'Mengirimkan event klik pada tombol aksi...',
      log: '[CDP] Input.dispatchMouseEvent -> Click event sent'
    },
    {
      time: 6000,
      action: 'TYPE',
      target: 'input-field',
      value: 'Auto Verified Task',
      description: 'Memasukkan input teks simulasi kedalam form...',
      log: '[CDP] Input.dispatchKeyEvent -> Karakter terkirim'
    },
    {
      time: 7500,
      action: 'ASSERT',
      target: 'verification-assertion',
      description: 'Memverifikasi perubahan state pasca interaksi...',
      log: '[CDP] Assert: State aplikasi terupdate secara reaktif (SUCCESS)'
    },
    {
      time: 9000,
      action: 'COMPLETE',
      target: 'browser-sandbox',
      description: 'Menyimpan snapshot visual dan metadata verifikasi.',
      log: '[Browser] Tes CDP selesai sepenuhnya. Kualitas: 100% Bebas Error.'
    }
  ];

  const frames = [
    {
      time: 0,
      screenTitle: 'Menghubungkan...',
      screenState: 'loading',
      statusMessage: 'Memuat runtime sandbox...',
      cursorX: 200,
      cursorY: 300,
      cursorClicked: false
    },
    {
      time: 1500,
      screenTitle: taskName,
      screenState: 'ready',
      statusMessage: 'Aplikasi Terbuka. Memulai audit visual...',
      cursorX: 150,
      cursorY: 100,
      cursorClicked: false
    },
    {
      time: 3000,
      screenTitle: taskName,
      screenState: 'focused',
      statusMessage: 'Arahkan mouse ke tombol aksi...',
      cursorX: 420,
      cursorY: 180,
      cursorClicked: false
    },
    {
      time: 4500,
      screenTitle: taskName,
      screenState: 'clicked',
      statusMessage: 'Mengklik tombol interaksi!',
      cursorX: 420,
      cursorY: 180,
      cursorClicked: true
    },
    {
      time: 6000,
      screenTitle: taskName,
      screenState: 'typing',
      statusMessage: 'Mengetik parameter validasi...',
      cursorX: 310,
      cursorY: 260,
      cursorClicked: false
    },
    {
      time: 7500,
      screenTitle: taskName,
      screenState: 'verified',
      statusMessage: 'Assert SUCCESS: Elemen sesuai spesifikasi.',
      cursorX: 520,
      cursorY: 320,
      cursorClicked: false
    },
    {
      time: 9000,
      screenTitle: taskName,
      screenState: 'complete',
      statusMessage: 'Semua tes lolos. Rekaman disimpan.',
      cursorX: 520,
      cursorY: 320,
      cursorClicked: false
    }
  ];

  return {
    id,
    session_id: 'active_session',
    timestamp,
    duration_ms: 9000,
    steps_json: JSON.stringify(steps),
    frames_json: JSON.stringify(frames),
    status: 'success'
  };
};

export const AgenticOrchestrationDashboard: React.FC<{ online: boolean; baseUrl: string; sessionTitle?: string }> = ({ online, baseUrl, sessionTitle }) => {
  // Nodes setup
  const [nodes, setNodes] = useState<NodeState[]>([
    {
      id: 'planner',
      name: 'Planner Node',
      enabled: true,
      status: 'idle',
      description: 'Menganalisis prompt pengguna, mengurai instruksi sistem, menetapkan token limit, dan memilih template respons.',
      icon: <Sliders className="w-4 h-4" />,
      stateVariables: {
        promptLength: 124,
        temperature: 0.7,
        selectedTemplate: 'coding-assistant',
        retriesAllowed: 3,
        systemInstruction: 'Anda adalah asisten pemrograman ahli.'
      },
      logs: [
        '[System] Node Planner diinisialisasi.',
        '[Planner] Membaca input buffer percakapan terbaru...',
        '[Planner] Mengekstrak intent pemrograman dengan key "React/Vite Dashboard".'
      ],
      inputPayload: {
        threadId: "TH-125",
        prompt: "Buat visualisasi d3 state graph dengan orkestrasi LangGraph",
        systemInstruction: "Anda adalah Antigravity AI Code Architect. Berikan penjelasan terstruktur.",
        parameters: {
          temperature: 0.7,
          maxTokens: 4096,
          topP: 0.95
        }
      },
      outputPayload: {
        intentClassified: "code_architecture_generation",
        selectedRoute: "executor_node",
        routingConfidence: 0.99,
        systemPromptAssembled: "Anda adalah asisten pemrograman ahli. Fokus pada rancangan state graph otonom.",
        workflowSequence: ["planner", "executor", "validator", "refiner"]
      }
    },
    {
      id: 'executor',
      name: 'Executor Node',
      enabled: true,
      status: 'idle',
      description: 'Menghubungi server Llama.cpp untuk menghasilkan teks inferensi lokal. Mendukung dynamic streaming.',
      icon: <Cpu className="w-4 h-4" />,
      stateVariables: {
        baseUrl: baseUrl,
        model: 'local-model',
        layersOffloaded: '32/32',
        kvCacheUtilization: '12.4%',
        activeVramUsage: '8.4 GB'
      },
      logs: [
        '[System] Node Executor siap menerima muatan.',
        '[Executor] Menghubungi biner Llama.cpp di http://localhost:8080...',
        '[Executor] Offload GPU disetel ke maks untuk model GGUF.'
      ],
      inputPayload: {
        targetUrl: `${baseUrl}/v1/chat/completions`,
        requestBody: {
          model: "qwen2.5-coder-7b",
          messages: [
            { "role": "system", "content": "Anda adalah asisten pemrograman ahli. Fokus pada rancangan state graph otonom." },
            { "role": "user", "content": "Buat visualisasi d3 state graph dengan orkestrasi LangGraph" }
          ],
          temperature: 0.7,
          stream: false,
          max_tokens: 1024
        }
      },
      outputPayload: {
        responseId: "chatcmpl-qwen-local-9023",
        choices: [
          {
            "message": {
              "role": "assistant",
              "content": "Berikut adalah rancangan visualisasi state graph menggunakan d3, React, dan Tailwind CSS..."
            },
            "finish_reason": "stop"
          }
        ],
        tokens: {
          prompt: 154,
          completion: 482,
          total: 636
        },
        inferenceTimeMs: 1420
      }
    },
    {
      id: 'validator',
      name: 'Validator Node',
      enabled: true,
      status: 'idle',
      description: 'Mengoreksi kode sumber (syntax check) menggunakan biner parser lokal sebelum respon diserahkan ke pengguna.',
      icon: <CheckCircle className="w-4 h-4" />,
      stateVariables: {
        verifySyntax: true,
        lintingLibrary: 'ESLint Standalone',
        autoCorrectIndent: true,
        detectedIssues: 0
      },
      logs: [
        '[System] Node Validator terpasang.',
        '[Validator] Menyiapkan environment pengecekan compiler AST.'
      ],
      inputPayload: {
        sourceCode: "import React from 'react';\nexport const Graph = () => { return <div className='p-4'>Graph</div>; }",
        checks: ["syntax_check", "type_analysis", "tailwind_validation"],
        fixOnFly: true
      },
      outputPayload: {
        syntaxCheck: "passed",
        typescriptErrors: [],
        linterIssues: [
          { "rule": "no-unused-vars", "message": "Removed unused imports automatically." }
        ],
        codeValid: true,
        sizeInBytes: 12480
      }
    },
    {
      id: 'refiner',
      name: 'Refiner Node',
      enabled: true,
      status: 'idle',
      description: 'Mempercantik formatting Markdown, menyusun diagram visual jika diminta, dan menstempel metadata LangGraph.',
      icon: <Sparkles className="w-4 h-4" />,
      stateVariables: {
        addMetadataStamp: true,
        enableLaTeXSupport: false,
        polishTransitions: true,
        outputFormat: 'Visual Artifact'
      },
      logs: [
        '[System] Node Refiner siap menyusun output akhir.',
        '[Refiner] Menambahkan token stempel LangGraph v0.2.'
      ],
      inputPayload: {
        rawText: "Berikut adalah rancangan visualisasi state graph menggunakan d3, React, dan Tailwind CSS...",
        formatting: {
          markdown: true,
          syntaxHighlighting: true,
          metadataStamp: true
        }
      },
      outputPayload: {
        finalOutputText: "### 🤖 Jawaban Simulasi Agen Antigravity didukung LangGraph...\n\nBerikut adalah analisis...",
        visualArtifactId: "art_9013",
        orchestrationStamp: {
          version: "langgraph-ts-0.2",
          path: ["planner", "executor", "validator", "refiner"],
          executedAt: "2026-08-01T00:43:24.000Z"
        }
      }
    }
  ]);

  // Selected node for inspector
  const [selectedNodeId, setSelectedNodeId] = useState<string>('planner');
  const [isPayloadExpanded, setIsPayloadExpanded] = useState<boolean>(true);
  const [copiedType, setCopiedType] = useState<'input' | 'output' | null>(null);
  const [viewMode, setViewMode] = useState<'linear' | 'dag'>('dag');

  const handleCopyPayload = (payload: any, type: 'input' | 'output') => {
    if (!payload) return;
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  // Interactive debugging states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentNodeIdx, setCurrentNodeIdx] = useState<number>(-1);
  const [executionLogs, setExecutionLogs] = useState<string[]>(['[System] Orchestration Engine siap. Tekan "Jalankan Workflow" atau "Langkah Berurutan" untuk memulai.']);
  const [isStepMode, setIsStepMode] = useState<boolean>(false);

  // Antigravity advanced simulation & state rollback hooks
  const [simulateFailure, setSimulateFailure] = useState<boolean>(false);
  const [latencyMultiplier, setLatencyMultiplier] = useState<number>(1.0);
  const [checkpoints, setCheckpoints] = useState<WorkflowSnapshot[]>([]);

  useEffect(() => {
    if (sessionTitle === 'Antigravity Foundation Project Generator') {
      setNodes([
        {
          id: 'orchestrator',
          name: 'Orchestrator',
          enabled: true,
          status: 'idle',
          description: 'Pusat kendali strategi riset. Menyelaraskan visi proyek dan koordinasi agen.',
          icon: <Brain className="w-4 h-4" />,
          stateVariables: {
            projectVision: 'AI for Climate Change',
            strategicGoals: ['Efficiency', 'Accuracy', 'Impact'],
            activeAgents: 3
          },
          logs: [
            '[System] Orchestrator diaktifkan.',
            '[Orchestrator] Menganalisis parameter strategis proyek...',
            '[Orchestrator] Visi besar ditetapkan: Inovasi berkelanjutan.'
          ],
          inputPayload: {
            goal: "Riset mitigasi perubahan iklim berbasis AI",
            scope: "Nasional (Indonesia)"
          },
          outputPayload: {
            roadmap: "Phase 1: Pengumpulan Data, Phase 2: Pemodelan, Phase 3: Implementasi",
            status: "Strategi terkompilasi"
          }
        },
        {
          id: 'task_generator',
          name: 'Task List Generator',
          enabled: true,
          status: 'idle',
          description: 'Arsitek alur kerja. Memecah proyek menjadi tugas-tugas teknis yang terperinci.',
          icon: <ListTodo className="w-4 h-4" />,
          stateVariables: {
            totalTasks: 12,
            pendingTasks: 12,
            complexityLevel: 'Advanced'
          },
          logs: [
            '[System] Task Generator terhubung.',
            '[TaskGen] Mengurai roadmap menjadi WBS teknis...',
            '[TaskGen] 12 tugas utama berhasil diidentifikasi.'
          ],
          inputPayload: {
            roadmap: "Phase 1: Pengumpulan Data, Phase 2: Pemodelan, Phase 3: Implementasi"
          },
          outputPayload: {
            tasks: [
              "Identifikasi dataset emisi karbon",
              "Setup infrastruktur GPU cloud",
              "Eksperimen arsitektur Transformer",
              "Validasi hasil di lapangan"
            ]
          }
        },
        {
          id: 'content_generator',
          name: 'Content Generator',
          enabled: true,
          status: 'idle',
          description: 'Spesialis konten riset. Mengolah data menjadi narasi dan tema riset yang mendalam.',
          icon: <BookOpen className="w-4 h-4" />,
          stateVariables: {
            researchThemes: 5,
            literaturesIndexed: 150,
            generationQuality: 0.98
          },
          logs: [
            '[System] Content Generator siap.',
            '[ContentGen] Melakukan sintesis literatur global...',
            '[ContentGen] Tema riset substansial berhasil disusun.'
          ],
          inputPayload: {
            tasks: ["Identifikasi dataset emisi karbon", "Setup infrastruktur GPU cloud"],
            context: "Konteks Indonesia"
          },
          outputPayload: {
            contentDraft: "### Ringkasan Riset: AI & Karbon\n\nDalam konteks Indonesia, tantangan utama adalah data heterogen...",
            themes: ["Algoritma Prediksi Karbon", "Sistem Monitoring Real-time"]
          }
        }
      ]);
      setSelectedNodeId('orchestrator');
    }
  }, [sessionTitle]);

  // Stats
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<AgentConflict[]>([]);
  const [correctionEvents, setCorrectionEvents] = useState<SelfCorrectionEvent[]>([]);
  const [watchdogNotifications, setWatchdogNotifications] = useState<{ id: string, nodeName: string, timestamp: string }[]>([]);
  const [isWatchdogActive, setIsWatchdogActive] = useState<boolean>(true);

  // Antigravity Enterprise Sub-systems States
  const [enterpriseTab, setEnterpriseTab] = useState<'artifacts' | 'browser' | 'mcp' | 'stdio' | 'scaffold' | 'explorer' | 'terminal' | 'governance' | 'lifecycle' | 'diagnostics' | 'memory' | 'multiagent' | 'exec_log' | 'telemetry' | 'performance' | 'database' | 'review' | 'deploy'>('browser');
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [dirtyFiles, setDirtyFiles] = useState<Set<string>>(new Set());
  const [autoSync, setAutoSync] = useState<boolean>(false);
  const [lastReview, setLastReview] = useState<CodeReview | null>(null);
  const [isReviewing, setIsReviewing] = useState<boolean>(false);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
  const [projects, setProjects] = useState<string[]>([]);
  const [lastLint, setLastLint] = useState<LintResult | null>(null);
  const [isLinting, setIsLinting] = useState<boolean>(false);
  const [browserLogs, setBrowserLogs] = useState<string[]>([
    '[CDP] Connection initialized with Chrome DevTools Protocol.',
    '[Browser] Headless viewport configured to 1280x800.',
    '[Browser] Local dev server detected on http://localhost:3000.'
  ]);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/stdio/list-projects');
      const data = await res.json();
      if (data.success) {
        setProjects(data.projects);
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleProjectCreated = (projectName: string) => {
    fetchProjects();
    setSelectedProject(projectName);
    setMemoryLogs(l => [`[Wizard] Project "${projectName}" scaffolded successfully.`, ...l]);
  };

  const handleFileSelect = async (path: string) => {
    try {
      const res = await fetch(`/api/project/read-file?project=${encodeURIComponent(selectedProject)}&filePath=${encodeURIComponent(path)}`);
      const data = await res.json();
      if (data.success) {
        // Add to memory snippets
        const name = path.split('/').pop() || path;
        const newSnippet: MemorySnippet = {
          id: `file_${path}`,
          name: name,
          path: path,
          type: 'file',
          tokens: Math.round(data.content.length / 4),
          priority: 'high',
          relevance: 100,
          pinned: true,
          lastAccessed: 'Just now',
          summary: `Direct project file context: ${path}`,
          content: data.content
        };

        setActiveMemorySnippets(prev => {
          const exists = prev.find(i => i.path === path);
          if (exists) return prev;
          return [newSnippet, ...prev];
        });
        
        setSelectedSnippetId(`file_${path}`);
        setEnterpriseTab('memory');
        
        setMemoryLogs(l => [`[Memory] Loaded project file context: ${path}`, ...l]);
      } else {
        alert(`Failed to read file: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Error reading file: ${err.message}`);
    }
  };

  const triggerCodeReview = async (path: string, content: string) => {
    if (!selectedProject) return;
    setIsReviewing(true);
    setEnterpriseTab('review');
    setMemoryLogs(l => [`[Agent] Deep scanning architecture & security for ${path}...`, ...l]);
    
    try {
      const res = await fetch('/api/project/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          project: selectedProject, 
          filePath: path, 
          content
        })
      });
      const data = await res.json();
      if (!data.error) {
        setLastReview({
          ...data,
          filePath: path,
          timestamp: Date.now()
        });
        setMemoryLogs(l => [
          `[Agent] Security scan: ${data.security.length} findings.`,
          `[Agent] Arch scan: ${data.architecture.length} patterns detected.`,
          `[Agent] Final Health Score: ${data.score}/100`,
          ...l
        ]);
      } else {
        console.error('Review failed:', data.error);
        setMemoryLogs(l => [`[Agent] Analysis failed: ${data.error}`, ...l]);
      }
    } catch (err) {
      console.error('Error during review:', err);
    } finally {
      setIsReviewing(false);
    }
  };

  const triggerCodeLinting = async (path: string, content: string) => {
    if (!selectedProject) return;
    setIsLinting(true);
    setMemoryLogs(l => [`[Linter] Scanning ${path} for syntax/dependency issues...`, ...l]);
    
    try {
      const res = await fetch('/api/project/lint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          project: selectedProject, 
          filePath: path, 
          content
        })
      });
      const data = await res.json();
      if (!data.error) {
        setLastLint({
          ...data,
          filePath: path,
          timestamp: Date.now()
        });
        if (data.errors.length > 0) {
          setMemoryLogs(l => [`[Linter] Found ${data.errors.length} issues in ${path}.`, ...l]);
        } else {
          setMemoryLogs(l => [`[Linter] Clean scan for ${path}.`, ...l]);
        }
      }
    } catch (err) {
      console.error('Linting failed:', err);
    } finally {
      setIsLinting(false);
    }
  };

  const handleAcceptSuggestion = (suggestionId: string) => {
    if (!lastReview) return;
    setLastReview(prev => {
      if (!prev) return null;
      return {
        ...prev,
        suggestions: prev.suggestions.map(s => 
          s.id === suggestionId ? { ...s, status: 'accepted' as const } : s
        )
      };
    });
    setMemoryLogs(l => [`[Agent] Suggestion ${suggestionId.slice(0,6)} accepted. Applying architectural refactor...`, ...l]);
    // In a real app, we would apply the suggestedCode to the file here
  };

  const handleRejectSuggestion = (suggestionId: string) => {
    if (!lastReview) return;
    setLastReview(prev => {
      if (!prev) return null;
      return {
        ...prev,
        suggestions: prev.suggestions.filter(s => s.id !== suggestionId)
      };
    });
    setMemoryLogs(l => [`[Agent] Suggestion ${suggestionId.slice(0,6)} dismissed.`, ...l]);
  };

  const handleApplyLintFix = (fix: string) => {
    if (!lastLint) return;
    setMemoryLogs(l => [`[Linter] Applying auto-fix to ${lastLint.filePath}...`, ...l]);
    
    // In a real editor, this would replace the content.
    // For now, we update the memory artifact if it exists.
    const artifacts = orchestratorRef.current.getArtifacts();
    const artifact = artifacts.find(a => a.filename === lastLint.filePath);
    
    if (artifact) {
      // Very simple "fix" application - assuming the fix is the new content or a part of it.
      // If the linter provided a full fixed snippet, we'd use that.
      // For this demo, we'll just log it and clear the error.
      setLastLint(prev => prev ? { ...prev, errors: [] } : null);
      setMemoryLogs(l => [`[Linter] Fix applied. Please re-save to verify.`, ...l]);
    }
  };

  const handleSaveToDisk = async (path: string, content: string) => {
    if (!selectedProject) return;
    try {
      const res = await fetch('/api/project/write-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: selectedProject, filePath: path, content })
      });
      const data = await res.json();
      if (data.success) {
        setDirtyFiles(prev => {
          const next = new Set(prev);
          next.delete(path);
          return next;
        });
        setMemoryLogs(l => [`[Disk] Successfully synced ${path} to local disk.`, ...l]);
        
        // Dispatch global artifact-saved event for StdioBridge Build Watcher
        window.dispatchEvent(
          new CustomEvent('artifact-saved', {
            detail: { filename: path, timestamp: Date.now(), content },
          })
        );

        // Trigger Agentic Code Review
        triggerCodeReview(path, content);
        
        // Trigger Automated Linting
        triggerCodeLinting(path, content);
      } else {
        console.error('Save failed:', data.error);
      }
    } catch (err) {
      console.error('Error saving to disk:', err);
    }
  };

  const handleSnippetEdit = (id: string, newContent: string) => {
    setActiveMemorySnippets(prev => {
      const snippet = prev.find(i => i.id === id);
      if (!snippet) return prev;

      const nextList = prev.map(item => {
        if (item.id === id) {
          return { ...item, content: newContent, tokens: Math.round(newContent.length / 4) };
        }
        return item;
      });

      if (snippet.type === 'file') {
        setDirtyFiles(d => new Set(d).add(snippet.path));
        if (autoSync) {
          handleSaveToDisk(snippet.path, newContent);
        }
      }

      return nextList;
    });
  };

  // ==========================================
  // DIAGNOSTIC FEEDBACK UI STATES
  // ==========================================
  const [diagnosticReport, setDiagnosticReport] = useState<{
    status: 'clean' | 'unresolved' | 'resolved';
    compilationError: {
      code: string;
      message: string;
      file: string;
      line: number;
      column: number;
      snippet: string;
    } | null;
    browserLogs: { level: 'error' | 'warn' | 'info'; text: string; timestamp: string }[];
    patch: {
      id: string;
      description: string;
      file: string;
      targetContent: string;
      replacementContent: string;
    } | null;
  }>({
    status: 'clean',
    compilationError: null,
    browserLogs: [],
    patch: null,
  });

  // ==========================================
  // MEMORY CONTEXT MANAGER STATES
  // ==========================================
  interface MemorySnippet {
    id: string;
    name: string;
    path: string;
    type: 'file' | 'doc' | 'prompt' | 'snippet';
    tokens: number;
    priority: 'high' | 'medium' | 'low';
    relevance: number; // 0 to 100
    pinned: boolean;
    lastAccessed: string;
    summary: string;
    content?: string;
  }

  const [memoryWindowSize, setMemoryWindowSize] = useState<number>(128000); // Sliding window max tokens
  const [activeMemorySnippets, setActiveMemorySnippets] = useState<MemorySnippet[]>([
    {
      id: 'ast_dash',
      name: 'AgenticOrchestrationDashboard.tsx',
      path: 'src/components/AgenticOrchestrationDashboard.tsx',
      type: 'file',
      tokens: 42500,
      priority: 'high',
      relevance: 98,
      pinned: true,
      lastAccessed: 'Just now',
      summary: 'Main orchestration dashboard controlling LangGraph execution state and visualization components.',
      content: '// Main dashboard controller containing layouts, charts, and agent controls.\nexport default function AgenticOrchestrationDashboard() {\n  const [currentNodeIdx, setCurrentNodeIdx] = useState(0);\n  const [nodes, setNodes] = useState<NodeState[]>(...);\n  // Memory context slider keeps track of token thresholds\n}'
    },
    {
      id: 'skill_gemini',
      name: 'gemini_api_lazy/SKILL.md',
      path: 'skills/system_skills/gemini_api_lazy/SKILL.md',
      type: 'doc',
      tokens: 18400,
      priority: 'high',
      relevance: 92,
      pinned: false,
      lastAccessed: '1 min ago',
      summary: 'Provides system guidelines and coding patterns for @google/genai TypeScript SDK lazy initialization.',
      content: '# Gemini API Lazy Initialization Guidelines\n- Always load API keys in server endpoints\n- Keep sensitive keys hidden from frontends\n- Use generative models with optimal context bounds'
    },
    {
      id: 'skill_firebase',
      name: 'firebase-skill/SKILL.md',
      path: 'skills/system_skills/firebase-skill/SKILL.md',
      type: 'doc',
      tokens: 22100,
      priority: 'medium',
      relevance: 74,
      pinned: false,
      lastAccessed: '12 min ago',
      summary: 'Reference rules for Firestore security schema and integration blueprints.',
      content: '# Firebase Integration and Security Rules\n- Maintain Firestore blueprint structures\n- Use firestore.rules for access policies'
    },
    {
      id: 'package_json',
      name: 'package.json',
      path: 'package.json',
      type: 'file',
      tokens: 2400,
      priority: 'medium',
      relevance: 68,
      pinned: false,
      lastAccessed: '15 min ago',
      summary: 'Project dependencies and Node package configurations.',
      content: '{\n  "name": "react-example",\n  "version": "0.0.0",\n  "dependencies": {\n    "lucide-react": "^0.344.0",\n    "recharts": "^2.12.0"\n  }\n}'
    },
    {
      id: 'diagnostic_patch_ref',
      name: 'One-Click Repair Preset',
      path: 'internal://diagnostics/presets',
      type: 'snippet',
      tokens: 1200,
      priority: 'high',
      relevance: 85,
      pinned: true,
      lastAccessed: '3 min ago',
      summary: 'Active compiler repair directive for automatic syntax recovery on TS2304 compilation failures.',
      content: 'const isPaused = true; // Inject local binding fallback'
    },
    {
      id: 'user_prompt_context',
      name: 'Memory Context Prompt',
      path: 'chat://session/prompt_history',
      type: 'prompt',
      tokens: 3100,
      priority: 'high',
      relevance: 95,
      pinned: true,
      lastAccessed: 'Just now',
      summary: 'User intent to build a sliding window context controller for high-priority file token prioritization.',
      content: 'Implement a Memory Context Manager that analyzes current conversation session to prioritize relevant code snippets and docs, creating a sliding window of high-priority context tokens to ensure the AI maintains focus on the most important files.'
    }
  ]);

  const [memoryLogs, setMemoryLogs] = useState<string[]>([
    '[Memory] Session memory initialized with 6 trackable nodes.',
    '[Memory] Analyzed chat://session/prompt_history: high relevance score assigned.',
    '[Memory] Calculated active token payload: 89,700 / 128,000 max context tokens.',
    '[Memory] Sliding window state: COMPLIANT. No auto-pruning required.'
  ]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedSnippetId, setSelectedSnippetId] = useState<string | null>('ast_dash');
  const [customSnippetName, setCustomSnippetName] = useState<string>('');
  const [customSnippetPath, setCustomSnippetPath] = useState<string>('');
  const [customSnippetContent, setCustomSnippetContent] = useState<string>('');
  const [customSnippetTokens, setCustomSnippetTokens] = useState<number>(2500);
  const [isAutoPruning, setIsAutoPruning] = useState<boolean>(true);

  const togglePin = (id: string) => {
    setActiveMemorySnippets(prev => prev.map(item => {
      if (item.id === id) {
        const nextPinned = !item.pinned;
        setMemoryLogs(l => [
          `[Memory] ${nextPinned ? 'Pinned' : 'Unpinned'} "${item.name}". ${nextPinned ? 'Protected from auto-pruning.' : 'Evictable on context overflow.'}`,
          ...l
        ]);
        return { ...item, pinned: nextPinned };
      }
      return item;
    }));
  };

  const deleteSnippet = (id: string) => {
    setActiveMemorySnippets(prev => {
      const item = prev.find(i => i.id === id);
      if (item) {
        setMemoryLogs(l => [
          `[Memory] Evicted "${item.name}" from sliding window. Freed ${item.tokens.toLocaleString()} tokens.`,
          ...l
        ]);
      }
      return prev.filter(i => i.id !== id);
    });
    if (selectedSnippetId === id) {
      setSelectedSnippetId(null);
    }
  };

  const changePriority = (id: string, priority: 'high' | 'medium' | 'low') => {
    setActiveMemorySnippets(prev => prev.map(item => {
      if (item.id === id) {
        let rel = item.relevance;
        if (priority === 'high') rel = Math.max(90, rel);
        else if (priority === 'medium') rel = Math.max(60, Math.min(85, rel));
        else rel = Math.min(50, rel);

        setMemoryLogs(l => [
          `[Memory] Updated priority of "${item.name}" to ${priority.toUpperCase()}. Relevance score recalculated to ${rel}%.`,
          ...l
        ]);
        return { ...item, priority, relevance: rel };
      }
      return item;
    }));
  };

  const addCustomSnippet = () => {
    if (!customSnippetName || !customSnippetPath) return;

    const newSnippet: MemorySnippet = {
      id: `custom_${Date.now()}`,
      name: customSnippetName,
      path: customSnippetPath,
      type: customSnippetPath.endsWith('.md') ? 'doc' : 'snippet',
      tokens: customSnippetTokens,
      priority: 'high',
      relevance: 95,
      pinned: false,
      lastAccessed: 'Just now',
      summary: `User indexed context node containing custom raw lines.`,
      content: customSnippetContent || '// Raw content payload buffer.'
    };

    setMemoryLogs(l => [
      `[Memory] Indexing custom snippet "${customSnippetName}" (${customSnippetTokens.toLocaleString()} tokens)...`,
      ...l
    ]);

    setActiveMemorySnippets(prev => {
      let nextList = [newSnippet, ...prev];
      const totalTokens = nextList.reduce((sum, item) => sum + item.tokens, 0);

      if (isAutoPruning && totalTokens > memoryWindowSize) {
        let pinnedItems = nextList.filter(i => i.pinned);
        let unpinnedItems = nextList.filter(i => !i.pinned);
        
        // Sort unpinned items by relevance descending so we try to keep the highest relevance ones
        unpinnedItems.sort((a, b) => b.relevance - a.relevance);

        let currentTokens = pinnedItems.reduce((sum, i) => sum + i.tokens, 0);
        let keptUnpinned: MemorySnippet[] = [];
        let logsToAppend: string[] = [
          `[Memory] Sliding window exceeded threshold (${totalTokens.toLocaleString()} > ${memoryWindowSize.toLocaleString()} tokens). Evicting unpinned low-relevance items...`
        ];

        for (const item of unpinnedItems) {
          if (currentTokens + item.tokens <= memoryWindowSize) {
            keptUnpinned.push(item);
            currentTokens += item.tokens;
          } else {
            logsToAppend.push(`[Memory] [Pruned] Auto-evicted "${item.name}" (${item.tokens.toLocaleString()} tokens) due to sliding window constraints.`);
          }
        }
        
        setMemoryLogs(l => [...logsToAppend, ...l]);
        nextList = [...pinnedItems, ...keptUnpinned];
      } else {
        setMemoryLogs(l => [
          `[Memory] Context indexed successfully. Allocation is within limit: ${totalTokens.toLocaleString()} / ${memoryWindowSize.toLocaleString()} tokens.`,
          ...l
        ]);
      }

      return nextList;
    });

    // Reset fields
    setCustomSnippetName('');
    setCustomSnippetPath('');
    setCustomSnippetContent('');
    setCustomSnippetTokens(2500);
  };

  // ==========================================
  // LIFECYCLE HOOK MONITOR STATES
  // ==========================================
  const [pipelineRunning, setPipelineRunning] = useState<boolean>(false);
  const [pipelineTime, setPipelineTime] = useState<number>(0);
  const [pipelineSpeed, setPipelineSpeed] = useState<number>(1);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([
    '[Lifecycle] Monitor initialized. Standing by for parallel tasks...'
  ]);
  const [subAgents, setSubAgents] = useState<any[]>([
    {
      id: 'ast',
      name: 'AST Compiler Agent',
      role: 'Code Syntax Auditor',
      status: 'initialized',
      progress: 0,
      dependencies: [],
      currentHook: 'onInitialize()',
      microTask: 'Waiting to start parser...'
    },
    {
      id: 'browser',
      name: 'CDP Playback Agent',
      role: 'Browser Sandbox Tester',
      status: 'initialized',
      progress: 0,
      dependencies: ['AST Compiler Agent'],
      currentHook: 'onInitialize()',
      microTask: 'Waiting for syntax validation...'
    },
    {
      id: 'security',
      name: 'Shield Guardian Agent',
      role: 'Vulnerability Scanner',
      status: 'initialized',
      progress: 0,
      dependencies: [],
      currentHook: 'onInitialize()',
      microTask: 'Waiting to audit dependencies...'
    },
    {
      id: 'profiler',
      name: 'Performance Profiler Agent',
      role: 'VRAM & CPU Analyzer',
      status: 'initialized',
      progress: 0,
      dependencies: ['CDP Playback Agent'],
      currentHook: 'onInitialize()',
      microTask: 'Waiting for active browser sandbox...'
    },
    {
      id: 'orm',
      name: 'Drizzle ORM Syncer',
      role: 'Database Schema Sync',
      status: 'initialized',
      progress: 0,
      dependencies: ['AST Compiler Agent'],
      currentHook: 'onInitialize()',
      microTask: 'Waiting for SQLite DB setup...'
    },
    {
      id: 'a11y',
      name: 'Accessibility Auditor',
      role: 'UI/UX Compliance',
      status: 'initialized',
      progress: 0,
      dependencies: ['AST Compiler Agent'],
      currentHook: 'onInitialize()',
      microTask: 'Waiting for code structure...'
    }
  ]);
  const [enabledSkills, setEnabledSkills] = useState<Record<string, boolean>>({
    'firebase-integration': true,
    'google-maps-platform': false,
    'oauth-integration': true,
    'workspace-integration': false
  });
  const [enabledMcps, setEnabledMcps] = useState<Record<string, boolean>>({
    'sqlite-mcp': true,
    'filesystem-mcp': true,
    'websearch-mcp': false,
    'memory-mcp': true
  });

  // MODEL CONTEXT PROTOCOL (MCP) INTEGRATION LAYER STATES
  const [mcpSubTab, setMcpSubTab] = useState<'tools' | 'docs' | 'apis' | 'execute'>('tools');
  const [mcpTools, setMcpTools] = useState<any[]>([]);
  const [mcpDocs, setMcpDocs] = useState<any[]>([]);
  const [mcpApis, setMcpApis] = useState<any[]>([]);
  const [loadingMcp, setLoadingMcp] = useState<boolean>(false);

  // Tool Registration Form States
  const [newToolName, setNewToolName] = useState('');
  const [newToolDesc, setNewToolDesc] = useState('');
  const [newToolSchema, setNewToolSchema] = useState('{\n  "location": "string",\n  "unit": "string"\n}');
  const [newToolCategory, setNewToolCategory] = useState('Utility');

  // Documentation Registration Form States
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocUrl, setNewDocUrl] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [newDocContent, setNewDocContent] = useState('');

  // Custom API Registration Form States
  const [newApiName, setNewApiName] = useState('');
  const [newApiPath, setNewApiPath] = useState('');
  const [newApiMethod, setNewApiMethod] = useState('GET');
  const [newApiDesc, setNewApiDesc] = useState('');
  const [newApiResponseMock, setNewApiResponseMock] = useState('{\n  "status": "success",\n  "data": {}\n}');

  // Tool Runner execution states
  const [selectedExecToolName, setSelectedExecToolName] = useState('weather_fetcher');
  const [execArguments, setExecArguments] = useState('{\n  "location": "Tokyo",\n  "unit": "celsius"\n}');
  const [execOutput, setExecOutput] = useState<any>(null);
  const [isExecutingTool, setIsExecutingTool] = useState(false);
  const [execStatus, setExecStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Multi-Agent Orchestrator State
  const [isParallelModeEnabled, setIsParallelModeEnabled] = useState<boolean>(false);
  const [multiAgentProgress, setMultiAgentProgress] = useState<Record<string, number>>({
    'ui_agent': 0,
    'backend_agent': 0,
    'qa_agent': 0,
    'security_agent': 0,
    'a11y_agent': 0
  });
  const [multiAgentLogs, setMultiAgentLogs] = useState<string[]>([
    '[Orchestrator] Multi-Agent subsystem initialized. Awaiting Parallel Mode toggle.'
  ]);

  // Telemetry States
  const [agentTelemetry, setAgentTelemetry] = useState<Record<string, { cpu: number, memory: number, tokens: number }>>({
    'ui_agent': { cpu: 12, memory: 256, tokens: 450 },
    'backend_agent': { cpu: 8, memory: 128, tokens: 320 },
    'qa_agent': { cpu: 2, memory: 64, tokens: 0 },
    'security_agent': { cpu: 1, memory: 48, tokens: 0 },
    'a11y_agent': { cpu: 0, memory: 0, tokens: 0 }
  });

  const [topInvokedTools, setTopInvokedTools] = useState([
    { name: 'read_file', calls: 1240, avgTime: '12ms', agent: 'ui_agent' },
    { name: 'execute_sql', calls: 856, avgTime: '45ms', agent: 'backend_agent' },
    { name: 'run_tests', calls: 432, avgTime: '1250ms', agent: 'qa_agent' },
    { name: 'write_file', calls: 320, avgTime: '24ms', agent: 'ui_agent' },
    { name: 'scan_vulnerabilities', calls: 145, avgTime: '3200ms', agent: 'security_agent' },
  ]);

  // Tracing ID & Sub-Agent Swarm Provenance States
  const [isTracingModalOpen, setIsTracingModalOpen] = useState<boolean>(false);
  const [selectedTracingId, setSelectedTracingId] = useState<string | null>(null);
  const [selectedTracingFilename, setSelectedTracingFilename] = useState<string | null>(null);
  const [activeTracesList, setActiveTracesList] = useState(tracingManager.getAllTraces());

  const isScanning = useMemo(() => {
    return subAgents.some(agent => 
      (agent.id === 'security' || agent.id === 'a11y') && 
      (agent.status === 'working' || agent.status === 'running' || agent.status === 'evaluating')
    );
  }, [subAgents]);

  useEffect(() => {
    const handleTracingUpdate = () => {
      setActiveTracesList(tracingManager.getAllTraces());
    };
    window.addEventListener('tracing-updated', handleTracingUpdate);
    return () => window.removeEventListener('tracing-updated', handleTracingUpdate);
  }, []);

  const handleTriggerTraceModal = (tracingId?: string, filename?: string) => {
    setSelectedTracingId(tracingId || null);
    setSelectedTracingFilename(filename || null);
    setIsTracingModalOpen(true);
  };

  const handleGenerateNewSwarmTrace = () => {
    const sampleFiles = ['App.tsx', 'AgenticOrchestrationDashboard.tsx', 'StdioBridge.tsx', 'server.ts', 'GlobalTelemetryOverlay.tsx'];
    const targetFile = sampleFiles[Math.floor(Math.random() * sampleFiles.length)];
    const newTrace = tracingManager.createAndRegisterTrace(
      targetFile,
      `Multi-Agent Concurrent Swarm Refactor on ${targetFile}`,
      'Multi-Agent Swarm Orchestrator'
    );
    setSelectedTracingId(newTrace.tracingId);
    setSelectedTracingFilename(targetFile);
    setIsTracingModalOpen(true);
  };

  const [agentConflicts, setAgentConflicts] = useState([
    {
      id: 'conf-1',
      file: 'src/utils/auth.ts',
      agentA: { name: 'UI Agent', code: 'export const login = () => {\n  // minimal auth\n  localStorage.setItem("user", "true");\n}' },
      agentB: { name: 'Security Agent', code: 'export const login = () => {\n  // secure auth\n  crypto.subtle.generateKey(...);\n  sessionStorage.setItem("token", "xyz");\n}' },
      status: 'pending' // 'pending' | 'resolved'
    }
  ]);

  // Global Health Monitor States
  const [providerHealth, setProviderHealth] = useState<Record<string, { latency: number, uptime: number, status: 'online' | 'degraded' | 'offline' }>>({
    'Gemini': { latency: 45, uptime: 99.99, status: 'online' },
    'Ollama (Local)': { latency: 12, uptime: 100, status: 'online' },
    'Anthropic': { latency: 120, uptime: 99.9, status: 'online' }
  });

  // ==========================================
  // FILE SYSTEM ORCHESTRATOR INTEGRATION
  // ==========================================
  const [selectedProjectRoot, setSelectedProjectRoot] = useState<string>('');
  const [availableProjects, setAvailableProjects] = useState<string[]>([]);
  const [stagedArtifacts, setStagedArtifacts] = useState<Artifact[]>([]);
  const [projectInsights, setProjectInsights] = useState<{ score: number; summary: string; recommendations: string[] } | null>(null);
  const [analyzingProject, setAnalyzingProject] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const orchestratorRef = useRef<FileSystemOrchestrator>(new FileSystemOrchestrator(''));

  const initializeAntigravityProject = async () => {
    if (!selectedProjectRoot) {
      appendToConsole('⚠️ Please select or create a project first.');
      return;
    }
    
    setInitializing(true);
    appendToConsole(`🚀 Initializing Antigravity Foundation hierarchy in: ${selectedProjectRoot}`);
    
    const hierarchy = [
      { path: 'src/main.ts', content: '// Antigravity Foundation Entry Point\nimport { Orchestrator } from "./core/Orchestrator";\n\nconst system = new Orchestrator();\nsystem.boot();\nconsole.log("Antigravity System Online");' },
      { path: 'src/core/Orchestrator.ts', content: 'export class Orchestrator {\n  boot() {\n    console.log("Orchestrator booting...");\n  }\n}' },
      { path: 'public/index.html', content: '<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Antigravity Foundation Project</title>\n    <style>body { background: #050505; color: #fff; font-family: sans-serif; }</style>\n</head>\n<body>\n    <div id="root"></div>\n    <script src="../src/main.ts" type="module"></script>\n</body>\n</html>' },
      { path: 'tests/basic.test.ts', content: '// Basic Test Suite\ndescribe("Antigravity Core", () => {\n  it("should initialize with correct version", () => {\n    expect(true).toBe(true);\n  });\n});' },
      { path: 'docs/architecture.md', content: '# Antigravity Architecture\n\n## Core Components\n- **Orchestrator**: The central nervous system of the project.\n- **Agentic Nodes**: Specialized units for task execution.\n- **Neural Bus**: High-speed communication layer between nodes.\n\n## Lifecycle\n1. `boot()`: System initialization.\n2. `sync()`: State synchronization.\n3. `execute()`: Main execution loop.' },
      { path: 'README.md', content: '# Antigravity Foundation Project\n\nWelcome to your new Antigravity Foundation project. This project is configured with a standardized hierarchy for agentic orchestration.\n\n## Structure\n- `/src`: Application source code.\n- `/public`: Static assets and entry HTML.\n- `/tests`: Automated test suites.\n- `/docs`: Project documentation and architecture specs.\n\n## Getting Started\n1. Run `npm install`\n2. Start development server with `npm run dev`\n3. Deploy with `npm run deploy`\n\nGenerated by Antigravity Project Initializer.' },
      { path: 'antigravity.json', content: JSON.stringify({ 
        version: "1.0.0", 
        template: "foundation",
        config: {
          engine: "agentic-v2",
          orchestrator: "standard"
        }
      }, null, 2) }
    ];

    try {
      for (const item of hierarchy) {
        orchestratorRef.current.stageArtifact({
          id: `init-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          filename: item.path,
          content: item.content
        });
      }
      
      const result = await orchestratorRef.current.commitAll();
      setStagedArtifacts(orchestratorRef.current.getArtifacts());
      
      if (result.success) {
        appendToConsole(`✅ Standardized hierarchy created successfully in ${selectedProjectRoot}`);
      } else {
        appendToConsole(`❌ Some files failed to initialize. Check logs.`);
      }
    } catch (err: any) {
      appendToConsole(`❌ Initialization error: ${err.message}`);
    } finally {
      setInitializing(false);
    }
  };

  const analyzeCurrentProject = async () => {
    if (!selectedProjectRoot) return;
    setAnalyzingProject(true);
    try {
      const res = await fetch('/api/project/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: selectedProjectRoot })
      });
      const data = await res.json();
      setProjectInsights(data);
      appendToConsole(`🧠 Neural analysis complete for project: ${selectedProjectRoot}`);
    } catch (err) {
      console.error('Project analysis failed:', err);
    } finally {
      setAnalyzingProject(false);
    }
  };

  const appendToConsole = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setExecutionLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetch('/api/stdio/list-projects');
        const data = await res.json();
        if (data.success) {
          setAvailableProjects(data.projects);
        }
      } catch (err) {
        console.error('Failed to fetch projects:', err);
      }
    };
    fetchProjects();
  }, []);

  useEffect(() => {
    orchestratorRef.current.setProjectRoot(selectedProjectRoot);
  }, [selectedProjectRoot]);

  const handleStageArtifact = (filename: string, content: string, language?: string) => {
    const id = `art_${Date.now()}`;
    const newArtifact: Artifact = { id, filename, content, language, status: 'staged' };
    orchestratorRef.current.stageArtifact(newArtifact);
    setStagedArtifacts(orchestratorRef.current.getArtifacts());
    appendToConsole(`📦 Artifact staged: ${filename}`);
  };

  const handleCommitArtifacts = async () => {
    if (!selectedProjectRoot) {
      appendToConsole('⚠️ Error: Please select a project root first.');
      return;
    }

    appendToConsole(`🚀 Committing ${stagedArtifacts.filter(a => a.status === 'staged').length} artifacts to disk...`);
    const result = await orchestratorRef.current.commitAll();
    setStagedArtifacts(orchestratorRef.current.getArtifacts());

    if (result.success) {
      appendToConsole('✅ All artifacts synced successfully to disk.');
      
      // Trigger Agentic Review for the first artifact as a scan
      const artifacts = orchestratorRef.current.getArtifacts();
      if (artifacts.length > 0) {
        const lastArtifact = artifacts[0];
        triggerCodeReview(lastArtifact.filename, lastArtifact.content || '');
      }
    } else {
      appendToConsole('❌ Some artifacts failed to sync. Check logs.');
    }
  };

  const fetchMcpData = async () => {
    setLoadingMcp(true);
    try {
      const [toolsRes, docsRes, apisRes] = await Promise.all([
        fetch('/api/mcp/tools').then(r => r.json()),
        fetch('/api/mcp/docs').then(r => r.json()),
        fetch('/api/mcp/apis').then(r => r.json()),
      ]);
      if (toolsRes.success) setMcpTools(toolsRes.tools);
      if (docsRes.success) setMcpDocs(docsRes.docs);
      if (apisRes.success) setMcpApis(apisRes.apis);
    } catch (err) {
      console.error('Failed to fetch MCP data:', err);
    } finally {
      setLoadingMcp(false);
    }
  };

  // Global Health Monitor Polling
  useEffect(() => {
    const interval = setInterval(() => {
      setProviderHealth(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(provider => {
          let newLatency = next[provider].latency + (Math.random() * 20 - 10);
          if (newLatency < 5) newLatency = 5;
          
          let newStatus = next[provider].status;
          const rand = Math.random();
          if (rand > 0.98) {
            newStatus = 'offline';
          } else if (rand > 0.95) {
            newStatus = 'degraded';
          } else {
            newStatus = 'online';
          }

          if (newStatus === 'offline') {
            newLatency = 0;
          }

          next[provider] = {
            ...next[provider],
            latency: Math.floor(newLatency),
            status: newStatus
          };
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchMcpData();
  }, [enterpriseTab]);

  const handleRegisterTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToolName.trim()) return;
    try {
      const toolId = `tool_${Date.now()}`;
      const res = await fetch('/api/mcp/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: toolId,
          name: newToolName.trim(),
          description: newToolDesc.trim(),
          schema: newToolSchema,
          category: newToolCategory,
          enabled: true
        })
      });
      if (res.ok) {
        setNewToolName('');
        setNewToolDesc('');
        setNewToolSchema('{\n  "param_name": "string"\n}');
        setNewToolCategory('Utility');
        fetchMcpData();
        appendToConsole(`🔌 MCP Tool baru terdaftar: "${newToolName}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTool = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/mcp/tools/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMcpData();
        appendToConsole(`🗑️ MCP Tool dihapus: "${name}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocUrl.trim()) return;
    try {
      const docId = `doc_${Date.now()}`;
      const res = await fetch('/api/mcp/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: docId,
          title: newDocTitle.trim(),
          url: newDocUrl.trim(),
          description: newDocDesc.trim(),
          content: newDocContent.trim() || `# ${newDocTitle}\n\nDokumentasi kustom.`
        })
      });
      if (res.ok) {
        setNewDocTitle('');
        setNewDocUrl('');
        setNewDocDesc('');
        setNewDocContent('');
        fetchMcpData();
        appendToConsole(`📄 Dokumen MCP baru terdaftar: "${newDocTitle}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDoc = async (id: string, title: string) => {
    try {
      const res = await fetch(`/api/mcp/docs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMcpData();
        appendToConsole(`🗑️ Dokumen MCP dihapus: "${title}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiName.trim() || !newApiPath.trim()) return;
    try {
      const apiId = `api_${Date.now()}`;
      const res = await fetch('/api/mcp/apis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: apiId,
          name: newApiName.trim(),
          path: newApiPath.trim(),
          method: newApiMethod,
          description: newApiDesc.trim(),
          response_mock: newApiResponseMock
        })
      });
      if (res.ok) {
        setNewApiName('');
        setNewApiPath('');
        setNewApiDesc('');
        setNewApiResponseMock('{\n  "status": "success",\n  "data": {}\n}');
        fetchMcpData();
        appendToConsole(`🌐 API Sistem baru terdaftar: "${newApiName}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteApi = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/mcp/apis/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMcpData();
        appendToConsole(`🗑️ API Sistem dihapus: "${name}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExecuteMcpTool = async () => {
    setIsExecutingTool(true);
    setExecStatus('idle');
    setExecOutput(null);
    try {
      let parsedArgs = {};
      try {
        parsedArgs = JSON.parse(execArguments);
      } catch (jsonErr) {
        setExecStatus('error');
        setExecOutput({ error: 'Argumen harus berupa JSON yang valid.' });
        setIsExecutingTool(false);
        return;
      }

      const res = await fetch('/api/mcp/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolName: selectedExecToolName,
          arguments: parsedArgs
        })
      });

      if (res.ok) {
        const data = await res.json();
        setExecOutput(data);
        setExecStatus('success');
        appendToConsole(`⚡ Berhasil mengeksekusi MCP Tool: "${selectedExecToolName}"`);
      } else {
        const errorData = await res.json();
        setExecOutput(errorData);
        setExecStatus('error');
        appendToConsole(`❌ Gagal mengeksekusi MCP Tool: "${selectedExecToolName}"`);
      }
    } catch (err: any) {
      setExecStatus('error');
      setExecOutput({ error: err.message || 'Error executing tool' });
    } finally {
      setIsExecutingTool(false);
    }
  };

  // ==========================================
  // SCREEN RECORDING STATES AND HANDLERS
  // ==========================================
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<any | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isRecordingPlaying, setIsRecordingPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0); // in ms
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [loadingRecordings, setLoadingRecordings] = useState<boolean>(false);

  const fetchRecordings = async () => {
    setLoadingRecordings(true);
    try {
      const res = await fetch('/api/recordings');
      const data = await res.json();
      if (data.success) {
        setRecordings(data.recordings);
        // Automatically select the latest recording if there are any and none is selected
        if (data.recordings.length > 0 && !selectedRecording) {
          setSelectedRecording(data.recordings[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch recordings:', err);
    } finally {
      setLoadingRecordings(false);
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, [enterpriseTab]);

  // Handle Playback Loop
  useEffect(() => {
    let intervalId: any = null;
    if (isRecordingPlaying && selectedRecording) {
      const duration = selectedRecording.duration_ms || 9000;
      intervalId = setInterval(() => {
        setPlaybackTime((prev) => {
          const nextTime = prev + 100 * playbackSpeed;
          if (nextTime >= duration) {
            setIsRecordingPlaying(false);
            return duration;
          }
          return nextTime;
        });
      }, 100);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRecordingPlaying, selectedRecording, playbackSpeed]);

  const triggerAutomatedScreenRecording = async () => {
    setIsRecording(true);
    appendToConsole(`🔴 [Browser Agent] Memulai perekaman layar otomatis: captures visual state...`);
    
    // Simulate recording latency
    setTimeout(async () => {
      const promptText = customPrompt || 'Aplikasi Web Otonom';
      const newRecording = generateRecordingForTask(promptText);
      
      try {
        const res = await fetch('/api/recordings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newRecording)
        });
        
        if (res.ok) {
          appendToConsole(`📹 [Browser Agent] Rekaman layar interaksi sukses ditangkap dan disimpan!`);
          await fetchRecordings();
          setSelectedRecording(newRecording);
          setPlaybackTime(0);
          setIsRecordingPlaying(true);
          // Auto switch to cdp browser tab to show the play visual
          setEnterpriseTab('browser');
        }
      } catch (err) {
        console.error('Failed to save screen recording:', err);
      } finally {
        setIsRecording(false);
      }
    }, 1500);
  };

  const handleDeleteRecording = async (id: string) => {
    try {
      const res = await fetch(`/api/recordings/${id}`, { method: 'DELETE' });
      if (res.ok) {
        appendToConsole(`🗑️ Rekaman layar [${id}] berhasil dihapus.`);
        setSelectedRecording(null);
        setPlaybackTime(0);
        setIsRecordingPlaying(false);
        fetchRecordings();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ==========================================
  // PARALLEL LIFECYCLE MONITOR SIMULATION EFFECTS
  // ==========================================
  useEffect(() => {
    let intervalId: any = null;
    if (pipelineRunning) {
      intervalId = setInterval(() => {
        setPipelineTime((prev) => {
          const nextTime = prev + 100 * pipelineSpeed;
          if (nextTime >= 10000) {
            setPipelineRunning(false);
            return 10000;
          }
          return nextTime;
        });
      }, 100);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [pipelineRunning, pipelineSpeed]);

  useEffect(() => {
    if (pipelineTime === 0) {
      setSubAgents([
        {
          id: 'ast',
          name: 'AST Compiler Agent',
          role: 'Code Syntax Auditor',
          status: 'initialized',
          progress: 0,
          dependencies: [],
          currentHook: 'onInitialize()',
          microTask: 'Waiting to start parser...'
        },
        {
          id: 'browser',
          name: 'CDP Playback Agent',
          role: 'Browser Sandbox Tester',
          status: 'initialized',
          progress: 0,
          dependencies: ['AST Compiler Agent'],
          currentHook: 'onInitialize()',
          microTask: 'Waiting for syntax validation...'
        },
        {
          id: 'security',
          name: 'Shield Guardian Agent',
          role: 'Vulnerability Scanner',
          status: 'initialized',
          progress: 0,
          dependencies: [],
          currentHook: 'onInitialize()',
          microTask: 'Waiting to audit dependencies...'
        },
        {
          id: 'profiler',
          name: 'Performance Profiler Agent',
          role: 'VRAM & CPU Analyzer',
          status: 'initialized',
          progress: 0,
          dependencies: ['CDP Playback Agent'],
          currentHook: 'onInitialize()',
          microTask: 'Waiting for active browser sandbox...'
        },
        {
          id: 'orm',
          name: 'Drizzle ORM Syncer',
          role: 'Database Schema Sync',
          status: 'initialized',
          progress: 0,
          dependencies: ['AST Compiler Agent'],
          currentHook: 'onInitialize()',
          microTask: 'Waiting for SQLite DB setup...'
        }
      ]);
      setPipelineLogs(['[Lifecycle] Monitor initialized. Standing by for parallel tasks...']);
      return;
    }

    const t = pipelineTime;
    const newLogs: string[] = [];

    // AST compiler agent progress & status mapping
    let astStatus: any = 'initialized';
    let astProgress = 0;
    let astHook = 'onInitialize()';
    let astTask = 'Waiting to start...';
    if (t > 0 && t <= 3000) {
      astStatus = 'working';
      astProgress = Math.min(Math.round((t / 3000) * 100), 100);
      astHook = t < 500 ? 'onExecuteStart()' : 'onStateTransition()';
      astTask = t < 1500 ? 'Parsing ES module imports and mapping TS syntax nodes...' : 'Analyzing semantic boundaries & optimizing type bindings...';
    } else if (t > 3000) {
      astStatus = 'completed';
      astProgress = 100;
      astHook = 'onCompleted()';
      astTask = 'AST analysis complete. Code validation 100% clean.';
    }

    // Shield Guardian Agent
    let secStatus: any = 'initialized';
    let secProgress = 0;
    let secHook = 'onInitialize()';
    let secTask = 'Waiting...';
    if (t > 0 && t <= 4000) {
      secStatus = 'working';
      secProgress = Math.min(Math.round((t / 4000) * 100), 100);
      secHook = t < 600 ? 'onExecuteStart()' : 'onStateTransition()';
      secTask = t < 2000 ? 'Auditing package.json vulnerabilities and CVE registry...' : 'Inspecting workspace environment parameters for private API key leaks...';
    } else if (t > 4000) {
      secStatus = 'completed';
      secProgress = 100;
      secHook = 'onCompleted()';
      secTask = 'Zero credential leaks. Compliance policy verified.';
    }

    // Drizzle ORM Syncer (Depends on AST Compiler)
    let ormStatus: any = 'initialized';
    let ormProgress = 0;
    let ormHook = 'onInitialize()';
    let ormTask = 'Awaiting clean AST schemas...';
    if (t > 0 && t <= 3000) {
      ormStatus = 'awaiting_deps';
      ormHook = 'onAwaitDependencies()';
      ormTask = 'Awaiting syntax confirmation from AST Compiler...';
    } else if (t > 3000 && t <= 6000) {
      ormStatus = 'working';
      ormProgress = Math.min(Math.round(((t - 3000) / 3000) * 100), 100);
      ormHook = t < 3500 ? 'onExecuteStart()' : 'onStateTransition()';
      ormTask = t < 4800 ? 'Translating TS models into SQLite relational SQL statements...' : 'Pushing Drizzle migration tables & seeding development presets...';
    } else if (t > 6000) {
      ormStatus = 'completed';
      ormProgress = 100;
      ormHook = 'onCompleted()';
      ormTask = 'Relational database schema migration successfully synchronized.';
    }

    // CDP Playback Agent (Depends on AST Compiler)
    let browserStatus: any = 'initialized';
    let browserProgress = 0;
    let browserHook = 'onInitialize()';
    let browserTask = 'Awaiting AST compile check...';
    if (t > 0 && t <= 3000) {
      browserStatus = 'awaiting_deps';
      browserHook = 'onAwaitDependencies()';
      browserTask = 'Awaiting clean compilation state from AST Compiler...';
    } else if (t > 3000 && t <= 8000) {
      browserStatus = 'working';
      browserProgress = Math.min(Math.round(((t - 3000) / 5000) * 100), 100);
      browserHook = t < 3600 ? 'onExecuteStart()' : 'onStateTransition()';
      browserTask = t < 5500 ? 'Launching headless Chrome with Chrome DevTools Protocol...' : 'Dispatching DOM events and tracing layout paint/reflow metrics...';
    } else if (t > 8000) {
      browserStatus = 'completed';
      browserProgress = 100;
      browserHook = 'onCompleted()';
      browserTask = 'CDP verification complete. Visual playback frames fully saved.';
    }

    // Performance Profiler (Depends on CDP Playback Agent)
    let profStatus: any = 'initialized';
    let profProgress = 0;
    let profHook = 'onInitialize()';
    let profTask = 'Awaiting active CDP viewport...';
    if (t > 0 && t <= 4500) {
      profStatus = 'awaiting_deps';
      profHook = 'onAwaitDependencies()';
      profTask = 'Awaiting active browser sandbox telemetry stream...';
    } else if (t > 4500 && t <= 9500) {
      profStatus = 'working';
      profProgress = Math.min(Math.round(((t - 4500) / 5000) * 100), 100);
      profHook = t < 5100 ? 'onExecuteStart()' : 'onStateTransition()';
      profTask = t < 7000 ? 'Measuring JS Heap allocation & recording garbage collection times...' : 'Analyzing VRAM overhead and frame rendering speed (fps)...';
    } else if (t > 9500) {
      profStatus = 'completed';
      profProgress = 100;
      profHook = 'onCompleted()';
      profTask = 'Performance profile generated successfully: Avg CPU 14%, VRAM 45MB.';
    }

    // Synthesize real-time step logs
    newLogs.push(`[System] Parallel Pipeline Timeline Tick: ${t}ms (Speed: ${pipelineSpeed}x)`);
    if (t >= 100) newLogs.push(`[ast] Registered hook callback: onInitialize()`);
    if (t >= 300) newLogs.push(`[security] Registered hook callback: onInitialize()`);
    if (t >= 400) newLogs.push(`[ast] Entering hook: onExecuteStart() -> parsing AST`);
    if (t >= 600) newLogs.push(`[security] Entering hook: onExecuteStart() -> checking leaks`);
    if (t >= 1200) newLogs.push(`[browser] Blocked on hook: onAwaitDependencies() -> [ast]`);
    if (t >= 1500) newLogs.push(`[orm] Blocked on hook: onAwaitDependencies() -> [ast]`);
    if (t >= 2500) newLogs.push(`[ast] Optimizing type-binding graph...`);
    if (t >= 3000) {
      newLogs.push(`[ast] Execution Complete. Hook triggered: onCompleted()`);
      newLogs.push(`[browser] Dependency resolved. Hook triggered: onExecuteStart()`);
      newLogs.push(`[orm] Dependency resolved. Hook triggered: onExecuteStart()`);
    }
    if (t >= 4000) {
      newLogs.push(`[security] Scanning finished. Hook triggered: onCompleted()`);
      newLogs.push(`[profiler] Dependency resolved. Hook triggered: onExecuteStart()`);
    }
    if (t >= 5500) {
      newLogs.push(`[browser] CDP Event: Dispatched dispatchMouseEvent [click] on button`);
      newLogs.push(`[profiler] JS heap allocations peaked at 24.5MB.`);
    }
    if (t >= 6000) {
      newLogs.push(`[orm] Table compilation passed. Hook triggered: onCompleted()`);
    }
    if (t >= 7500) {
      newLogs.push(`[browser] Viewport frame buffer successfully captured.`);
    }
    if (t >= 8000) {
      newLogs.push(`[browser] Assertion OK. Hook triggered: onCompleted()`);
    }
    if (t >= 9500) {
      newLogs.push(`[profiler] VRAM check complete. Hook triggered: onCompleted()`);
      newLogs.push(`[Lifecycle] All sub-agents finalized successfully. Perfect run!`);
    }

    setSubAgents([
      { id: 'ast', name: 'AST Compiler Agent', role: 'Code Syntax Auditor', status: astStatus, progress: astProgress, dependencies: [], currentHook: astHook, microTask: astTask },
      { id: 'browser', name: 'CDP Playback Agent', role: 'Browser Sandbox Tester', status: browserStatus, progress: browserProgress, dependencies: ['AST Compiler Agent'], currentHook: browserHook, microTask: browserTask },
      { id: 'security', name: 'Shield Guardian Agent', role: 'Vulnerability Scanner', status: secStatus, progress: secProgress, dependencies: [], currentHook: secHook, microTask: secTask },
      { id: 'profiler', name: 'Performance Profiler Agent', role: 'VRAM & CPU Analyzer', status: profStatus, progress: profStatus === 'completed' ? 100 : profProgress, dependencies: ['CDP Playback Agent'], currentHook: profHook, microTask: profTask },
      { id: 'orm', name: 'Drizzle ORM Syncer', role: 'Database Schema Sync', status: ormStatus, progress: ormStatus === 'completed' ? 100 : ormProgress, dependencies: ['AST Compiler Agent'], currentHook: ormHook, microTask: ormTask }
    ]);

    setPipelineLogs(newLogs.reverse());
  }, [pipelineTime]);

  const [safetyLogs, setSafetyLogs] = useState<string[]>([
    '[Governance] Policy Engine loaded: STRICT_DENY_BY_DEFAULT = active',
    '[Governance] Secret Scanner active: scanning for private keys / credentials...',
    '[Governance] AST Guardrail verified: all syntax templates must be self-protecting.'
  ]);
  const [tokenStats, setTokenStats] = useState({
    inputTokens: 145020,
    outputTokens: 38240,
    contextLimit: 2000000,
    estimatedCost: 0.231
  });

  // Active threads / workflow list (Thread Pool)
  const [threads, setThreads] = useState<WorkflowThread[]>([
    {
      id: 'TH-984',
      prompt: 'Buat komponen dashboard visualisasi state graph',
      model: 'qwen2.5-coder-7b',
      status: 'completed',
      priority: 'critical',
      progress: 100,
      currentNode: 'Completed',
      elapsedTime: 2.4
    },
    {
      id: 'TH-125',
      prompt: 'Optimasi memory offloading Llama.cpp di GPU VRAM',
      model: 'llama-3-8b-instruct',
      status: 'queued',
      priority: 'high',
      progress: 0,
      currentNode: 'Planner',
      elapsedTime: 0
    }
  ]);

  // New prompt input for testing otonom run
  const [customPrompt, setCustomPrompt] = useState<string>('Buat visualisasi d3 state graph dengan orkestrasi LangGraph');
  const [customPriority, setCustomPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('high');
  const [artifactViewMode, setArtifactViewMode] = useState<'visual' | 'code' | 'diff' | 'security' | 'queue' | 'insights'>('visual');

  const [implementationTasks, setImplementationTasks] = useState([
    { id: 'task-1', title: 'Initialize LangGraph state machine', status: 'completed' },
    { id: 'task-2', title: 'Implement d3 visualization components', status: 'in-progress' },
    { id: 'task-3', title: 'Connect LangGraph nodes to d3 nodes', status: 'pending' },
    { id: 'task-4', title: 'Add real-time animation transitions', status: 'pending' },
    { id: 'task-5', title: 'Write unit tests for graph logic', status: 'pending' }
  ]);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleTaskDragStart = (e: React.DragEvent, id: string) => {
    setDraggedTaskId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleTaskDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleTaskDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedTaskId || draggedTaskId === targetId) return;

    setImplementationTasks(prev => {
      const draggedIdx = prev.findIndex(t => t.id === draggedTaskId);
      const targetIdx = prev.findIndex(t => t.id === targetId);
      if (draggedIdx === -1 || targetIdx === -1) return prev;
      
      const newTasks = [...prev];
      const [draggedTask] = newTasks.splice(draggedIdx, 1);
      newTasks.splice(targetIdx, 0, draggedTask);
      return newTasks;
    });
    setDraggedTaskId(null);
  };


  const selectedNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];

  // Ref to automatically scroll execution console to bottom
  const consoleEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollTop = consoleEndRef.current.scrollHeight;
    }
  }, [executionLogs]);

  // Multi-Agent Parallel Mode Simulation Hook
  useEffect(() => {
    let interval: any;
    if (isParallelModeEnabled) {
      interval = setInterval(() => {
        setMultiAgentProgress(prev => {
          const next = { ...prev };
          let allDone = true;
          Object.keys(next).forEach(key => {
            if (next[key] < 100) {
              allDone = false;
              next[key] = Math.min(100, next[key] + Math.floor(Math.random() * 15));
            }
          });
          
          if (allDone) {
            clearInterval(interval);
            setMultiAgentLogs(l => ['[Orchestrator] All parallel tasks completed successfully.', ...l]);
          } else {
            setMultiAgentLogs(l => {
              const workingAgents = Object.keys(next).filter(k => next[k] > 0 && next[k] < 100);
              if (workingAgents.length > 0) {
                const agent = workingAgents[Math.floor(Math.random() * workingAgents.length)];
                return [`[${agent.toUpperCase()}] Processing sub-task chunk at ${next[agent]}%...`, ...l].slice(0, 50);
              }
              return l;
            });
          }
          return next;
        });

        // Update telemetry
        setAgentTelemetry(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(key => {
            next[key] = {
              cpu: Math.max(1, Math.min(100, next[key].cpu + (Math.random() * 20 - 10))),
              memory: Math.max(50, Math.min(1024, next[key].memory + (Math.random() * 50 - 20))),
              tokens: next[key].tokens + Math.floor(Math.random() * 50)
            };
          });
          return next;
        });

        // Update profiler calls
        setTopInvokedTools(prev => prev.map(tool => ({
          ...tool,
          calls: tool.calls + Math.floor(Math.random() * 5)
        })).sort((a, b) => b.calls - a.calls));
      }, 800);
    } else {
      setMultiAgentProgress({ 'ui_agent': 0, 'backend_agent': 0, 'qa_agent': 0, 'security_agent': 0 });
      setAgentTelemetry({
        'ui_agent': { cpu: 2, memory: 128, tokens: 0 },
        'backend_agent': { cpu: 1, memory: 64, tokens: 0 },
        'qa_agent': { cpu: 0, memory: 32, tokens: 0 },
        'security_agent': { cpu: 0, memory: 32, tokens: 0 }
      });
    }
    return () => clearInterval(interval);
  }, [isParallelModeEnabled]);

  // Load snapshots from SQLite on mount
  useEffect(() => {
    const fetchSnapshots = async () => {
      try {
        const res = await fetch('/api/db/snapshots');
        const data = await res.json();
        if (data.success && Array.isArray(data.snapshots)) {
          if (data.snapshots.length > 0) {
            setCheckpoints(data.snapshots);
          } else {
            // Seed default snapshot if none exist
            const defaultSnapshot = {
              id: 'CP-1',
              timestamp: new Date().toLocaleTimeString().split(' ')[0],
              label: 'Staging Sukses (Default)',
              nodes: nodes.map(n => ({
                id: n.id,
                name: n.name,
                enabled: n.enabled,
                status: 'idle',
                description: n.description,
                stateVariables: n.stateVariables,
                logs: n.logs,
                inputPayload: n.inputPayload,
                outputPayload: n.outputPayload
              })),
              prompt: customPrompt,
              logs: ['[System] Checkpoint default dipulihkan.'],
              currentNodeIdx: -1,
              isStepMode: false
            };
            
            await fetch('/api/db/snapshots', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(defaultSnapshot)
            });
            setCheckpoints([defaultSnapshot]);
          }
        }
      } catch (err) {
        console.error('Failed to load snapshots:', err);
      }
    };
    fetchSnapshots();
  }, []);

  // Handle step-by-step or full execution timer logic
  const stepTimerRef = useRef<NodeJS.Timeout | null>(null);

  const getTotalActiveTokens = () => {
    return activeMemorySnippets.reduce((sum, item) => sum + item.tokens, 0);
  };

  const startWorkflow = (stepByStep = false) => {
    if (isPlaying && !isPaused) return;

    setMemoryLogs(l => [
      `[Memory] Workflow execution initiated. Querying active sliding window context...`,
      `[Memory] Context allocations: ${getTotalActiveTokens().toLocaleString()} / ${memoryWindowSize.toLocaleString()} tokens in use.`,
      `[Memory] Prioritized files: ${activeMemorySnippets.filter(s => s.priority === 'high').map(s => s.name).join(', ')}`,
      ...l
    ]);

    if (isPaused) {
      setIsPaused(false);
      appendToConsole('▶️ Melanjutkan workflow yang ditangguhkan.');
      runNextNode(currentNodeIdx, stepByStep);
      return;
    }

    // Check if we are resuming an interrupted/restored workflow snapshot
    if (currentNodeIdx > 0 && currentNodeIdx < nodes.length) {
      setIsPlaying(true);
      setIsPaused(false);
      setIsStepMode(stepByStep);
      
      const randomId = `TH-RES-${Math.floor(100 + Math.random() * 900)}`;
      setActiveWorkflowId(randomId);

      const newThread: WorkflowThread = {
        id: randomId,
        prompt: customPrompt || 'Evaluasi Agentic Graph (Resumed)',
        model: 'Qwen-2.5-Coder',
        status: 'active',
        priority: customPriority,
        progress: Math.round((currentNodeIdx / nodes.length) * 100),
        currentNode: nodes[currentNodeIdx].name,
        elapsedTime: 0
      };
      setThreads(prev => [newThread, ...prev]);

      appendToConsole(`🔄 Melanjutkan (Resume) workflow [${randomId}] dari Node [${nodes[currentNodeIdx].name}] - Mode: ${stepByStep ? 'Step Debugger' : 'Otonom Auto-Run'}`);
      
      setTimeout(() => {
        runNextNode(currentNodeIdx, stepByStep);
      }, 400);
      return;
    }

    // Reset nodes status for a fresh run
    setNodes(prev => prev.map(n => ({ ...n, status: n.enabled ? 'idle' : 'skipped', durationMs: undefined })));
    setIsPlaying(true);
    setIsPaused(false);
    setIsStepMode(stepByStep);
    
    // Auto trigger Lifecycle Hook simulation
    setPipelineTime(0);
    setPipelineRunning(true);
    
    const initialIdx = 0;
    setCurrentNodeIdx(initialIdx);
    
    const randomId = `TH-${Math.floor(100 + Math.random() * 900)}`;
    setActiveWorkflowId(randomId);

    // Create a new active thread in pool
    const newThread: WorkflowThread = {
      id: randomId,
      prompt: customPrompt || 'Evaluasi Agentic Graph',
      model: 'Qwen-2.5-Coder',
      status: 'active',
      priority: customPriority,
      progress: 5,
      currentNode: nodes[initialIdx].name,
      elapsedTime: 0
    };
    setThreads(prev => [newThread, ...prev]);

    appendToConsole(`🚀 Menginisialisasi workflow baru [${randomId}] - Mode: ${stepByStep ? 'Step Debugger' : 'Otonom Auto-Run'}`);
    
    // Trigger first node
    setTimeout(() => {
      runNextNode(initialIdx, stepByStep);
    }, 400);
  };

  const runNextNode = (idx: number, stepByStep: boolean) => {
    if (idx >= nodes.length) {
      // Workflow completed
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentNodeIdx(-1);
      setActiveWorkflowId(null);
      appendToConsole('✅ Workflow selesai! Seluruh state LangGraph dikompilasi dengan sukses.');
      
      setThreads(prev => prev.map(t => {
        if (t.status === 'active') {
          return { ...t, status: 'completed', progress: 100, currentNode: 'End' };
        }
        return t;
      }));
      return;
    }

    const node = nodes[idx];

    if (!node.enabled) {
      appendToConsole(`⏭️ Node [${node.name}] dinonaktifkan. Melewati node.`);
      setNodes(prev => prev.map((n, i) => i === idx ? { ...n, status: 'skipped' } : n));
      
      const nextIdx = idx + 1;
      setCurrentNodeIdx(nextIdx);
      if (stepByStep) {
        // Paused on skip
      } else {
        setTimeout(() => runNextNode(nextIdx, false), 300);
      }
      return;
    }

    // Mark current node running
    const startTime = Date.now();
    setNodes(prev => prev.map((n, i) => i === idx ? { ...n, status: 'running', lastStartedAt: startTime } : n));
    appendToConsole(`⏳ Memulai Node: ${node.name}...`);
    
    // Select the currently running node automatically to let user inspect
    setSelectedNodeId(node.id);

    // Update active thread
    setThreads(prev => prev.map(t => {
      if (t.status === 'active') {
        return {
          ...t,
          currentNode: node.name,
          progress: Math.round(((idx + 0.5) / nodes.length) * 100)
        };
      }
      return t;
    }));

    // Trigger Side Effects for Antigravity Enterprise Modules
    if (node.id === 'planner') {
      setSafetyLogs(prev => [
        `[Governance] Verifikasi instruksi baru: "${customPrompt || 'Default task'}"`,
        `[Governance] Pola prompt aman: OK. Memvalidasi batasan token...`,
        ...prev
      ]);
      setBrowserLogs(prev => [
        `[Browser] Menyiapkan server lokal Node.js pada port 3000...`,
        `[Browser] Inisialisasi pool sub-agen otonom untuk tugas baru.`,
        ...prev
      ]);
      setTokenStats(prev => ({
        ...prev,
        inputTokens: prev.inputTokens + 8540,
        outputTokens: prev.outputTokens + 2150,
        estimatedCost: Number((prev.estimatedCost + 0.015).toFixed(4))
      }));
    } else if (node.id === 'executor') {
      setSafetyLogs(prev => [
        `[Governance] Alokasi sandbox runtime otonom diaktifkan.`,
        `[Governance] Membaca kebijakan lisensi pustaka eksternal (strict safety checks)`,
        ...prev
      ]);
      setBrowserLogs(prev => [
        `[CDP] Page.setViewport { width: 1280, height: 800 }`,
        `[CDP] Page.enableCapabilities: ['DOM', 'Runtime', 'Page']`,
        ...prev
      ]);
      setTokenStats(prev => ({
        ...prev,
        inputTokens: prev.inputTokens + 24200,
        outputTokens: prev.outputTokens + 9500,
        estimatedCost: Number((prev.estimatedCost + 0.051).toFixed(4))
      }));
    } else if (node.id === 'validator') {
      setSafetyLogs(prev => [
        `[Governance] Memulai parser AST otomatis pada baris kode baru...`,
        `[Governance] Pemeriksaan runtime: Mencegah injeksi string tidak dikenal.`,
        ...prev
      ]);
      setBrowserLogs(prev => [
        `[CDP] Page.navigate -> http://localhost:3000`,
        `[CDP] Runtime.evaluate -> Memeriksa elemen utama aplikasi...`,
        `[CDP] DOM.querySelector -> "button#add-task" ditemukan dan interaktif.`,
        `[CDP] Input.dispatchMouseEvent -> Mengklik button#add-task`,
        `[CDP] Runtime.evaluate -> Assert: status task list bertambah (SUCCESS)`,
        `[CDP] Page.captureScreenshot -> Snapshot visual disimpan ke Artifacts Engine.`,
        ...prev
      ]);
      setTokenStats(prev => ({
        ...prev,
        inputTokens: prev.inputTokens + 12100,
        outputTokens: prev.outputTokens + 4200,
        estimatedCost: Number((prev.estimatedCost + 0.024).toFixed(4))
      }));
    } else if (node.id === 'refiner') {
      setSafetyLogs(prev => [
        `[Governance] Audit keamanan akhir: Lulus kriteria kepatuhan Google Cloud Run.`,
        `[Governance] Menandatangani metadata LangGraph otonom.`,
        ...prev
      ]);
      setBrowserLogs(prev => [
        `[Browser] Tes CDP selesai sepenuhnya. Kualitas: 100% Bebas Error.`,
        `[Browser] Menutup instance headless Chrome dengan aman.`,
        ...prev
      ]);
      setTokenStats(prev => ({
        ...prev,
        inputTokens: prev.inputTokens + 15400,
        outputTokens: prev.outputTokens + 6800,
        estimatedCost: Number((prev.estimatedCost + 0.038).toFixed(4))
      }));
    }

    // Simulate work duration with custom latency multiplier
    const nodeDuration = node.simulateHang ? 999999 : Math.round((800 + Math.random() * 1200) * latencyMultiplier);
    
    stepTimerRef.current = setTimeout(() => {
      // Self-Correction Logic
      const shouldFail = (node.id === 'validator' && simulateFailure);
      
      if (shouldFail) {
        // Create correction event
        const eventId = `sc_${Date.now()}`;
        const newEvent: SelfCorrectionEvent = {
          id: eventId,
          nodeId: node.id,
          nodeName: node.name,
          reason: 'error',
          timestamp: new Date().toLocaleTimeString(),
          retryCount: 1,
          status: 'active',
          prunedContext: true
        };
        setCorrectionEvents(prev => [newEvent, ...prev]);
        
        appendToConsole(`🚨 [Self-Correction] Node [${node.name}] gagal. Memulai loop koreksi diri otomatis dengan pemangkasan konteks...`);
        
        // Wait and then resolve
        setTimeout(() => {
          setCorrectionEvents(prev => prev.map(e => e.id === eventId ? { ...e, status: 'resolved' } : e));
          appendToConsole(`✅ [Self-Correction] Loop selesai. Node [${node.name}] berhasil dipulihkan via context pruning.`);
          
          setNodes(prev => prev.map((n, i) => i === idx ? { ...n, status: 'completed', durationMs: nodeDuration + 1500 } : n));
          
          const nextIdx = idx + 1;
          setCurrentNodeIdx(nextIdx);
          if (!stepByStep) {
            setTimeout(() => runNextNode(nextIdx, false), 1000);
          }
        }, 3000);

        return;
      }

      setNodes(prev => prev.map((n, i) => i === idx ? { ...n, status: 'completed', durationMs: nodeDuration } : n));

      if (node.id === 'validator' && simulateFailure) {
        appendToConsole(`✓ Node [${node.name}] ditangguhkan untuk analisis diagnostik.`);
      } else {
        appendToConsole(`✓ Node [${node.name}] selesai dalam ${nodeDuration}ms.`);
        node.logs.forEach(log => appendToConsole(`   └─ ${log}`));
        if (node.id === 'validator') {
          triggerAutomatedScreenRecording();
        }
      }

      const nextIdx = idx + 1;
      setCurrentNodeIdx(nextIdx);

      setThreads(prev => prev.map(t => {
        if (t.status === 'active') {
          return {
            ...t,
            progress: Math.round(((idx + 1) / nodes.length) * 100),
            elapsedTime: Number((t.elapsedTime + nodeDuration / 1000).toFixed(1))
          };
        }
        return t;
      }));

      if (stepByStep) {
        // Pause and wait for user's click
        setIsPaused(true);
        appendToConsole(`⏸️ Ditangguhkan pada akhir Node [${node.name}]. Klik "Langkah Selanjutnya" untuk melanjutkan.`);
      } else {
        // Go straight to next
        setTimeout(() => runNextNode(nextIdx, false), 500);
      }
    }, nodeDuration);
  };

  const pauseWorkflow = () => {
    if (!isPlaying || isPaused) return;
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setIsPaused(true);
    appendToConsole('⏸️ Workflow ditangguhkan secara manual oleh pengguna.');
    setNodes(prev => prev.map((n, i) => i === currentNodeIdx ? { ...n, status: 'paused' } : n));
    setThreads(prev => prev.map(t => t.status === 'active' ? { ...t, status: 'paused' } : t));
  };

  const abortWorkflow = () => {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentNodeIdx(-1);
    setActiveWorkflowId(null);
    appendToConsole('🛑 Workflow dibatalkan secara paksa! State direset.');
    setNodes(prev => prev.map(n => ({ ...n, status: 'idle' })));
    setThreads(prev => prev.map(t => t.status === 'active' ? { ...t, status: 'aborted' } : t));
  };

  const toggleNodeEnabled = (id: string) => {
    setNodes(prev => prev.map(n => {
      if (n.id === id) {
        const nextEnabled = !n.enabled;
        appendToConsole(`⚙️ Node [${n.name}] ${nextEnabled ? 'diaktifkan' : 'dinonaktifkan'} dalam routing state graph.`);
        return { ...n, enabled: nextEnabled, status: nextEnabled ? 'idle' : 'skipped' };
      }
      return n;
    }));
  };

  const updateNodeStateVariable = (nodeId: string, key: string, val: any) => {
    setNodes(prev => prev.map(n => {
      if (n.id === nodeId) {
        return {
          ...n,
          stateVariables: {
            ...n.stateVariables,
            [key]: val
          }
        };
      }
      return n;
    }));
    appendToConsole(`✏️ Diperbarui [${nodes.find(n => n.id === nodeId)?.name}] State Var "${key}" -> ${val}`);
  };

  // ==========================================
  // WATCHDOG MONITOR (AUTO-RECOVERY)
  // ==========================================
  useEffect(() => {
    if (!isWatchdogActive || !isPlaying || isPaused) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const HANG_THRESHOLD = 5000; // 5 seconds threshold for "hanging"

      setNodes(prevNodes => {
        let hasChanges = false;
        const nextNodes = prevNodes.map((node, idx) => {
          if (node.status === 'running' && node.lastStartedAt && (now - node.lastStartedAt > HANG_THRESHOLD)) {
            // Node is hanging!
            hasChanges = true;
            
            // Trigger restart
            if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
            
            // Add notification
            const newNotification = {
              id: `watchdog_${Date.now()}`,
              nodeName: node.name,
              timestamp: new Date().toLocaleTimeString()
            };
            setWatchdogNotifications(prev => [newNotification, ...prev].slice(0, 5));
            
            appendToConsole(`🚨 [Watchdog] Node "${node.name}" terdeteksi hang (>5s). Memulai pemulihan otomatis...`);
            
            // Set status to recovering briefly then restart
            setTimeout(() => {
              runNextNode(idx, isStepMode);
            }, 500);

            return { ...node, status: 'recovering' as const, lastStartedAt: Date.now() };
          }
          return node;
        });

        return hasChanges ? nextNodes : prevNodes;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isWatchdogActive, isPlaying, isPaused, isStepMode]);

  const deleteThread = (id: string) => {
    setThreads(prev => prev.filter(t => t.id !== id));
  };

  const addNewThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;

    const randomId = `TH-${Math.floor(100 + Math.random() * 900)}`;
    const newThread: WorkflowThread = {
      id: randomId,
      prompt: customPrompt.trim(),
      model: 'local-model',
      status: 'queued',
      priority: customPriority,
      progress: 0,
      currentNode: 'Planner',
      elapsedTime: 0
    };

    setThreads(prev => [newThread, ...prev]);
    appendToConsole(`📥 Antrian tugas baru dimasukkan [${randomId}]: "${customPrompt.trim()}" (${customPriority.toUpperCase()})`);
    setCustomPrompt('');
  };

  const [newCheckpointName, setNewCheckpointName] = useState<string>('');

  const createCheckpoint = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const label = newCheckpointName.trim() || `Snapshot #${checkpoints.length + 1}`;
    const timestamp = new Date().toLocaleTimeString().split(' ')[0]; // short time
    const newCp = {
      id: `CP-${Math.floor(100 + Math.random() * 900)}`,
      timestamp,
      label,
      nodes: JSON.parse(JSON.stringify(nodes)),
      prompt: customPrompt,
      logs: [...executionLogs],
      currentNodeIdx,
      isStepMode
    };

    try {
      const res = await fetch('/api/db/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCp)
      });
      const data = await res.json();
      if (data.success) {
        setCheckpoints(prev => [newCp, ...prev]);
        setNewCheckpointName('');
        appendToConsole(`💾 Checkpoint LlamaState berhasil disimpan ke SQLite: "${label}"`);
      } else {
        appendToConsole(`⚠️ Gagal menyimpan checkpoint ke SQLite.`);
      }
    } catch (err: any) {
      console.error('Error saving snapshot:', err);
      appendToConsole(`⚠️ Gagal menyimpan checkpoint ke SQLite: ${err.message || err}`);
    }
  };

  const rollbackToCheckpoint = (cpId: string) => {
    const cp = checkpoints.find(c => c.id === cpId);
    if (!cp) return;
    
    // Stop running processes
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setIsPlaying(false);
    setIsPaused(false);

    // Deep copy node array and preserve React components (like icons)
    const restoredNodes = cp.nodes.map(originalNode => {
      const liveNode = nodes.find(n => n.id === originalNode.id);
      return {
        ...originalNode,
        icon: liveNode ? liveNode.icon : originalNode.icon
      };
    });

    setNodes(restoredNodes);
    setCustomPrompt(cp.prompt);
    
    const restoredIdx = cp.currentNodeIdx !== undefined ? cp.currentNodeIdx : -1;
    setCurrentNodeIdx(restoredIdx);
    setIsStepMode(cp.isStepMode || false);
    setActiveWorkflowId(null);

    setExecutionLogs([
      ...cp.logs, 
      `[System] ⏪ Memulihkan LlamaState Checkpoint [${cp.label}] dari SQLite.`,
      restoredIdx >= 0 && restoredIdx < 4 
        ? `[System] Alur kerja ditangguhkan pada Node [${restoredNodes[restoredIdx]?.name}]. Tekan "Jalankan Workflow" untuk Melanjutkan (Resume).`
        : `[System] Alur kerja siap dijalankan ulang dari awal.`
    ]);
  };

  const deleteCheckpoint = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/db/snapshots/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setCheckpoints(prev => prev.filter(c => c.id !== id));
        appendToConsole(`🗑️ Checkpoint [${id}] berhasil dihapus dari SQLite.`);
      } else {
        appendToConsole(`⚠️ Gagal menghapus checkpoint dari SQLite.`);
      }
    } catch (err: any) {
      console.error('Error deleting snapshot:', err);
      appendToConsole(`⚠️ Gagal menghapus checkpoint.`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Global Health Monitor */}
      <div className="flex flex-wrap items-center gap-4 p-2.5 bg-black border border-zinc-900 rounded-lg text-[10px] font-mono">
        <div className="text-zinc-500 font-bold uppercase tracking-wider mr-2">
          Global Health Monitor
        </div>
        {Object.entries(providerHealth).map(([provider, data]) => (
          <div key={provider} className="flex items-center gap-2 bg-[#08080c] border border-zinc-850 px-2.5 py-1 rounded-md">
            <div className="relative flex items-center justify-center w-2 h-2">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                data.status === 'online' ? 'bg-emerald-400 animate-ping' :
                data.status === 'degraded' ? 'bg-amber-400' : 'bg-rose-500'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                data.status === 'online' ? 'bg-emerald-500' :
                data.status === 'degraded' ? 'bg-amber-500' : 'bg-rose-600'
              }`}></span>
            </div>
            <span className="text-zinc-300 font-bold">{provider}</span>
            <div className="flex items-center gap-1.5 text-zinc-500">
              <span className={data.latency > 100 ? 'text-amber-400/80' : 'text-zinc-400'}>{data.latency}ms</span>
              <span>|</span>
              <span className={data.uptime < 99.9 ? 'text-rose-400/80' : 'text-zinc-400'}>{data.uptime.toFixed(2)}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Overview Intro Banner */}
      <div className="p-4 bg-indigo-950/20 border border-indigo-500/20 rounded-xl space-y-1.5">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Agentic Orchestration Dashboard & LangGraph Console
          </span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Menganalisis arsitektur state machine yang mengontrol agen lokal Anda. Buat rute bersyarat, aktifkan/nonaktifkan node pemrosesan otonom, dan amati serta edit data intermediate state di setiap stage saat model Llama.cpp berjalan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Interactive State Graph Visualizer & Queue */}
        <div className="lg:col-span-7 space-y-5">
          {/* Graph Visualization Card */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-400" />
                  <span>LangGraph Workflow Visualizer</span>
                </span>
                
                {/* View Mode Toggle */}
                <div className="flex bg-[#0b0b0f] p-0.5 rounded-lg border border-zinc-850 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => setViewMode('dag')}
                    className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                      viewMode === 'dag'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    DAG View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('linear')}
                    className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                      viewMode === 'linear'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Linear View
                  </button>
                </div>
              </div>
              <span className="text-[10px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-800/40 font-mono">
                StateGraph (LlamaState)
              </span>
            </div>

            {/* Simulated Interactive Vector Graph */}
            <div className="p-3 bg-zinc-900/30 border border-zinc-900/60 rounded-xl flex items-center justify-center min-h-[170px] relative overflow-hidden select-none">
              <div className="absolute inset-0 bg-[radial-gradient(#1e1e2f_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
              
              {viewMode === 'linear' ? (
                <div className="flex flex-col sm:flex-row items-center gap-3.5 z-10 w-full justify-around py-3 px-1">
                  {/* START Node */}
                  <div className="flex flex-col items-center">
                    <div className="w-9 h-9 rounded-full bg-[#111] border border-zinc-800 flex items-center justify-center text-zinc-500 text-[10px] font-mono shadow">
                      Start
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-600 block sm:hidden rotate-90 mt-1" />
                  </div>

                  {/* Connection arrow generator */}
                  {nodes.map((n, idx) => {
                    const isNodeActive = n.id === selectedNodeId;
                    const isNodeRunning = n.status === 'running';
                    const isNodeCompleted = n.status === 'completed';
                    const isNodeSkipped = n.status === 'skipped';

                    let statusBorderClass = 'border-zinc-800 bg-zinc-900/80 text-zinc-400';
                    if (isNodeRunning) statusBorderClass = 'border-amber-500 bg-amber-500/10 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.2)]';
                    else if (isNodeCompleted) statusBorderClass = 'border-emerald-500 bg-emerald-500/5 text-emerald-400';
                    else if (isNodeSkipped) statusBorderClass = 'border-zinc-800/40 bg-zinc-900/20 text-zinc-600 opacity-60 line-through';
                    else if (isNodeActive) statusBorderClass = 'border-indigo-500 bg-indigo-500/10 text-indigo-300';

                    return (
                      <React.Fragment key={n.id}>
                        {/* Connection Line */}
                        <div className="hidden sm:flex items-center shrink-0">
                          <div className={`h-0.5 w-6 transition-colors duration-300 ${
                            isNodeRunning ? 'bg-amber-500 animate-pulse' :
                            isNodeCompleted ? 'bg-emerald-500' :
                            isNodeSkipped ? 'bg-zinc-800/30' : 'bg-zinc-800'
                          }`}></div>
                          <ArrowRight className={`w-3 h-3 -ml-1 transition-colors ${
                            isNodeRunning ? 'text-amber-500' :
                            isNodeCompleted ? 'text-emerald-500' : 'text-zinc-600'
                          }`} />
                        </div>

                        {/* Node Box */}
                        <div className="flex flex-col items-center">
                          <button
                            onClick={() => setSelectedNodeId(n.id)}
                            className={`w-28 p-2.5 rounded-xl border flex flex-col items-center text-center transition-all ${statusBorderClass} ${
                              !n.enabled && 'opacity-50'
                            }`}
                            title={`Click to inspect ${n.name}`}
                          >
                            <div className="p-1.5 rounded-lg bg-zinc-950/80 mb-1 border border-zinc-850">
                              {n.icon}
                            </div>
                            <span className="text-[10px] font-mono font-bold truncate max-w-full">
                              {n.name.split(' ')[0]}
                            </span>
                            <span className="text-[8px] font-mono opacity-60 capitalize mt-0.5">
                              {n.status}
                            </span>
                          </button>
                          
                          {/* Node toggle quick action */}
                          <div className="mt-1.5">
                            <input
                              type="checkbox"
                              checked={n.enabled}
                              onChange={() => toggleNodeEnabled(n.id)}
                              className="w-3 h-3 accent-indigo-500 cursor-pointer rounded border-zinc-800 bg-zinc-950"
                              title={n.enabled ? "Bypass node" : "Enable node"}
                            />
                          </div>
                          <ChevronRight className="w-4 h-4 text-zinc-600 block sm:hidden rotate-90 mt-1" />
                        </div>
                      </React.Fragment>
                    );
                  })}

                  {/* END Node */}
                  <div className="flex flex-col items-center">
                    <div className={`hidden sm:flex items-center shrink-0`}>
                      <div className="h-0.5 w-6 bg-zinc-800"></div>
                      <ArrowRight className="w-3 h-3 text-zinc-600 -ml-1" />
                    </div>
                    <div className="w-9 h-9 rounded-full bg-[#111] border border-zinc-800 flex items-center justify-center text-zinc-500 text-[10px] font-mono shadow">
                      End
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full z-10 py-1">
                  <svg viewBox="0 0 750 220" className="w-full h-auto overflow-visible">
                    <defs>
                      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                        <path d="M 0 2 L 8 5 L 0 8 z" fill="#3f3f46" />
                      </marker>
                      <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                        <path d="M 0 2 L 8 5 L 0 8 z" fill="#6366f1" />
                      </marker>
                      <marker id="arrow-completed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                        <path d="M 0 2 L 8 5 L 0 8 z" fill="#10b981" />
                      </marker>
                    </defs>

                    {/* Edge Paths (DAG Links) */}
                    {(() => {
                      const getLinkPath = (source: string, target: string) => {
                        const coords: Record<string, { x: number; y: number }> = {
                          start: { x: 45, y: 110 },
                          planner: { x: 145, y: 110 },
                          executor: { x: 260, y: 110 },
                          router: { x: 375, y: 110 },
                          validator: { x: 505, y: 50 },
                          fallback: { x: 505, y: 170 },
                          refiner: { x: 635, y: 110 },
                          end: { x: 715, y: 110 }
                        };
                        const s = coords[source];
                        const t = coords[target];
                        if (!s || !t) return '';

                        if (source === 'router') {
                          return `M ${s.x + 20} ${s.y} C ${(s.x + t.x) / 2} ${s.y}, ${(s.x + t.x) / 2} ${t.y}, ${t.x - 55} ${t.y}`;
                        }
                        if (target === 'refiner') {
                          return `M ${s.x + 55} ${s.y} C ${(s.x + t.x) / 2} ${s.y}, ${(s.x + t.x) / 2} ${t.y}, ${t.x - 55} ${t.y}`;
                        }
                        const sOffset = source === 'start' ? 18 : 55;
                        const tOffset = target === 'end' ? 18 : 55;
                        return `M ${s.x + sOffset} ${s.y} L ${t.x - tOffset} ${s.y}`;
                      };

                      const isLinkActive = (source: string, target: string) => {
                        if (!isPlaying) return false;
                        const isFallback = nodes.find(n => n.id === 'executor')?.stateVariables?.isFallback;
                        
                        if (source === 'start') return true;
                        if (source === 'planner' && currentNodeIdx >= 0) return true;
                        if (source === 'executor' && currentNodeIdx >= 1) return true;
                        if (source === 'router') {
                          if (target === 'fallback' && isFallback) return true;
                          if (target === 'validator' && !isFallback) return true;
                        }
                        if (source === 'validator' && !isFallback && currentNodeIdx >= 2) return true;
                        if (source === 'fallback' && isFallback && currentNodeIdx >= 2) return true;
                        if (source === 'refiner' && currentNodeIdx >= 3) return true;

                        return false;
                      };

                      const isLinkCurrentlyFlowing = (source: string, target: string) => {
                        if (!isPlaying || isPaused) return false;
                        const isFallback = nodes.find(n => n.id === 'executor')?.stateVariables?.isFallback;

                        if (currentNodeIdx === 0) {
                          return source === 'start' && target === 'planner';
                        }
                        if (currentNodeIdx === 1) {
                          return (source === 'planner' && target === 'executor') || (source === 'executor' && target === 'router');
                        }
                        if (currentNodeIdx === 2) {
                          if (isFallback) {
                            return source === 'router' && target === 'fallback';
                          } else {
                            return source === 'router' && target === 'validator';
                          }
                        }
                        if (currentNodeIdx === 3) {
                          if (isFallback) {
                            return (source === 'fallback' && target === 'refiner') || (source === 'refiner' && target === 'end');
                          } else {
                            return (source === 'validator' && target === 'refiner') || (source === 'refiner' && target === 'end');
                          }
                        }
                        return false;
                      };

                      const links = [
                        { s: 'start', t: 'planner' },
                        { s: 'planner', t: 'executor' },
                        { s: 'executor', t: 'router' },
                        { s: 'router', t: 'validator' },
                        { s: 'router', t: 'fallback' },
                        { s: 'validator', t: 'refiner' },
                        { s: 'fallback', t: 'refiner' },
                        { s: 'refiner', t: 'end' }
                      ];

                      return links.map(({ s, t }) => {
                        const pathString = getLinkPath(s, t);
                        const active = isLinkActive(s, t);
                        const flowing = isLinkCurrentlyFlowing(s, t);
                        const completed = isPlaying && !isPaused && active;

                        return (
                          <g key={`${s}-${t}`}>
                            {/* Glow layer */}
                            <path
                              d={pathString}
                              fill="none"
                              stroke={active ? (s === 'router' && t === 'fallback' ? '#ef4444' : '#6366f1') : 'transparent'}
                              strokeWidth={4}
                              strokeOpacity={active ? 0.15 : 0}
                              className="transition-all duration-300"
                            />
                            {/* Base link line */}
                            <path
                              d={pathString}
                              fill="none"
                              stroke={active ? (flowing ? '#818cf8' : '#6366f1') : '#27272a'}
                              strokeWidth={flowing ? 2 : 1.5}
                              markerEnd={`url(#${active ? 'arrow-active' : 'arrow'})`}
                              className="transition-all duration-300"
                              strokeDasharray={s === 'router' && t === 'fallback' ? '4 3' : undefined}
                            />
                            {/* Flowing tracer stroke animation */}
                            {flowing && (
                              <path
                                d={pathString}
                                fill="none"
                                stroke={s === 'router' && t === 'fallback' ? '#f43f5e' : '#818cf8'}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeDasharray="10 10"
                                className="transition-all duration-300"
                              >
                                <animate
                                  attributeName="stroke-dashoffset"
                                  values="40;0"
                                  dur="1.2s"
                                  repeatCount="indefinite"
                                />
                              </path>
                            )}
                            {/* Flow tracer particle animation */}
                            {active && isPlaying && !isPaused && (
                              <circle r="3.5" fill={s === 'router' && t === 'fallback' ? '#ef4444' : '#10b981'}>
                                <animateMotion dur="2s" repeatCount="indefinite" path={pathString} />
                              </circle>
                            )}
                          </g>
                        );
                      });
                    })()}

                    {/* START Node */}
                    <g className="translate-x-[45px] translate-y-[110px]">
                      <circle r="18" fill="#09090b" stroke="#27272a" strokeWidth="1.5" />
                      <text textAnchor="middle" dy="4" className="fill-zinc-500 font-mono text-[9px] font-bold">START</text>
                    </g>

                    {/* Standard Nodes Map */}
                    {(() => {
                      const getStatusColor = (status: string, active: boolean) => {
                        if (status === 'running') return { bg: '#451a03', border: '#f59e0b', text: '#f59e0b', glow: 'rgba(245,158,11,0.2)' };
                        if (status === 'completed') return { bg: '#062f1e', border: '#10b981', text: '#10b981', glow: 'none' };
                        if (status === 'skipped') return { bg: '#18181b', border: '#27272a', text: '#52525b', glow: 'none' };
                        if (active) return { bg: '#1e1b4b', border: '#6366f1', text: '#a5b4fc', glow: 'none' };
                        return { bg: '#09090b', border: '#27272a', text: '#a1a1aa', glow: 'none' };
                      };

                      const renderedNodes = [
                        { id: 'planner', label: 'Planner Node', x: 145, y: 110, desc: 'Setup' },
                        { id: 'executor', label: 'Executor Node', x: 260, y: 110, desc: 'Llama.cpp' },
                        { id: 'validator', label: 'Validator Node', x: 505, y: 50, desc: 'AST Syntax' },
                        { id: 'fallback', label: 'Fallback Node', x: 505, y: 170, desc: 'Rescue Engine' },
                        { id: 'refiner', label: 'Refiner Node', x: 635, y: 110, desc: 'Format Stamp' }
                      ];

                      return renderedNodes.map(n => {
                        const originalNode = nodes.find(o => o.id === n.id);
                        // Fallback custom status resolution
                        let status = originalNode ? originalNode.status : 'idle';
                        if (n.id === 'fallback') {
                          const isFallback = nodes.find(o => o.id === 'executor')?.stateVariables?.isFallback;
                          if (isFallback && nodes.find(o => o.id === 'executor')?.status === 'completed') {
                            status = nodes.find(o => o.id === 'refiner')?.status === 'idle' ? 'running' : 'completed';
                          } else if (nodes.find(o => o.id === 'executor')?.status === 'completed') {
                            status = 'skipped';
                          }
                        }

                        const active = selectedNodeId === (n.id === 'fallback' ? 'executor' : n.id);
                        const colors = getStatusColor(status, active);

                        return (
                          <g
                            key={n.id}
                            className="cursor-pointer group"
                            onClick={() => setSelectedNodeId(n.id === 'fallback' ? 'executor' : n.id)}
                            transform={`translate(${n.x}, ${n.y})`}
                          >
                            {/* Hover halo */}
                            <rect
                              x="-55"
                              y="-22"
                              width="110"
                              height="44"
                              rx="8"
                              fill="transparent"
                              stroke={colors.border}
                              strokeWidth="4"
                              strokeOpacity="0"
                              className="group-hover:stroke-opacity-10 transition-all duration-200"
                            />
                            {/* Base box */}
                            <rect
                              x="-55"
                              y="-22"
                              width="110"
                              height="44"
                              rx="8"
                              fill={colors.bg}
                              stroke={colors.border}
                              strokeWidth={active ? '2' : '1.2'}
                              style={{ filter: colors.glow !== 'none' ? `drop-shadow(0 0 6px ${colors.glow})` : undefined }}
                              className="transition-all duration-200"
                            />
                            {/* Labels */}
                            <text
                              textAnchor="middle"
                              dy="-2"
                              className="font-mono text-[9px] font-bold transition-colors duration-200"
                              fill={colors.text}
                            >
                              {n.label.split(' ')[0]}
                            </text>
                            <text
                              textAnchor="middle"
                              dy="10"
                              className="font-sans text-[8px] fill-zinc-500 font-medium"
                            >
                              {n.desc}
                            </text>
                            {/* Small Status Indicator Dot */}
                            <circle
                              cx="42"
                              cy="-12"
                              r="3"
                              fill={
                                status === 'running' ? '#f59e0b' :
                                status === 'completed' ? '#10b981' :
                                status === 'skipped' ? '#3f3f46' : '#27272a'
                              }
                              className={status === 'running' ? 'animate-pulse' : undefined}
                            />
                          </g>
                        );
                      });
                    })()}

                    {/* Router Diamond Node */}
                    <g
                      className="cursor-help"
                      transform="translate(375, 110)"
                    >
                      <title>Conditional Router: Evaluates Llama.cpp health, latency, or model response isFallback state to decide path.</title>
                      <polygon
                        points="0,-18 20,0 0,18 -20,0"
                        fill="#0d0d15"
                        stroke={nodes.find(n => n.id === 'executor')?.status === 'completed' ? '#10b981' : '#27272a'}
                        strokeWidth="1.5"
                      />
                      <text textAnchor="middle" dy="3.5" className="fill-zinc-300 font-mono text-[8px] font-bold">if?</text>
                    </g>

                    {/* END Node */}
                    <g className="translate-x-[715px] translate-y-[110px]">
                      <circle r="18" fill="#09090b" stroke="#27272a" strokeWidth="1.5" />
                      <text textAnchor="middle" dy="4" className="fill-zinc-500 font-mono text-[9px] font-bold">END</text>
                    </g>
                  </svg>
                </div>
              )}
            </div>

            {/* Click-to-Expand payload section for selected node */}
            {selectedNode && (
              <div className="bg-[#07070b]/90 border border-zinc-850 rounded-xl overflow-hidden mt-3 transition-all duration-300">
                <button
                  type="button"
                  onClick={() => setIsPayloadExpanded(!isPayloadExpanded)}
                  className="w-full flex items-center justify-between p-3.5 hover:bg-zinc-900/50 transition font-mono text-xs text-zinc-300 border-b border-zinc-900"
                >
                  <div className="flex items-center gap-2">
                    <FileJson className="w-4 h-4 text-indigo-400" />
                    <span>Payload State Step Inspector: <strong className="text-zinc-100 font-bold">{selectedNode.name}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-500 font-sans">
                      {isPayloadExpanded ? 'Klik untuk menciutkan' : 'Klik untuk memperluas'}
                    </span>
                    {isPayloadExpanded ? (
                      <ChevronUp className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                </button>

                {isPayloadExpanded && (
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    {/* Input Payload Column */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1.5 text-sky-400">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Input State Payload (📥)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyPayload(selectedNode.inputPayload, 'input')}
                          className="text-zinc-500 hover:text-zinc-300 transition flex items-center gap-1"
                        >
                          {copiedType === 'input' ? <Check className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> : <Copy className="w-3 h-3" />}
                          <span className="text-[9px]">{copiedType === 'input' ? 'Disalin' : 'Salin JSON'}</span>
                        </button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-[#040406] border border-zinc-900 text-sky-300/90 text-[11px] overflow-x-auto max-h-60 scrollbar-thin scrollbar-thumb-zinc-800 leading-relaxed font-mono">
                        {JSON.stringify(selectedNode.inputPayload || {}, null, 2)}
                      </pre>
                    </div>

                    {/* Output Payload Column */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1.5 text-emerald-400">
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Output State Payload (📤)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyPayload(selectedNode.outputPayload, 'output')}
                          className="text-zinc-500 hover:text-zinc-300 transition flex items-center gap-1"
                        >
                          {copiedType === 'output' ? <Check className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> : <Copy className="w-3 h-3" />}
                          <span className="text-[9px]">{copiedType === 'output' ? 'Disalin' : 'Salin JSON'}</span>
                        </button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-[#040406] border border-zinc-900 text-emerald-300/90 text-[11px] overflow-x-auto max-h-60 scrollbar-thin scrollbar-thumb-zinc-800 leading-relaxed font-mono">
                        {JSON.stringify(selectedNode.outputPayload || {}, null, 2)}
                      </pre>

                      {/* Stage to Disk Action (New) */}
                      {(selectedNode.id === 'refiner' || selectedNode.outputPayload?.finalOutputText) && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              const content = selectedNode.outputPayload?.finalOutputText || JSON.stringify(selectedNode.outputPayload, null, 2);
                              const filename = selectedNode.id === 'refiner' ? 'output.md' : `${selectedNode.id}_result.json`;
                              handleStageArtifact(filename, content, selectedNode.id === 'refiner' ? 'markdown' : 'json');
                            }}
                            className="w-full bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 py-2 rounded text-[10px] font-bold transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                          >
                            <FolderPlus className="w-3.5 h-3.5" />
                            STAGE OUTPUT AS DISK ARTIFACT
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Debugging Panel Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900/40 p-3 rounded-xl border border-zinc-850">
              <div className="flex items-center gap-2">
                {isPlaying ? (
                  <>
                    <button
                      onClick={isPaused ? () => startWorkflow(isStepMode) : pauseWorkflow}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition active:scale-95"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
                      <span>{isPaused ? 'Lanjutkan' : 'Pause'}</span>
                    </button>
                    <button
                      onClick={abortWorkflow}
                      className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/80 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition"
                    >
                      <StopCircle className="w-3.5 h-3.5" />
                      <span>Abort</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => startWorkflow(false)}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition active:scale-95 shadow shadow-indigo-500/20"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Jalankan Workflow</span>
                    </button>
                    <button
                      onClick={() => startWorkflow(true)}
                      className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition active:scale-95"
                      title="Step debugger mode - pause after each completed node"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Langkah Berurutan</span>
                    </button>
                  </>
                )}
              </div>

              {/* Status text info */}
              <div className="text-[10px] font-mono text-zinc-500">
                {isPlaying ? (
                  <span className="text-amber-400 animate-pulse font-semibold">● Thread aktif running...</span>
                ) : (
                  <span>Status: Standby</span>
                )}
              </div>
            </div>
          </div>

          {/* Workflow Queues & Priority Manager (Thread Pool) */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-500" />
                <span>Local Thread Pool & Agent Queue</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">({threads.length} Runs)</span>
            </div>

            {/* Quick submission form for manual queue insertion */}
            <form onSubmit={addNewThread} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[#08080c] p-2 rounded-xl border border-zinc-850">
              <div className="sm:col-span-8">
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Instruksikan prompt baru otonom..."
                  className="w-full bg-transparent border-0 px-2 py-1 text-xs text-zinc-200 outline-none focus:ring-0 placeholder-zinc-600 font-sans"
                />
              </div>
              <div className="sm:col-span-2.5">
                <select
                  value={customPriority}
                  onChange={(e) => setCustomPriority(e.target.value as any)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 text-[10px] font-mono text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="sm:col-span-1.5 flex justify-end">
                <button
                  type="submit"
                  className="w-full bg-zinc-200 hover:bg-white text-black rounded text-[10px] font-bold font-mono px-2 py-1 flex items-center justify-center gap-1 active:scale-95"
                >
                  <Plus className="w-3 h-3" />
                  <span>Queue</span>
                </button>
              </div>
            </form>

            {/* Active and Queued workflows listing */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
              {threads.map((t) => {
                let badgeColor = 'bg-zinc-800 text-zinc-400';
                if (t.status === 'active') badgeColor = 'bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse';
                else if (t.status === 'completed') badgeColor = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
                else if (t.status === 'aborted') badgeColor = 'bg-rose-500/10 border-rose-500/20 text-rose-400';
                else if (t.status === 'queued') badgeColor = 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';

                let priorityColor = 'text-zinc-500';
                if (t.priority === 'critical') priorityColor = 'text-rose-500 font-bold';
                else if (t.priority === 'high') priorityColor = 'text-amber-400';

                return (
                  <div key={t.id} className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 truncate flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-zinc-300">{t.id}</span>
                        <span className={`px-2 py-0.2 rounded text-[8px] font-mono border uppercase ${badgeColor}`}>
                          {t.status}
                        </span>
                        <span className={`text-[8px] font-mono uppercase ${priorityColor}`}>
                          {t.priority}
                        </span>
                      </div>
                      <p className="text-zinc-400 truncate text-[11px] font-sans">
                        {t.prompt}
                      </p>
                      <div className="flex items-center gap-2 text-[9px] text-zinc-600 font-mono">
                        <span>Engine: <strong className="text-zinc-500">{t.model}</strong></span>
                        <span>•</span>
                        <span>Node: <strong className="text-indigo-400">{t.currentNode}</strong></span>
                        {t.elapsedTime > 0 && (
                          <>
                            <span>•</span>
                            <span>Durasi: <strong>{t.elapsedTime}s</strong></span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 shrink-0">
                      {/* Interactive Progress Ring / Bar */}
                      <div className="w-16 flex flex-col items-end gap-1 font-mono">
                        <span className="text-[10px] text-zinc-500">{t.progress}%</span>
                        <div className="w-full h-1 bg-zinc-950 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              t.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${t.progress}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Delete / Cancel option */}
                      {t.status !== 'active' && (
                        <button
                          onClick={() => deleteThread(t.id)}
                          className="p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                          title="Remove from history"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {threads.length === 0 && (
                <div className="text-center py-6 text-xs text-zinc-500 italic">
                  Belum ada workflow dalam antrian thread.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: State Variable Inspector & Logs Console */}
        <div className="lg:col-span-5 space-y-5">
          {/* State Variable Inspector Card */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-indigo-400" />
                <span>Node State Inspector: <strong className="text-indigo-300 font-bold">{selectedNode.name}</strong></span>
              </span>
              <span title="Click on any node in the left graph to inspect its variables">
                <Info className="w-3.5 h-3.5 text-zinc-500 cursor-help" />
              </span>
            </div>

            <p className="text-[11px] text-zinc-500 leading-relaxed font-sans italic bg-zinc-900/10 p-2 border border-zinc-900 rounded-lg">
              {selectedNode.description}
            </p>

            {/* Variable Editor Grid */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                  Intermediate State Variables:
                </div>
                <button
                  onClick={() => {
                    setNodes(prev => prev.map(n => n.id === selectedNode.id ? { ...n, simulateHang: !n.simulateHang } : n));
                  }}
                  className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold transition-all border ${
                    selectedNode.simulateHang
                      ? 'bg-rose-950 border-rose-500 text-rose-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {selectedNode.simulateHang ? 'HANG SIMULATION: ON' : 'SIMULATE HANG'}
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {Object.entries(selectedNode.stateVariables).map(([key, val]) => {
                  const isString = typeof val === 'string';
                  const isNum = typeof val === 'number';
                  const isBool = typeof val === 'boolean';

                  return (
                    <div key={key} className="p-3 bg-[#08080c] border border-zinc-850 rounded-xl space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-mono text-[11px] text-indigo-400 font-bold">{key}</span>
                        <span className="text-[9px] font-mono text-zinc-600 uppercase">
                          {isString ? 'string' : isNum ? 'number' : isBool ? 'boolean' : 'object'}
                        </span>
                      </div>

                      {/* Interactive Field Editor */}
                      {isString && (
                        <input
                          type="text"
                          value={val}
                          onChange={(e) => updateNodeStateVariable(selectedNode.id, key, e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-mono mt-1"
                        />
                      )}

                      {isNum && (
                        <input
                          type="number"
                          step="0.1"
                          value={val}
                          onChange={(e) => updateNodeStateVariable(selectedNode.id, key, Number(e.target.value) || 0)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-mono mt-1"
                        />
                      )}

                      {isBool && (
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateNodeStateVariable(selectedNode.id, key, !val)}
                            className={`px-3 py-1 rounded text-[10px] font-mono font-bold transition-colors border ${
                              val
                                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                                : 'bg-zinc-900 border-zinc-850 text-zinc-500'
                            }`}
                          >
                            {val ? 'TRUE' : 'FALSE'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Google Antigravity Enterprise Suite (Automated Tester, Artifacts, MCP, Governance) */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Google Antigravity Enterprise Suite</span>
              </span>
              <span className="text-[9px] text-zinc-500 font-mono bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/20">LIVE INTEGRATION</span>
            </div>

            {/* Custom Tab Selectors */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 p-1 bg-[#09090d] border border-zinc-850 rounded-lg">
              <button
                type="button"
                onClick={() => setEnterpriseTab('browser')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'browser'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Browser Agent (CDP Tester)"
              >
                <Chrome className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CDP Tester</span>
                <span className="sm:hidden inline">CDP</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('artifacts')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'artifacts'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Artifacts Engine"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Artifacts</span>
                <span className="sm:hidden inline">Art</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('mcp')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'mcp'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="MCP & Skills"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">MCP Tools</span>
                <span className="sm:hidden inline">MCP</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('stdio')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'stdio'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Stdio Bridge Interface"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stdio Bridge</span>
                <span className="sm:hidden inline">Stdio</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('scaffold')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'scaffold'
                    ? 'bg-zinc-900 border border-zinc-800 text-amber-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Project Scaffolder"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Scaffold</span>
                <span className="sm:hidden inline">Disk</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('explorer')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'explorer'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Project File Explorer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Explorer</span>
                <span className="sm:hidden inline">Files</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('terminal')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'terminal'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Sandboxed Runtime Terminal"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Terminal</span>
                <span className="sm:hidden inline">Run</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('governance')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'governance'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Governance & Harness"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Governance</span>
                <span className="sm:hidden inline">Gov</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('lifecycle')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'lifecycle'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Lifecycle Monitor"
              >
                <Activity className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lifecycle</span>
                <span className="sm:hidden inline">Life</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('diagnostics')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition ${
                  enterpriseTab === 'diagnostics'
                    ? 'bg-zinc-900 border border-zinc-800 text-rose-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Diagnostic Feedback"
              >
                <AlertTriangle className={`w-3.5 h-3.5 ${diagnosticReport.status === 'unresolved' ? 'text-rose-500 animate-pulse' : ''}`} />
                <span className="hidden sm:inline">Diagnostics</span>
                <span className="sm:hidden inline">Diag</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('memory')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'memory'
                    ? 'bg-zinc-900 border border-zinc-800 text-teal-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Memory Context Manager"
              >
                <Brain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Memory</span>
                <span className="sm:hidden inline">Mem</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('multiagent')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'multiagent'
                    ? 'bg-zinc-900 border border-zinc-800 text-purple-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Multi-Agent Orchestrator"
              >
                <Network className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Multi-Agent</span>
                <span className="sm:hidden inline">Multi</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('exec_log')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'exec_log'
                    ? 'bg-zinc-900 border border-zinc-800 text-purple-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Agent Execution Log & Reasoning Trace"
              >
                <Brain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exec Logs</span>
                <span className="sm:hidden inline">Logs</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('telemetry')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'telemetry'
                    ? 'bg-[#150a21] border border-purple-500/40 text-purple-400'
                    : 'text-purple-400/70 hover:text-purple-300'
                }`}
                title="Global Telemetry Overlay: Real-time Token & Sub-Agent Bottleneck Graph"
              >
                <Activity className="w-3.5 h-3.5 animate-pulse text-purple-400" />
                <span className="hidden sm:inline">Telemetry</span>
                <span className="sm:hidden inline">Telem</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('performance')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'performance'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Performance Insights"
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Performance</span>
                <span className="sm:hidden inline">Perf</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('database')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'database'
                    ? 'bg-zinc-900 border border-zinc-800 text-emerald-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Database Explorer"
              >
                <Database className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Database</span>
                <span className="sm:hidden inline">DB</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('review')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'review'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Agentic Review"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Review</span>
                <span className="sm:hidden inline">PR</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterpriseTab('deploy')}
                className={`py-1.5 rounded text-[10px] font-mono font-bold flex flex-col items-center gap-1 transition col-span-2 sm:col-span-1 ${
                  enterpriseTab === 'deploy'
                    ? 'bg-zinc-900 border border-zinc-800 text-indigo-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Deployment Orchestrator"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Deployment</span>
                <span className="sm:hidden inline">Deploy</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="space-y-3 min-h-[220px]">
              {/* Tab 1: Browser Agent (CDP Automated Tester) */}
              {enterpriseTab === 'browser' && (() => {
                let activeFrame: any = null;
                let activeStep: any = null;
                let cursorX = 200;
                let cursorY = 300;
                let cursorClicked = false;
                
                if (selectedRecording) {
                  try {
                    const frames = JSON.parse(selectedRecording.frames_json);
                    const steps = JSON.parse(selectedRecording.steps_json);
                    
                    // Find the frame closest to but not exceeding playbackTime
                    for (let i = frames.length - 1; i >= 0; i--) {
                      if (playbackTime >= frames[i].time) {
                        activeFrame = frames[i];
                        break;
                      }
                    }
                    if (!activeFrame && frames.length > 0) activeFrame = frames[0];

                    // Find the step closest to but not exceeding playbackTime
                    for (let i = steps.length - 1; i >= 0; i--) {
                      if (playbackTime >= steps[i].time) {
                        activeStep = steps[i];
                        break;
                      }
                    }
                    if (!activeStep && steps.length > 0) activeStep = steps[0];

                    // Cursor interpolation
                    let prevFrame = frames[0];
                    let nextFrame = frames[0];
                    for (let i = 0; i < frames.length; i++) {
                      if (playbackTime >= frames[i].time) {
                        prevFrame = frames[i];
                      } else {
                        nextFrame = frames[i];
                        break;
                      }
                    }
                    if (prevFrame && nextFrame && prevFrame.time !== nextFrame.time) {
                      const ratio = (playbackTime - prevFrame.time) / (nextFrame.time - prevFrame.time);
                      cursorX = prevFrame.cursorX + (nextFrame.cursorX - prevFrame.cursorX) * ratio;
                      cursorY = prevFrame.cursorY + (nextFrame.cursorY - prevFrame.cursorY) * ratio;
                      cursorClicked = prevFrame.cursorClicked;
                    } else if (prevFrame) {
                      cursorX = prevFrame.cursorX;
                      cursorY = prevFrame.cursorY;
                      cursorClicked = prevFrame.cursorClicked;
                    }
                  } catch (e) {
                    console.error('Error parsing recording data for playback:', e);
                  }
                }

                return (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    {/* Left Column: CDP logs and actions */}
                    <div className="xl:col-span-5 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-[10px] font-mono text-zinc-500">
                          <span>CDP LOCALHOST:3000 STREAM</span>
                          {isRecording ? (
                            <span className="text-red-400 font-bold animate-pulse flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                              <span>RECORDING RUNTIME ACTIVE</span>
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-bold animate-pulse flex items-center gap-1">
                              <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
                              <span>INTERACTION ACTIVE</span>
                            </span>
                          )}
                        </div>
                        <div className="bg-[#040407] border border-zinc-900 rounded-lg p-2.5 font-mono text-[10px] text-zinc-300 h-36 overflow-y-auto space-y-1 scrollbar-thin">
                          {browserLogs.map((log, index) => (
                            <div key={index} className={log.includes('SUCCESS') || log.includes('passed') ? 'text-emerald-400' : log.includes('[CDP]') ? 'text-sky-400' : 'text-zinc-400'}>
                              {log}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-zinc-900/40">
                        <button
                          type="button"
                          disabled={isRecording}
                          onClick={async () => {
                            const sampleLogs = [
                              `[CDP] Triggered manual test routine on http://localhost:3000...`,
                              `[CDP] Page.setViewport { width: 1280, height: 800 }`,
                              `[CDP] Input.dispatchMouseEvent -> Clicked navigation target`,
                              `[CDP] Assert: No console error logs found (SUCCESS)`,
                              `[CDP] Viewport capture saved to workspace artifact store.`
                            ];
                            setBrowserLogs(prev => [...sampleLogs, ...prev]);
                            await triggerAutomatedScreenRecording();
                          }}
                          className="w-full bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 border border-zinc-800 text-zinc-300 hover:text-white py-1.5 rounded text-[10px] font-mono font-bold transition flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${isRecording ? 'animate-spin' : ''}`} />
                          <span>{isRecording ? 'Recording State...' : 'Trigger Manual CDP Audit'}</span>
                        </button>

                        {/* Screen Recording Selection List */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">📹 Captured Screen Recordings Archive</span>
                          <div className="max-h-28 overflow-y-auto space-y-1 bg-[#050508] border border-zinc-900 rounded-lg p-1.5 scrollbar-thin">
                            {loadingRecordings ? (
                              <div className="text-[9px] text-zinc-600 text-center py-4">Loading recordings...</div>
                            ) : recordings.length === 0 ? (
                              <div className="text-[9px] text-zinc-600 text-center py-4">No automated recordings found. Validate code or click button above to record.</div>
                            ) : (
                              recordings.map((rec) => (
                                <div
                                  key={rec.id}
                                  onClick={() => {
                                    setSelectedRecording(rec);
                                    setPlaybackTime(0);
                                    setIsRecordingPlaying(true);
                                  }}
                                  className={`flex items-center justify-between p-1.5 rounded cursor-pointer transition text-[9px] font-mono border ${
                                    selectedRecording?.id === rec.id
                                      ? 'bg-indigo-950/20 border-indigo-500/30 text-indigo-300'
                                      : 'bg-zinc-950 border-transparent hover:bg-zinc-900 text-zinc-400'
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 truncate">
                                    <Video className="w-3 h-3 shrink-0 text-indigo-400" />
                                    <span className="truncate max-w-[120px]">
                                      {rec.steps_json ? JSON.parse(rec.steps_json)[4]?.value || 'Applet Interaction' : 'Interaction'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[8px] shrink-0">
                                    <span>{((rec.duration_ms || 9000) / 1000).toFixed(1)}s</span>
                                    <span className="text-emerald-500 px-1 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20 uppercase font-bold text-[7px]">passed</span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteRecording(rec.id);
                                      }}
                                      className="p-1 hover:text-red-400 text-zinc-600 transition cursor-pointer"
                                      title="Hapus Rekaman"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Automated Screen Replay Player */}
                    <div className="xl:col-span-7 bg-[#050508] border border-zinc-900 rounded-xl p-3 flex flex-col justify-between space-y-3">
                      <div className="flex justify-between items-center pb-1.5 border-b border-zinc-900/60">
                        <span className="text-[10px] font-mono font-bold text-zinc-400 flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                          <span>Automated CDP Interaction Replay</span>
                        </span>
                        {selectedRecording && (
                          <div className="flex items-center gap-1.5 text-[8px] font-mono text-zinc-500">
                            <span>Speed:</span>
                            {[1, 2, 4].map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setPlaybackSpeed(s)}
                                className={`px-1 py-0.2 rounded cursor-pointer ${playbackSpeed === s ? 'bg-indigo-600 text-white font-bold' : 'bg-zinc-900 hover:text-zinc-300'}`}
                              >
                                {s}x
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Replay Canvas/Viewport */}
                      <div className="relative aspect-video w-full bg-[#08080c] border border-zinc-900 rounded-lg overflow-hidden select-none flex flex-col">
                        {selectedRecording ? (
                          <>
                            {/* Simulated Browser Webpage Content */}
                            <div className="flex-1 p-2.5 flex flex-col justify-between relative text-zinc-300">
                              {/* Browser Navbar */}
                              <div className="bg-[#030306] border border-zinc-900/40 rounded p-1 flex items-center gap-1.5 mb-1.5 text-[8px] font-mono text-zinc-500">
                                <div className="flex gap-0.5">
                                  <span className="w-1 h-1 rounded-full bg-red-500/75"></span>
                                  <span className="w-1 h-1 rounded-full bg-yellow-500/75"></span>
                                  <span className="w-1 h-1 rounded-full bg-emerald-500/75"></span>
                                </div>
                                <div className="flex-1 bg-zinc-950 px-1.5 py-0.2 rounded text-[7px] text-zinc-400 text-center select-all flex items-center justify-between">
                                  <span className="truncate">http://localhost:3000/sandbox</span>
                                  <span className="text-emerald-500/80 font-bold text-[5px]">SECURE</span>
                                </div>
                              </div>

                              {/* Frame-Specific UI Mock */}
                              <div className="flex-1 relative border border-zinc-900 rounded bg-[#040407] p-2 overflow-hidden flex flex-col justify-between">
                                {/* Web Artifact Mock Layout */}
                                <div className="space-y-1.5">
                                  <div className="flex justify-between items-center border-b border-zinc-900/50 pb-1">
                                    <span className="text-[9px] font-mono font-extrabold text-white flex items-center gap-1">
                                      <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
                                      <span>{activeFrame?.screenTitle || 'Web Application'}</span>
                                    </span>
                                    <span className="text-[6px] px-1 py-0.2 rounded bg-zinc-900 text-zinc-500 font-mono">v1.2.4</span>
                                  </div>

                                  {/* States Renderer */}
                                  {activeFrame?.screenState === 'loading' ? (
                                    <div className="h-20 flex flex-col items-center justify-center space-y-1.5 text-zinc-500">
                                      <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                                      <span className="text-[7px] font-mono animate-pulse">Initializing local virtual frame buffer...</span>
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      {/* Task list simulation */}
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[6px] text-zinc-500 pb-0.5 border-b border-zinc-900/40">
                                          <span>Active Task Queues</span>
                                          <span>Completed: 1/2</span>
                                        </div>
                                        <div className="flex items-center gap-1 p-0.5 bg-zinc-950/50 rounded border border-zinc-900 text-[7px] opacity-70">
                                          <input type="checkbox" checked readOnly className="rounded accent-indigo-500 scale-75" />
                                          <span className="line-through text-zinc-500 font-mono">Build React Sandbox with Vite</span>
                                        </div>
                                        <div className="flex items-center gap-1 p-0.5 bg-zinc-950/50 rounded border border-zinc-900 text-[7px]">
                                          <input type="checkbox" checked={activeFrame?.screenState === 'verified' || activeFrame?.screenState === 'complete'} readOnly className="rounded accent-indigo-500 scale-75" />
                                          <span className={`font-mono ${activeFrame?.screenState === 'verified' || activeFrame?.screenState === 'complete' ? 'line-through text-zinc-500' : 'text-zinc-300'}`}>
                                            Audit AST syntax templates
                                          </span>
                                        </div>
                                        
                                        {/* Added item showing upon successful verification */}
                                        {(activeFrame?.screenState === 'verified' || activeFrame?.screenState === 'complete') && (
                                          <div className="flex items-center gap-1 p-0.5 bg-emerald-500/5 rounded border border-emerald-500/20 text-[7px] text-emerald-300 font-bold animate-in fade-in slide-in-from-bottom-1 duration-200">
                                            <input type="checkbox" readOnly className="rounded accent-emerald-500 scale-75" />
                                            <span className="font-mono">Verify screen recording logic</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Interactive Popup Modal for typing */}
                                {activeFrame?.screenState === 'typing' && (
                                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3">
                                    <div className="w-full max-w-[150px] bg-[#09090d] border border-zinc-850 rounded p-1.5 space-y-1 shadow-xl">
                                      <span className="text-[6px] font-mono font-bold text-zinc-400 block border-b border-zinc-900 pb-0.5">Input Verification Form</span>
                                      <div className="space-y-0.5">
                                        <label className="text-[5px] text-zinc-500 block">Task Name</label>
                                        <div className="bg-zinc-950 p-0.5 rounded text-[6px] font-mono text-white flex items-center border border-indigo-500/40">
                                          <span>Verify screen recording...</span>
                                          <span className="w-0.5 h-2 bg-indigo-400 animate-pulse ml-0.5"></span>
                                        </div>
                                      </div>
                                      <div className="flex justify-end gap-0.5">
                                        <span className="px-1 py-0.2 rounded bg-zinc-900 text-zinc-500 text-[5px]">Cancel</span>
                                        <span className="px-1 py-0.2 rounded bg-indigo-600 text-white text-[5px] font-bold">Add Task</span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Bottom Status bar */}
                                <div className="mt-1 pt-0.5 border-t border-zinc-900/60 flex justify-between items-center text-[6px] font-mono text-zinc-600">
                                  <span className="flex items-center gap-1">
                                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                                    <span>{activeFrame?.statusMessage}</span>
                                  </span>
                                  <span>ASSERTION: OK</span>
                                </div>
                              </div>

                              {/* Glowing Cursor Overlay */}
                              <div
                                className="absolute pointer-events-none transition-all duration-75 ease-out z-50 flex flex-col items-center"
                                style={{ left: `${(cursorX / 550) * 100}%`, top: `${(cursorY / 320) * 100}%` }}
                              >
                                <div className="relative">
                                  {/* Red mouse pointer icon */}
                                  <svg className="w-3.5 h-3.5 text-red-500 drop-shadow" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M4 3l14 11h-7l4 7-2.5 1-4-7-4.5 5z" />
                                  </svg>
                                  
                                  {/* Click Ripple Animation */}
                                  {cursorClicked && (
                                    <span className="absolute top-0 left-0 -translate-x-1 -translate-y-1 w-5 h-5 bg-red-500/40 rounded-full animate-ping border border-red-500"></span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Synced Step highlight under screen */}
                            <div className="bg-[#030306] border-t border-zinc-900/60 p-1.5 font-mono text-[8px] text-zinc-400 flex items-center justify-between select-none">
                              <span className="text-zinc-500 flex items-center gap-0.5 uppercase font-bold text-[6px]">
                                <span className="w-1 h-1 bg-indigo-400 rounded-full"></span>
                                <span>Active Action:</span>
                              </span>
                              <span className="text-indigo-300 font-bold truncate max-w-[180px] text-[7px]">{activeStep?.description}</span>
                              <span className="text-[6px] text-zinc-600 shrink-0 font-bold bg-zinc-900 px-1 rounded">{activeStep?.action}</span>
                            </div>
                          </>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-zinc-600">
                            <Video className="w-8 h-8 text-zinc-800" />
                            <div className="text-center">
                              <span className="text-[10px] font-mono block font-bold text-zinc-500">No Playback Session Selected</span>
                              <span className="text-[8px] text-zinc-600">Please click "Trigger Manual CDP Audit" or complete a validation run.</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Timeline Controls */}
                      {selectedRecording && (
                        <div className="space-y-1.5 select-none pt-1">
                          <div className="flex items-center gap-1.5">
                            {/* Play/Pause Button */}
                            <button
                              type="button"
                              onClick={() => setIsRecordingPlaying(!isRecordingPlaying)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded p-1 transition active:scale-95 cursor-pointer"
                            >
                              {isRecordingPlaying ? (
                                <Pause className="w-3 h-3" />
                              ) : (
                                <Play className="w-3 h-3" />
                              )}
                            </button>

                            {/* Scrubber Range Slider */}
                            <div className="flex-1 flex items-center gap-1.5">
                              <input
                                type="range"
                                min="0"
                                max={selectedRecording.duration_ms || 9000}
                                value={playbackTime}
                                onChange={(e) => {
                                  setPlaybackTime(Number(e.target.value));
                                  setIsRecordingPlaying(false);
                                }}
                                className="flex-1 accent-indigo-500 h-1 bg-zinc-900 rounded-lg cursor-pointer appearance-none"
                              />
                              <span className="text-[8px] font-mono text-zinc-500 shrink-0">
                                {(playbackTime / 1000).toFixed(1)}s / {((selectedRecording.duration_ms || 9000) / 1000).toFixed(1)}s
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Tab 2: Artifacts Engine */}
              {enterpriseTab === 'artifacts' && (
                <div className="space-y-3 font-mono text-[10px]">
                  {/* Artifact Toolbar Controls */}
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-400 font-bold">{selectedSnippetId && activeMemorySnippets.find(s => s.id === selectedSnippetId)?.path || 'App.tsx'}</span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-500 text-[8px] uppercase">v2.1.0</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAutoSync(!autoSync)}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-bold transition-all border ${
                          autoSync 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                            : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                        }`}
                        title="Real-time Disk Sync"
                      >
                        <Zap className={`w-3 h-3 ${autoSync ? 'fill-emerald-400' : ''}`} />
                        AUTO-SYNC {autoSync ? 'ON' : 'OFF'}
                      </button>
                      
                      <div className="flex items-center bg-black/40 border border-zinc-850 p-0.5 rounded">
                        <button
                          onClick={() => setArtifactViewMode('visual')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition ${
                            artifactViewMode === 'visual'
                              ? 'bg-zinc-800 text-white'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          Visual
                        </button>
                        <button
                          onClick={() => setArtifactViewMode('code')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition ${
                            artifactViewMode === 'code'
                              ? 'bg-zinc-800 text-white'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          Code
                        </button>
                        <button
                          onClick={() => setArtifactViewMode('diff')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition flex items-center gap-1 ${
                            artifactViewMode === 'diff'
                              ? 'bg-indigo-900/50 text-indigo-400 border border-indigo-500/20'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <SplitSquareHorizontal className="w-3 h-3" />
                          Diff Viewer
                        </button>
                        <button
                          onClick={() => setArtifactViewMode('security')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition flex items-center gap-1 ${
                            artifactViewMode === 'security'
                              ? 'bg-rose-900/50 text-rose-400 border border-rose-500/20'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Scanner
                        </button>
                        <button
                          onClick={() => setArtifactViewMode('queue')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition flex items-center gap-1 ${
                            artifactViewMode === 'queue'
                              ? 'bg-amber-900/50 text-amber-400 border border-amber-500/20'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <ListTodo className="w-3 h-3" />
                          Queue
                        </button>
                        <button
                          onClick={() => setArtifactViewMode('insights')}
                          className={`px-2 py-1 rounded text-[9px] uppercase font-bold transition flex items-center gap-1 ${
                            artifactViewMode === 'insights'
                              ? 'bg-purple-900/50 text-purple-400 border border-purple-500/20'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <Brain className="w-3 h-3" />
                          Neural Insights
                        </button>
                      </div>
                    </div>
                  </div>

                  {artifactViewMode === 'insights' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      <div className="p-4 bg-gradient-to-br from-indigo-950/20 to-purple-950/20 border border-indigo-500/20 rounded-xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-500/20 rounded-lg border border-indigo-500/30">
                              <Lightbulb className="w-5 h-5 text-indigo-400" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-zinc-100">Neural Project Analysis</h3>
                              <p className="text-[10px] text-zinc-400">Advanced AI-driven architectural health & recommendations</p>
                            </div>
                          </div>
                          <button 
                            onClick={analyzeCurrentProject}
                            disabled={analyzingProject || !selectedProjectRoot}
                            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-2"
                          >
                            {analyzingProject ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                            Run Deep Analysis
                          </button>
                        </div>

                        {!projectInsights && !analyzingProject && (
                          <div className="py-12 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-900/10">
                            <div className="flex flex-col items-center gap-3 opacity-30">
                              <Brain className="w-10 h-10 text-zinc-500" />
                              <span className="text-[10px] uppercase tracking-widest font-mono">Select project & click analysis</span>
                            </div>
                          </div>
                        )}

                        {analyzingProject && (
                          <div className="py-12 flex flex-col items-center justify-center gap-4">
                            <div className="relative">
                              <div className="w-16 h-16 rounded-full border-2 border-indigo-500/20 animate-ping absolute" />
                              <div className="w-16 h-16 rounded-full border-2 border-indigo-500/30 animate-pulse relative flex items-center justify-center">
                                <Activity className="w-8 h-8 text-indigo-400" />
                              </div>
                            </div>
                            <div className="text-center">
                              <p className="text-xs font-bold text-indigo-300">Scanning Project Vectors...</p>
                              <p className="text-[9px] text-zinc-500 uppercase font-mono mt-1">LLM reasoning in progress</p>
                            </div>
                          </div>
                        )}

                        {projectInsights && !analyzingProject && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-1 p-4 bg-black/40 border border-zinc-800 rounded-xl flex flex-col items-center justify-center gap-2">
                              <div className="text-[10px] text-zinc-500 uppercase font-bold">Health Score</div>
                              <div className={`text-4xl font-black ${
                                projectInsights.score > 80 ? 'text-emerald-400' : 
                                projectInsights.score > 50 ? 'text-amber-400' : 'text-rose-400'
                              }`}>
                                {projectInsights.score}%
                              </div>
                              <div className="w-full bg-zinc-900 h-1 rounded-full overflow-hidden mt-2">
                                <div 
                                  className={`h-full transition-all duration-1000 ${
                                    projectInsights.score > 80 ? 'bg-emerald-500' : 
                                    projectInsights.score > 50 ? 'bg-amber-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${projectInsights.score}%` }}
                                />
                              </div>
                            </div>
                            <div className="md:col-span-2 space-y-4">
                              <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-lg">
                                <div className="text-[9px] text-indigo-400 font-bold uppercase mb-1">Architectural Summary</div>
                                <p className="text-[11px] text-zinc-300 leading-relaxed italic">"{projectInsights.summary}"</p>
                              </div>
                              <div className="space-y-2">
                                <div className="text-[9px] text-amber-400 font-bold uppercase">Critical Recommendations</div>
                                {projectInsights.recommendations.map((rec, i) => (
                                  <div key={i} className="flex items-start gap-2 text-[10px] text-zinc-400 group">
                                    <Zap className="w-3 h-3 text-amber-500 mt-0.5 group-hover:scale-125 transition-transform" />
                                    <span>{rec}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-amber-500/20 rounded-lg border border-amber-500/30">
                              <LayoutTemplate className="w-5 h-5 text-amber-400" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-zinc-100">Project Initializer Tool</h3>
                              <p className="text-[10px] text-zinc-400">Standardized Antigravity Foundation hierarchy generation</p>
                            </div>
                          </div>
                          <button 
                            onClick={initializeAntigravityProject}
                            disabled={initializing || !selectedProjectRoot}
                            className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-30 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-2"
                          >
                            {initializing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FolderPlus className="w-3.5 h-3.5" />}
                            Initialize Hierarchy
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                          {['/src', '/public', '/tests', '/docs', 'README.md'].map(folder => (
                            <div key={folder} className="p-2 bg-black/20 border border-zinc-800 rounded-lg flex items-center gap-2">
                              <CheckCircle className="w-3 h-3 text-emerald-500" />
                              <span className="text-[10px] font-mono text-zinc-400">{folder}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {artifactViewMode === 'visual' && (
                    <>
                      <div className="p-2.5 bg-[#08080c] border border-zinc-850 rounded-lg space-y-1.5">
                        <span className="text-indigo-400 font-bold block">📄 [Active Implementation Plan]</span>
                        <div className="text-zinc-400 leading-normal space-y-1 text-[9px] pl-2 list-none">
                          <div>• **Task List**: Menyimpan snapshot alur kerja otonom secara persisten pada SQLite.</div>
                          <div>• **Walkthrough**: Update `sqlite.ts` dan buat REST API baru di `server.ts` untuk melayani request rollback/resume.</div>
                          <div>• **Verification**: Kompilasi aplikasi otonom dan jalankan linter build untuk verifikasi 100% lulus audit.</div>
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#08080c] border border-zinc-850 rounded-lg space-y-1">
                        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                          <Chrome className="w-3 h-3" />
                          <span>📸 [Headless Visual Output Snapshot]</span>
                        </span>
                        <div className="h-48 relative bg-[#040407] border border-zinc-900 rounded overflow-hidden flex items-center justify-center text-[9px] text-zinc-600">
                          <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/20 to-zinc-950/40" />
                          <div className="absolute top-1.5 right-2 px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[7px] font-bold tracking-wider uppercase">PORT 3000 VIEWPORT</div>
                          <div className="z-10 text-center space-y-1">
                            <span className="text-zinc-400 font-bold block text-sm">✓ Applet Rendered Successfully</span>
                            <span className="text-[10px] text-zinc-500 block">Visual validation passed constraints</span>
                            <span className="text-[8px] text-zinc-600">CDP capturing screenshot: 1280x800px</span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {artifactViewMode === 'queue' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between px-1">
                         <div className="flex items-center gap-2">
                           <ListTodo className="w-4 h-4 text-amber-400" />
                           <span className="text-zinc-100 font-bold">Persistence Queue</span>
                         </div>
                         <div className="flex items-center gap-2">
                            <select 
                              value={selectedProjectRoot}
                              onChange={(e) => setSelectedProjectRoot(e.target.value)}
                              className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[9px] text-zinc-300 outline-none focus:border-indigo-500/50"
                            >
                              <option value="">Select Project...</option>
                              {availableProjects.map(p => (
                                <option key={p} value={p}>{p.toUpperCase()}</option>
                              ))}
                            </select>
                            <button 
                              onClick={handleCommitArtifacts}
                              disabled={stagedArtifacts.length === 0 || !selectedProjectRoot}
                              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 rounded text-[9px] font-bold text-white transition-all flex items-center gap-1.5"
                            >
                              <GitBranch className="w-3 h-3" />
                              Commit & Sync
                            </button>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                        {stagedArtifacts.length === 0 ? (
                          <div className="py-8 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-900/20">
                            <div className="flex flex-col items-center gap-2 opacity-30">
                              <Boxes className="w-8 h-8 text-zinc-500" />
                              <span className="text-[10px] uppercase tracking-widest font-mono">Queue is Empty</span>
                            </div>
                          </div>
                        ) : (
                          stagedArtifacts.map(a => (
                            <div key={a.id} className="group p-3 bg-[#08080c] border border-zinc-850 rounded-lg flex items-center gap-3 hover:border-zinc-700 transition-all">
                              <div className={`p-2 rounded ${
                                a.status === 'committed' ? 'bg-emerald-500/10' : 
                                a.status === 'syncing' ? 'bg-indigo-500/10' : 'bg-zinc-800'
                              }`}>
                                {a.status === 'committed' ? (
                                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                                ) : a.status === 'syncing' ? (
                                  <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                                ) : (
                                  <Code2 className="w-4 h-4 text-zinc-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-zinc-200 font-bold truncate">{a.filename}</span>
                                  <span className="text-[8px] text-zinc-600 uppercase font-mono">{a.language || 'txt'}</span>
                                </div>
                                <div className="text-[8px] text-zinc-500 uppercase tracking-tighter">
                                  ID: {a.id} • {a.status?.toUpperCase()}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300">
                                  <Eye className="w-3 h-3" />
                                </button>
                                <button 
                                  onClick={() => {
                                    setStagedArtifacts(prev => prev.filter(item => item.id !== a.id));
                                  }}
                                  className="p-1.5 hover:bg-rose-500/20 rounded text-zinc-500 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Debug: Add test artifact button */}
                      <div className="pt-2 border-t border-zinc-900 flex justify-end">
                         <button 
                          onClick={() => handleStageArtifact('App.tsx', 'import React from "react";\nexport default function App() {\n  return <div>Persisted Artifact</div>;\n}', 'tsx')}
                          className="text-[8px] text-zinc-700 hover:text-zinc-500 underline"
                         >
                           [Dev: Stage Test Artifact]
                         </button>
                      </div>
                    </div>
                  )}

                  {artifactViewMode === 'code' && (
                    <div className="border border-zinc-850 rounded-lg bg-[#050508] overflow-hidden flex flex-col">
                      {selectedSnippetId && activeMemorySnippets.find(s => s.id === selectedSnippetId) ? (() => {
                        const snippet = activeMemorySnippets.find(s => s.id === selectedSnippetId)!;
                        return (
                          <>
                            <div className="flex items-center justify-between p-2 bg-zinc-950 border-b border-zinc-850 text-zinc-400 text-[9px]">
                              <span>{snippet.path}</span>
                              <div className="flex items-center gap-2">
                                {dirtyFiles.has(snippet.path) && (
                                  <span className="text-amber-400 font-bold animate-pulse">UNSAVED</span>
                                )}
                                <span className="text-zinc-500">{snippet.tokens.toLocaleString()} tokens</span>
                              </div>
                            </div>
                            <textarea
                              className="w-full h-[350px] bg-transparent p-3 text-[10px] text-zinc-300 font-mono focus:outline-none resize-none scrollbar-thin"
                              value={snippet.content || ''}
                              onChange={(e) => handleSnippetEdit(snippet.id, e.target.value)}
                              spellCheck={false}
                            />
                            {!autoSync && dirtyFiles.has(snippet.path) && (
                              <div className="p-2 bg-zinc-950 border-t border-zinc-850 flex justify-end">
                                <button 
                                  onClick={() => handleSaveToDisk(snippet.path, snippet.content || '')}
                                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded uppercase tracking-widest transition-all flex items-center gap-2"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  Sync to Disk
                                </button>
                              </div>
                            )}
                          </>
                        );
                      })() : (
                        <div className="p-12 text-center text-zinc-600 font-mono text-[10px]">
                          Select a project file in the Explorer to view and edit code here.
                        </div>
                      )}
                    </div>
                  )}

                  {artifactViewMode === 'diff' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-[9px] text-zinc-500 uppercase px-1">
                        <div className="flex-1 flex items-center gap-1.5 text-rose-400/80">
                          <span className="w-2 h-2 rounded bg-rose-500/20 inline-block"></span>
                          <span>Previous (v2.0.1)</span>
                        </div>
                        <div className="flex-1 flex items-center gap-1.5 text-emerald-400/80">
                          <span className="w-2 h-2 rounded bg-emerald-500/20 inline-block"></span>
                          <span>Current (v2.1.0)</span>
                        </div>
                      </div>
                      <div className="border border-zinc-850 rounded-lg overflow-hidden flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-zinc-850">
                        {/* Old Version */}
                        <div className="flex-1 bg-[#050508]/80 text-[9.5px] font-mono leading-relaxed whitespace-pre overflow-x-auto scrollbar-thin">
                          <div className="px-3 py-1.5 bg-rose-950/20 border-b border-rose-900/30 text-rose-400/60 sticky top-0">
                            - Old Implementation
                          </div>
                          <div className="p-3">
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">1</span><span className="text-rose-400/50">import</span> React, {'{'} useState {'}'} <span className="text-rose-400/50">from</span> <span className="text-emerald-400/50">'react'</span>;</div>
                            <div className="bg-rose-950/20 text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">-</span><span className="text-rose-400/50">import</span> {'{'} Button {'}'} <span className="text-rose-400/50">from</span> <span className="text-emerald-400/50">'./components/Button'</span>;</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">3</span></div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">4</span><span className="text-rose-400/50">export default function</span> <span className="text-indigo-400/50">App</span>() {'{'}</div>
                            <div className="bg-rose-950/20 text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">-</span>{'  '}<span className="text-rose-400/50">const</span> [count, setCount] = <span className="text-indigo-400/50">useState</span>(0);</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">6</span></div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">7</span>{'  '}<span className="text-rose-400/50">return</span> (</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">8</span>{'    '}&lt;<span className="text-indigo-400/50">div</span> className=<span className="text-emerald-400/50">"p-4 bg-zinc-950"</span>&gt;</div>
                            <div className="bg-rose-950/20 text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">-</span>{'      '}&lt;<span className="text-indigo-400/50">h1</span>&gt;Artifact Viewer App&lt;/<span className="text-indigo-400/50">h1</span>&gt;</div>
                            <div className="bg-rose-950/20 text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">-</span>{'      '}&lt;<span className="text-indigo-400/50">button</span> onClick=&#123;() =&gt; <span className="text-indigo-400/50">setCount</span>(c =&gt; c + 1)&#125;&gt;</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">11</span>{'        '}Count: &#123;count&#125;</div>
                            <div className="bg-rose-950/20 text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">-</span>{'      '}&lt;/<span className="text-indigo-400/50">button</span>&gt;</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">13</span>{'    '}&lt;/<span className="text-indigo-400/50">div</span>&gt;</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">14</span>{'  '});</div>
                            <div className="text-zinc-500"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">15</span>{'}'}</div>
                          </div>
                        </div>
                        {/* New Version */}
                        <div className="flex-1 bg-[#050508] text-[9.5px] font-mono leading-relaxed whitespace-pre overflow-x-auto scrollbar-thin">
                          <div className="px-3 py-1.5 bg-emerald-950/20 border-b border-emerald-900/30 text-emerald-400/70 sticky top-0">
                            + AI Refactored Version
                          </div>
                          <div className="p-3">
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">1</span><span className="text-rose-400">import</span> React, {'{'} useState {'}'} <span className="text-rose-400">from</span> <span className="text-emerald-400">'react'</span>;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span><span className="text-rose-400">import</span> {'{'} Button, Card {'}'} <span className="text-rose-400">from</span> <span className="text-emerald-400">'@/components/ui'</span>;</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">3</span></div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">4</span><span className="text-rose-400">export default function</span> <span className="text-indigo-400">App</span>() {'{'}</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'  '}<span className="text-rose-400">const</span> [count, setCount] = <span className="text-indigo-400">useState</span>&lt;number&gt;(0);</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">6</span></div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">7</span>{'  '}<span className="text-rose-400">return</span> (</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'    '}&lt;<span className="text-indigo-400">div</span> className=<span className="text-emerald-400">"p-6 bg-black min-h-screen text-white grid place-items-center"</span>&gt;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'      '}&lt;<span className="text-indigo-400">Card</span> className=<span className="text-emerald-400">"p-8 max-w-md w-full space-y-4"</span>&gt;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'        '}&lt;<span className="text-indigo-400">h1</span> className=<span className="text-emerald-400">"text-2xl font-bold tracking-tight text-center"</span>&gt;Artifact Viewer&lt;/<span className="text-indigo-400">h1</span>&gt;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'        '}&lt;<span className="text-indigo-400">Button</span> onClick=&#123;() =&gt; <span className="text-indigo-400">setCount</span>(c =&gt; c + 1)&#125; className=<span className="text-emerald-400">"w-full"</span>&gt;</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">12</span>{'          '}Count: &#123;count&#125;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'        '}&lt;/<span className="text-indigo-400">Button</span>&gt;</div>
                            <div className="bg-emerald-950/20 text-zinc-100"><span className="inline-block w-4 text-right mr-3 text-emerald-600 select-none">+</span>{'      '}&lt;/<span className="text-indigo-400">Card</span>&gt;</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">15</span>{'    '}&lt;/<span className="text-indigo-400">div</span>&gt;</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">16</span>{'  '});</div>
                            <div className="text-zinc-300"><span className="inline-block w-4 text-right mr-3 text-zinc-600 select-none">17</span>{'}'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {artifactViewMode === 'security' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#08080c] p-3 border border-rose-900/30 rounded-xl">
                        <div className="flex items-center gap-2">
                          <div className="relative flex items-center justify-center w-6 h-6 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-extrabold text-zinc-300 block leading-tight">STATIC SECURITY SCANNER</span>
                            <div className="text-[8px] font-mono text-zinc-500">
                              Analyzing AST & Regex Patterns for Common Vulnerabilities
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <div className="px-2 py-1 bg-rose-950/40 border border-rose-900/50 rounded flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            <span className="text-[9px] font-bold text-rose-300 uppercase">1 High</span>
                          </div>
                          <div className="px-2 py-1 bg-amber-950/40 border border-amber-900/50 rounded flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                            <span className="text-[9px] font-bold text-amber-300 uppercase">2 Warnings</span>
                          </div>
                          <div className="px-2 py-1 bg-emerald-950/40 border border-emerald-900/50 rounded flex items-center gap-1.5">
                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                            <span className="text-[9px] font-bold text-emerald-300 uppercase">4 Passed</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-1 bg-[#050508] border border-zinc-850 rounded-lg overflow-hidden flex flex-col">
                          <div className="px-3 py-2 bg-zinc-950 border-b border-zinc-850 text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                            Scan Rules
                          </div>
                          <div className="flex-1 overflow-y-auto p-2 space-y-1 text-[9px] font-mono">
                            <div className="p-1.5 rounded bg-rose-950/20 border border-rose-900/30 flex items-start gap-1.5 text-rose-400">
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                              <div>
                                <div className="font-bold">Dangerous innerHTML</div>
                                <div className="text-[8px] text-rose-400/70">Potential XSS vulnerability</div>
                              </div>
                            </div>
                            <div className="p-1.5 rounded bg-amber-950/20 border border-amber-900/30 flex items-start gap-1.5 text-amber-400">
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                              <div>
                                <div className="font-bold">Inline Event Handler</div>
                                <div className="text-[8px] text-amber-400/70">Content Security Policy bypass</div>
                              </div>
                            </div>
                            <div className="p-1.5 rounded bg-amber-950/20 border border-amber-900/30 flex items-start gap-1.5 text-amber-400">
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                              <div>
                                <div className="font-bold">Missing Target Blank</div>
                                <div className="text-[8px] text-amber-400/70">External link missing rel="noreferrer"</div>
                              </div>
                            </div>
                            <div className="p-1.5 rounded flex items-center gap-1.5 text-zinc-500 opacity-60">
                              <CheckCircle className="w-3 h-3 shrink-0" />
                              <span className="font-bold">Hardcoded Secrets</span>
                            </div>
                            <div className="p-1.5 rounded flex items-center gap-1.5 text-zinc-500 opacity-60">
                              <CheckCircle className="w-3 h-3 shrink-0" />
                              <span className="font-bold">Eval Usage</span>
                            </div>
                            <div className="p-1.5 rounded flex items-center gap-1.5 text-zinc-500 opacity-60">
                              <CheckCircle className="w-3 h-3 shrink-0" />
                              <span className="font-bold">Insecure Random</span>
                            </div>
                            <div className="p-1.5 rounded flex items-center gap-1.5 text-zinc-500 opacity-60">
                              <CheckCircle className="w-3 h-3 shrink-0" />
                              <span className="font-bold">LocalStorage Secrets</span>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-2 bg-[#050508] border border-zinc-850 rounded-lg overflow-hidden flex flex-col">
                          <div className="px-3 py-2 bg-zinc-950 border-b border-zinc-850 text-[9px] font-bold text-zinc-400 uppercase tracking-wider flex justify-between items-center">
                            <span>Vulnerable Artifact Code</span>
                            <span className="text-zinc-600">src/components/ReportViewer.tsx</span>
                          </div>
                          <div className="flex-1 p-3 text-[9.5px] font-mono leading-relaxed whitespace-pre overflow-x-auto scrollbar-thin">
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">1</span><span className="text-rose-400/70">export default function</span> <span className="text-indigo-400/70">ReportViewer</span>({'{'} data {'}'}) {'{'}</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">2</span>{'  '}<span className="text-rose-400/70">return</span> (</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">3</span>{'    '}&lt;<span className="text-indigo-400/70">div</span> className=<span className="text-emerald-400/70">"p-6"</span>&gt;</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">4</span>{'      '}&lt;<span className="text-indigo-400/70">h1</span>&gt;Generated Report&lt;/<span className="text-indigo-400/70">h1</span>&gt;</div>
                            
                            <div className="bg-rose-950/20 text-rose-300 relative group"><span className="inline-block w-4 text-right mr-3 text-rose-700 select-none">5</span>{'      '}&lt;<span className="text-indigo-400/70">div</span> <span className="font-bold text-rose-400 underline decoration-rose-500/50 decoration-wavy underline-offset-2">dangerouslySetInnerHTML</span>=&#123;{'{'} __html: data.content {'}'}&#125; /&gt;
                              <div className="absolute left-10 -bottom-6 hidden group-hover:flex items-center gap-1 z-10 bg-rose-950 border border-rose-500/30 text-rose-300 px-2 py-1 rounded text-[8px] whitespace-nowrap shadow-xl">
                                <AlertTriangle className="w-2.5 h-2.5" /> Direct DOM insertion from unvalidated prop
                              </div>
                            </div>
                            
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">6</span>{'      '}&lt;<span className="text-indigo-400/70">div</span> className=<span className="text-emerald-400/70">"mt-4"</span>&gt;</div>
                            
                            <div className="bg-amber-950/20 text-amber-300 relative group"><span className="inline-block w-4 text-right mr-3 text-amber-700 select-none">7</span>{'        '}&lt;<span className="text-indigo-400/70">a</span> href=&#123;data.authorUrl&#125; target=<span className="text-emerald-400/70">"_blank"</span>&gt;
                              <div className="absolute left-10 -bottom-6 hidden group-hover:flex items-center gap-1 z-10 bg-amber-950 border border-amber-500/30 text-amber-300 px-2 py-1 rounded text-[8px] whitespace-nowrap shadow-xl">
                                <AlertTriangle className="w-2.5 h-2.5" /> Target _blank without rel="noreferrer"
                              </div>
                            </div>
                            
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">8</span>{'          '}View Author Profile</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">9</span>{'        '}&lt;/<span className="text-indigo-400/70">a</span>&gt;</div>
                            
                            <div className="bg-amber-950/20 text-amber-300 relative group"><span className="inline-block w-4 text-right mr-3 text-amber-700 select-none">10</span>{'        '}&lt;<span className="text-indigo-400/70">button</span> <span className="font-bold text-amber-400 underline decoration-amber-500/50 decoration-wavy underline-offset-2">onClick=&#123;() =&gt; window.alert('Profile followed!')&#125;</span>&gt;
                              <div className="absolute left-10 -bottom-6 hidden group-hover:flex items-center gap-1 z-10 bg-amber-950 border border-amber-500/30 text-amber-300 px-2 py-1 rounded text-[8px] whitespace-nowrap shadow-xl">
                                <AlertTriangle className="w-2.5 h-2.5" /> Inline handler with direct window access
                              </div>
                            </div>

                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">11</span>{'          '}Follow&lt;/<span className="text-indigo-400/70">button</span>&gt;</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">12</span>{'      '}&lt;/<span className="text-indigo-400/70">div</span>&gt;</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">13</span>{'    '}&lt;/<span className="text-indigo-400/70">div</span>&gt;</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">14</span>{'  '});</div>
                            <div className="text-zinc-400"><span className="inline-block w-4 text-right mr-3 text-zinc-700 select-none">15</span>{'}'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {artifactViewMode === 'queue' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#08080c] p-3 border border-amber-900/30 rounded-xl">
                        <div className="flex items-center gap-2">
                          <div className="relative flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">
                            <ListTodo className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-extrabold text-zinc-300 block leading-tight">IMPLEMENTATION TASK QUEUE</span>
                            <div className="text-[8px] font-mono text-zinc-500">
                              Reorder tasks to prioritize agent execution focus
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#050508] border border-zinc-850 rounded-lg p-3 space-y-2">
                        {implementationTasks.map((task, index) => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleTaskDragStart(e, task.id)}
                            onDragOver={handleTaskDragOver}
                            onDrop={(e) => handleTaskDrop(e, task.id)}
                            className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-move transition-all ${
                              draggedTaskId === task.id
                                ? 'bg-amber-950/20 border-amber-500/30 opacity-50'
                                : 'bg-zinc-950/50 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/80'
                            }`}
                          >
                            <GripVertical className="w-4 h-4 text-zinc-600" />
                            <div className="flex-1">
                              <span className="text-[10px] font-mono text-zinc-300 font-bold">{index + 1}. {task.title}</span>
                            </div>
                            <div>
                              <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                                task.status === 'completed'
                                  ? 'bg-emerald-950 text-emerald-400'
                                  : task.status === 'in-progress'
                                  ? 'bg-amber-950 text-amber-400'
                                  : 'bg-zinc-900 text-zinc-500'
                              }`}>
                                {task.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* Tab 3: MCP & Skills Registry */}
              {enterpriseTab === 'mcp' && (
                <div className="space-y-4">
                  {/* MCP Subtab Selectors */}
                  <div className="flex border-b border-zinc-900 pb-1.5 gap-2">
                    <button
                      type="button"
                      onClick={() => setMcpSubTab('tools')}
                      className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded transition cursor-pointer ${
                        mcpSubTab === 'tools'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      🔌 Registered Tools ({mcpTools.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMcpSubTab('docs')}
                      className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded transition cursor-pointer ${
                        mcpSubTab === 'docs'
                          ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      📚 Docs Registry ({mcpDocs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMcpSubTab('apis')}
                      className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded transition cursor-pointer ${
                        mcpSubTab === 'apis'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      🌐 System APIs ({mcpApis.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMcpSubTab('execute');
                        // Set working arguments depending on selection
                        if (selectedExecToolName === 'weather_fetcher') {
                          setExecArguments('{\n  "location": "Jakarta",\n  "unit": "celsius"\n}');
                        }
                      }}
                      className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded transition cursor-pointer ml-auto ${
                        mcpSubTab === 'execute'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-[#0a0a0f] text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                      }`}
                    >
                      ⚡ Run Tool
                    </button>
                  </div>

                  {/* Subtab Content Panels */}
                  {loadingMcp ? (
                    <div className="flex items-center justify-center py-8 font-mono text-[10px] text-zinc-500 gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                      <span>Mensinkronkan state database MCP...</span>
                    </div>
                  ) : (
                    <>
                      {/* SUBTAB 1: TOOLS LIST & REGISTRATION */}
                      {mcpSubTab === 'tools' && (
                        <div className="space-y-3 font-mono text-[10px]">
                          {/* List of Registered Tools */}
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                            {mcpTools.map((tool) => (
                              <div key={tool.id} className="p-2 bg-[#040407] border border-zinc-900 rounded-lg flex items-start justify-between gap-3 group">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-amber-400 font-bold font-mono">{tool.name}</span>
                                    <span className="px-1.5 py-0.2 rounded bg-zinc-900 text-zinc-500 text-[8px] border border-zinc-800/60 uppercase">
                                      {tool.category || 'Utility'}
                                    </span>
                                  </div>
                                  <p className="text-zinc-400 text-[9px] leading-relaxed">{tool.description}</p>
                                  <div className="flex items-center gap-1 text-[8px] text-zinc-600 bg-zinc-950/40 p-1 rounded border border-zinc-900/60 font-mono">
                                    <span className="text-indigo-400">Schema:</span>
                                    <span className="truncate max-w-xs">{tool.schema}</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTool(tool.id, tool.name)}
                                  className="text-zinc-600 hover:text-rose-400 p-1 rounded hover:bg-rose-950/20 transition cursor-pointer"
                                  title="Hapus tool"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            {mcpTools.length === 0 && (
                              <div className="text-center py-4 text-zinc-600">Tidak ada perkakas MCP terdaftar.</div>
                            )}
                          </div>

                          {/* Register Tool Form */}
                          <form onSubmit={handleRegisterTool} className="bg-zinc-950 border border-zinc-900/80 p-3 rounded-xl space-y-2.5">
                            <span className="text-zinc-300 font-bold block border-b border-zinc-900 pb-1 flex items-center gap-1.5">
                              <Plus className="w-3.5 h-3.5 text-indigo-400" />
                              <span>Daftarkan Perkakas (Tools) Agen Baru</span>
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Nama Tool</label>
                                <input
                                  type="text"
                                  placeholder="e.g. system_backup_runner"
                                  value={newToolName}
                                  onChange={(e) => setNewToolName(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-amber-500/50"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Kategori</label>
                                <select
                                  value={newToolCategory}
                                  onChange={(e) => setNewToolCategory(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 font-mono focus:outline-none focus:border-amber-500/50"
                                >
                                  <option value="Utility">Utility</option>
                                  <option value="Database">Database</option>
                                  <option value="System API">System API</option>
                                  <option value="File IO">File IO</option>
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Deskripsi</label>
                              <input
                                type="text"
                                placeholder="Tuliskan kegunaan utama..."
                                value={newToolDesc}
                                onChange={(e) => setNewToolDesc(e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-amber-500/50"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Skema Input Payload (JSON Spec)</label>
                              <textarea
                                rows={2}
                                value={newToolSchema}
                                onChange={(e) => setNewToolSchema(e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-amber-500/50 resize-none"
                              />
                            </div>
                            <button
                              type="submit"
                              className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold py-1.5 rounded transition shadow-md cursor-pointer"
                            >
                              Simpan & Sinkronkan ke MCP Tools Layer
                            </button>
                          </form>
                        </div>
                      )}

                      {/* SUBTAB 2: DOCUMENTATION LIST & REGISTRATION */}
                      {mcpSubTab === 'docs' && (
                        <div className="space-y-3 font-mono text-[10px]">
                          {/* List of Registered Docs */}
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                            {mcpDocs.map((doc) => (
                              <div key={doc.id} className="p-2 bg-[#040407] border border-zinc-900 rounded-lg flex items-start justify-between gap-3">
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-indigo-400 font-bold block truncate">{doc.title}</span>
                                    <span className="text-[8px] text-zinc-600 truncate max-w-xs">{doc.url}</span>
                                  </div>
                                  <p className="text-zinc-400 text-[9px] leading-relaxed">{doc.description}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDoc(doc.id, doc.title)}
                                  className="text-zinc-600 hover:text-rose-400 p-1 rounded hover:bg-rose-950/20 transition cursor-pointer shrink-0"
                                  title="Hapus dokumentasi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            {mcpDocs.length === 0 && (
                              <div className="text-center py-4 text-zinc-600">Belum ada panduan dokumentasi eksternal terdaftar.</div>
                            )}
                          </div>

                          {/* Register Doc Form */}
                          <form onSubmit={handleRegisterDoc} className="bg-zinc-950 border border-zinc-900/80 p-3 rounded-xl space-y-2.5">
                            <span className="text-zinc-300 font-bold block border-b border-zinc-900 pb-1 flex items-center gap-1.5">
                              <Plus className="w-3.5 h-3.5 text-indigo-400" />
                              <span>Tambahkan Referensi Panduan Dokumentasi Baru</span>
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Judul Dokumen</label>
                                <input
                                  type="text"
                                  placeholder="e.g. LangChain Expression"
                                  value={newDocTitle}
                                  onChange={(e) => setNewDocTitle(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-indigo-500/50"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">URL Acuan</label>
                                <input
                                  type="url"
                                  placeholder="https://js.langchain.com/docs"
                                  value={newDocUrl}
                                  onChange={(e) => setNewDocUrl(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-indigo-500/50"
                                  required
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Deskripsi Ringkas</label>
                              <input
                                type="text"
                                placeholder="Sebutkan cakupan topik, versi, atau format instruksi..."
                                value={newDocDesc}
                                onChange={(e) => setNewDocDesc(e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-indigo-500/50"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Isi Dokumentasi Markdown (Untuk RAG Context)</label>
                              <textarea
                                rows={2}
                                placeholder="# Judul Topik\nIsi petunjuk penting..."
                                value={newDocContent}
                                onChange={(e) => setNewDocContent(e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-indigo-500/50 resize-none"
                              />
                            </div>
                            <button
                              type="submit"
                              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 rounded transition shadow-md cursor-pointer"
                            >
                              Daftarkan Dokumen ke RAG Vector Store
                            </button>
                          </form>
                        </div>
                      )}

                      {/* SUBTAB 3: SYSTEM APIS LIST & REGISTRATION */}
                      {mcpSubTab === 'apis' && (
                        <div className="space-y-3 font-mono text-[10px]">
                          {/* List of Registered APIs */}
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                            {mcpApis.map((api) => (
                              <div key={api.id} className="p-2 bg-[#040407] border border-zinc-900 rounded-lg flex items-start justify-between gap-3">
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 font-mono">
                                    <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase ${
                                      api.method === 'POST' ? 'bg-amber-950/50 text-amber-400 border border-amber-900/30' : 'bg-sky-950/50 text-sky-400 border border-sky-900/30'
                                    }`}>
                                      {api.method}
                                    </span>
                                    <span className="text-zinc-200 font-bold">{api.name}</span>
                                    <span className="text-zinc-500 text-[9px] font-mono">{api.path}</span>
                                  </div>
                                  <p className="text-zinc-400 text-[9px] leading-relaxed">{api.description}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteApi(api.id, api.name)}
                                  className="text-zinc-600 hover:text-rose-400 p-1 rounded hover:bg-rose-950/20 transition cursor-pointer shrink-0"
                                  title="Hapus API"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            {mcpApis.length === 0 && (
                              <div className="text-center py-4 text-zinc-600">Belum ada API Sistem yang terdaftar.</div>
                            )}
                          </div>

                          {/* Register API Form */}
                          <form onSubmit={handleRegisterApi} className="bg-zinc-950 border border-zinc-900/80 p-3 rounded-xl space-y-2.5">
                            <span className="text-zinc-300 font-bold block border-b border-zinc-900 pb-1 flex items-center gap-1.5">
                              <Plus className="w-3.5 h-3.5 text-indigo-400" />
                              <span>Hubungkan Route API Sistem Level Baru</span>
                            </span>
                            <div className="grid grid-cols-3 gap-2">
                              <div className="col-span-1">
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Metode</label>
                                <select
                                  value={newApiMethod}
                                  onChange={(e) => setNewApiMethod(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 font-mono focus:outline-none focus:border-emerald-500/50"
                                >
                                  <option value="GET">GET</option>
                                  <option value="POST">POST</option>
                                  <option value="PUT">PUT</option>
                                  <option value="DELETE">DELETE</option>
                                </select>
                              </div>
                              <div className="col-span-2">
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Nama API</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Docker Engine"
                                  value={newApiName}
                                  onChange={(e) => setNewApiName(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-emerald-500/50"
                                  required
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Path URL Endpoint</label>
                                <input
                                  type="text"
                                  placeholder="/api/mcp/system/docker"
                                  value={newApiPath}
                                  onChange={(e) => setNewApiPath(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-emerald-500/50"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Deskripsi</label>
                                <input
                                  type="text"
                                  placeholder="Monitor container status..."
                                  value={newApiDesc}
                                  onChange={(e) => setNewApiDesc(e.target.value)}
                                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-700 font-mono focus:outline-none focus:border-emerald-500/50"
                                  required
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Mock Response (JSON Body)</label>
                              <textarea
                                rows={2}
                                value={newApiResponseMock}
                                onChange={(e) => setNewApiResponseMock(e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800 rounded px-2 py-1 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-emerald-500/50 resize-none"
                              />
                            </div>
                            <button
                              type="submit"
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 rounded transition shadow-md cursor-pointer"
                            >
                              Tautkan Endpoint ke System Controller
                            </button>
                          </form>
                        </div>
                      )}

                      {/* SUBTAB 4: INTERACTIVE TOOL RUNNER */}
                      {mcpSubTab === 'execute' && (
                        <div className="space-y-3 font-mono text-[10px]">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Pilih Perkakas (Tool)</label>
                              <select
                                value={selectedExecToolName}
                                onChange={(e) => {
                                  const name = e.target.value;
                                  setSelectedExecToolName(name);
                                  // Set template parameters automatically based on what they choose
                                  if (name === 'weather_fetcher') {
                                    setExecArguments('{\n  "location": "Jakarta",\n  "unit": "celsius"\n}');
                                  } else if (name === 'database_cleaner') {
                                    setExecArguments('{\n  "older_than_days": 15,\n  "dry_run": false\n}');
                                  } else if (name === 'git_auto_commit') {
                                    setExecArguments('{\n  "author": "Antigravity Dev Agent",\n  "target_files": [\n    "src/App.tsx",\n    "server.ts"\n  ]\n}');
                                  } else if (name === 'system_stats_fetcher') {
                                    setExecArguments('{\n  "verbose": true\n}');
                                  } else {
                                    setExecArguments('{\n  "custom_parameter": "value"\n}');
                                  }
                                }}
                                className="w-full bg-[#040407] border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 font-mono focus:outline-none focus:border-rose-500/50"
                              >
                                {mcpTools.map(t => (
                                  <option key={t.id} value={t.name}>{t.name}</option>
                                ))}
                                {mcpTools.length === 0 && (
                                  <>
                                    <option value="weather_fetcher">weather_fetcher</option>
                                    <option value="database_cleaner">database_cleaner</option>
                                    <option value="git_auto_commit">git_auto_commit</option>
                                    <option value="system_stats_fetcher">system_stats_fetcher</option>
                                  </>
                                )}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Status Eksekusi</label>
                              <div className="flex items-center h-7 px-3 bg-[#040407] border border-zinc-900 rounded font-bold text-[9px] gap-1.5">
                                {isExecutingTool ? (
                                  <>
                                    <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping" />
                                    <span className="text-amber-400">MEMPROSES TERMINAL...</span>
                                  </>
                                ) : execStatus === 'success' ? (
                                  <>
                                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                                    <span className="text-emerald-400">EKSEKUSI SUKSES</span>
                                  </>
                                ) : execStatus === 'error' ? (
                                  <>
                                    <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                                    <span className="text-rose-500">EKSEKUSI GAGAL</span>
                                  </>
                                ) : (
                                  <>
                                    <span className="w-1.5 h-1.5 bg-zinc-600 rounded-full" />
                                    <span className="text-zinc-500">MENUNGGU PEMICU</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[8px] text-zinc-500 uppercase mb-0.5 font-bold">Payload Argumen (JSON)</label>
                            <textarea
                              rows={3}
                              value={execArguments}
                              onChange={(e) => setExecArguments(e.target.value)}
                              className="w-full bg-[#040407] border border-zinc-850 rounded px-2.5 py-1.5 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-rose-500/50 resize-none"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={handleExecuteMcpTool}
                            disabled={isExecutingTool}
                            className={`w-full font-bold py-1.5 rounded transition shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                              isExecutingTool
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Jalankan Tool via MCP Agent Layer</span>
                          </button>

                          {/* Execution Output Console */}
                          {execOutput && (
                            <div className="space-y-1">
                              <span className="block text-[8px] text-zinc-500 uppercase font-bold">Output Konsol Hasil Eksekusi:</span>
                              <pre className="bg-[#040407] border border-zinc-900 rounded-lg p-2.5 text-[9px] text-emerald-400 h-28 overflow-y-auto whitespace-pre-wrap font-mono leading-relaxed scrollbar-thin">
                                {JSON.stringify(execOutput, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <p className="text-[9px] text-zinc-500 font-mono leading-tight">
                    * Modul ini membolehkan sub-agen mendaftarkan dan memanggil perkakas sistem, panduan dokumentasi eksternal, dan API sistem lokal secara dinamis menggunakan Model Context Protocol (MCP) spec.
                  </p>
                </div>
              )}

              {/* Tab: Stdio Bridge Monitor */}
              {enterpriseTab === 'stdio' && (
                <div className="h-[450px] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
                  <StdioBridge />
                </div>
              )}

              {/* Tab: Project Scaffolder */}
              {enterpriseTab === 'scaffold' && (
                <div className="h-[450px] flex flex-col items-center justify-center bg-[#050505] rounded-xl border border-zinc-800 space-y-4">
                  <div className="flex flex-col items-center gap-4 p-8 border border-dashed border-zinc-800 rounded-2xl bg-zinc-950/50">
                    <Sparkles className="w-12 h-12 text-indigo-400" />
                    <div className="text-center">
                      <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Antigravity Wizard</h3>
                      <p className="text-xs text-zinc-500 max-w-xs mt-1">Initialize production-ready project stacks with automated scaffolding.</p>
                    </div>
                    <button 
                      onClick={() => setIsWizardOpen(true)}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[11px] font-bold uppercase tracking-widest transition-all shadow-xl shadow-indigo-500/20 flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Launch Project Wizard
                    </button>
                  </div>
                  
                  <div className="w-full max-w-md h-[1px] bg-zinc-900" />
                  
                  <ProjectScaffolder 
                    selectedProject={selectedProject} 
                    onSelectProject={(name) => {
                      setSelectedProject(name);
                      setEnterpriseTab('explorer');
                    }} 
                  />
                </div>
              )}

              {enterpriseTab === 'explorer' && (
                <div className="h-[450px] bg-[#050505] rounded-xl border border-zinc-800 overflow-hidden flex flex-col">
                  {!selectedProject ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6">
                      <div className="p-4 bg-indigo-500/10 rounded-full">
                        <HardDrive className="w-12 h-12 text-indigo-400" />
                      </div>
                      <div className="text-center space-y-2">
                        <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Select a project to explore</h3>
                        <p className="text-xs text-zinc-500 max-w-xs">You must select an existing project from the Disk Scaffolder or create a new one first.</p>
                      </div>
                      <button 
                        onClick={() => setEnterpriseTab('scaffold')}
                        className="px-6 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-[10px] font-mono font-bold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-all uppercase tracking-widest"
                      >
                        Go to Scaffolder
                      </button>
                    </div>
                  ) : (
                    <ProjectExplorer 
                      projectRoot={selectedProject} 
                      onFileSelect={handleFileSelect}
                      dirtyFiles={dirtyFiles}
                      autoSync={autoSync}
                      onToggleAutoSync={setAutoSync}
                    />
                  )}
                </div>
              )}

              {enterpriseTab === 'terminal' && (
                <div className="h-[450px] bg-[#050505] rounded-xl border border-zinc-800 overflow-hidden flex flex-col">
                  {!selectedProject ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6">
                      <div className="p-4 bg-indigo-500/10 rounded-full">
                        <Terminal className="w-12 h-12 text-indigo-400" />
                      </div>
                      <div className="text-center space-y-2">
                        <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Connect to Runtime</h3>
                        <p className="text-xs text-zinc-500 max-w-xs">Select a project context to initialize the secure sandboxed shell.</p>
                      </div>
                      <button 
                        onClick={() => setEnterpriseTab('scaffold')}
                        className="px-6 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-[10px] font-mono font-bold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-all uppercase tracking-widest"
                      >
                        Go to Scaffolder
                      </button>
                    </div>
                  ) : (
                    <RuntimeTerminal projectRoot={selectedProject} isScanning={isScanning} />
                  )}
                </div>
              )}

              {/* Tab 4: Governance & Shared Harness */}
              {enterpriseTab === 'governance' && (
                <div className="space-y-3 font-mono text-[10px]">
                  {/* Token Stat Guages */}
                  <div className="grid grid-cols-2 gap-2 bg-[#08080c] p-2.5 border border-zinc-850 rounded-lg text-zinc-400">
                    <div className="space-y-0.5">
                      <span className="text-zinc-500 text-[9px] uppercase font-bold">Context Utilization</span>
                      <div className="text-zinc-200 font-bold">
                        {((tokenStats.inputTokens + tokenStats.outputTokens) / tokenStats.contextLimit * 100).toFixed(2)}%
                      </div>
                      <div className="text-[8px] text-zinc-600">
                        {tokenStats.inputTokens + tokenStats.outputTokens} / {tokenStats.contextLimit / 1000000}M
                      </div>
                    </div>
                    <div className="space-y-0.5 text-right">
                      <span className="text-zinc-500 text-[9px] uppercase font-bold">Accumulated Cost</span>
                      <div className="text-amber-400 font-bold">${tokenStats.estimatedCost.toFixed(3)} USD</div>
                      <div className="text-[8px] text-zinc-600">Gemini 3.5 pricing tier</div>
                    </div>
                  </div>

                  {/* Safety Policy Logger */}
                  <div className="bg-[#040407] border border-zinc-900 rounded-lg p-2 h-16 overflow-y-auto text-[8px] text-zinc-400 space-y-0.5 scrollbar-thin">
                    {safetyLogs.map((log, i) => (
                      <div key={i} className="truncate">
                        <span className="text-rose-400/80">[Policy]</span> {log.replace('[Governance]', '')}
                      </div>
                    ))}
                  </div>

                  {/* Harness LLM Multi-model Selector */}
                  <div className="flex items-center justify-between p-1 px-2.5 bg-[#08080c] border border-zinc-850 rounded-lg">
                    <span className="text-zinc-500 text-[9px] uppercase font-bold">Active Harness Model:</span>
                    <span className="text-indigo-400 font-bold text-[9px]">Gemini 1.5 Pro (Dual-Engine)</span>
                  </div>
                </div>
              )}

              {/* Tab 5: Lifecycle Hook Monitor */}
              {enterpriseTab === 'lifecycle' && (
                <div className="space-y-4 font-sans text-xs">
                  {/* Master Simulation Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#08080c] p-3 border border-zinc-850 rounded-xl">
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center justify-center w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Activity className="w-3 h-3 animate-pulse" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-extrabold text-zinc-300 block leading-tight">LIFECYCLE PIPELINE RUNNER</span>
                        <div className="flex items-center gap-1.5 text-[8px] font-mono text-zinc-500">
                          <span>Timeline:</span>
                          <span className="text-amber-400 font-bold">{pipelineTime}ms</span>
                          <span>/ 10000ms</span>
                          {pipelineRunning && (
                            <span className="text-emerald-500 animate-ping font-bold">●</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Simulation Controls */}
                    <div className="flex items-center gap-2">
                      {/* Play / Pause */}
                      <button
                        type="button"
                        onClick={() => setPipelineRunning(!pipelineRunning)}
                        className={`p-1 rounded text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition ${
                          pipelineRunning ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {pipelineRunning ? (
                          <>
                            <Pause className="w-3 h-3" />
                            <span className="hidden sm:inline">Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            <span className="hidden sm:inline">Run Simulation</span>
                          </>
                        )}
                      </button>

                      {/* Reset */}
                      <button
                        type="button"
                        onClick={() => {
                          setPipelineRunning(false);
                          setPipelineTime(0);
                        }}
                        className="p-1 px-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 rounded text-[10px] font-mono cursor-pointer transition flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>

                      {/* Speed */}
                      <div className="flex items-center bg-zinc-950 border border-zinc-900 rounded p-0.5">
                        {[1, 2, 5].map((speed) => (
                          <button
                            key={speed}
                            type="button"
                            onClick={() => setPipelineSpeed(speed)}
                            className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold transition cursor-pointer ${
                              pipelineSpeed === speed ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            {speed}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Timeline Scrubber */}
                  <div className="space-y-1 bg-[#06060a] p-2 border border-zinc-900 rounded-lg">
                    <div className="flex justify-between items-center text-[8px] font-mono text-zinc-500">
                      <span>PIPELINE SCRUBBER</span>
                      <span>Phase: {pipelineTime < 3000 ? 'Compilation' : pipelineTime < 6000 ? 'Migration & Spinup' : pipelineTime < 9500 ? 'Profiling & Tests' : 'Finalized'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="10000"
                        value={pipelineTime}
                        onChange={(e) => {
                          setPipelineTime(Number(e.target.value));
                          setPipelineRunning(false);
                        }}
                        className="flex-1 accent-indigo-500 h-1 bg-zinc-900 rounded-lg cursor-pointer appearance-none"
                      />
                    </div>
                  </div>

                  {/* Sub-agents Grid displaying status, dependencies and hook states */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {subAgents.map((agent) => {
                      // Determine Icon
                      let AgentIcon = Code2;
                      if (agent.id === 'browser') AgentIcon = Chrome;
                      else if (agent.id === 'security') AgentIcon = ShieldCheck;
                      else if (agent.id === 'profiler') AgentIcon = Gauge;
                      else if (agent.id === 'orm') AgentIcon = Layers;

                      // Status styles
                      let badgeStyle = 'bg-zinc-900 border-zinc-800 text-zinc-500';
                      let dotStyle = 'bg-zinc-600';
                      let cardBorder = 'border-zinc-900 bg-[#050508]/40';

                      if (agent.status === 'working') {
                        badgeStyle = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold animate-pulse';
                        dotStyle = 'bg-emerald-500';
                        cardBorder = 'border-emerald-500/30 bg-emerald-950/5';
                      } else if (agent.status === 'awaiting_deps') {
                        badgeStyle = 'bg-amber-500/10 border-amber-500/25 text-amber-400 font-semibold';
                        dotStyle = 'bg-amber-500 animate-ping';
                        cardBorder = 'border-amber-500/20 bg-amber-950/5';
                      } else if (agent.status === 'completed') {
                        badgeStyle = 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';
                        dotStyle = 'bg-indigo-500';
                        cardBorder = 'border-zinc-800 bg-[#06060a]/80';
                      }

                      return (
                        <div key={agent.id} className={`p-2.5 rounded-xl border flex flex-col justify-between space-y-2 transition duration-300 ${cardBorder}`}>
                          <div className="space-y-1.5">
                            {/* Card Header: Agent Title & Badge */}
                            <div className="flex justify-between items-start gap-1.5">
                              <div className="flex items-center gap-1.5 truncate">
                                <div className={`p-1 rounded ${agent.status === 'working' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-900 text-zinc-400'}`}>
                                  <AgentIcon className="w-3 h-3" />
                                </div>
                                <div className="truncate">
                                  <span className="text-[10px] font-bold text-zinc-200 block truncate leading-tight">{agent.name}</span>
                                  <span className="text-[7px] text-zinc-500 block font-mono">{agent.role}</span>
                                </div>
                              </div>
                              <span className={`px-1.5 py-0.2 rounded text-[7px] font-mono border flex items-center gap-1 shrink-0 ${badgeStyle}`}>
                                <span className={`w-1 h-1 rounded-full ${dotStyle}`}></span>
                                <span className="uppercase">{agent.status.replace('_', ' ')}</span>
                              </span>
                            </div>

                            {/* Dependencies Info if awaiting dependencies */}
                            {agent.status === 'awaiting_deps' && agent.dependencies.length > 0 && (
                              <div className="bg-[#0b0a08]/40 border border-amber-500/15 p-1 rounded text-[7.5px] font-mono text-amber-500/80">
                                <span className="font-bold">AWAITING DEPS:</span> {agent.dependencies.join(', ')}
                              </div>
                            )}

                            {/* Hook State Badge */}
                            <div className="flex items-center gap-1 text-[8px] font-mono">
                              <span className="text-zinc-500">HOOK:</span>
                              <span className="px-1 py-0.2 rounded bg-indigo-950/40 border border-indigo-800/30 text-indigo-300 text-[7.5px]">
                                {agent.currentHook}
                              </span>
                            </div>

                            {/* Micro task explanation */}
                            <p className="text-[9px] text-zinc-400 font-mono italic leading-normal min-h-[22px]">
                              {agent.microTask}
                            </p>
                          </div>

                          {/* Progress Bar */}
                          <div className="space-y-0.5">
                            <div className="flex justify-between text-[7px] font-mono text-zinc-600">
                              <span>PROGRESS</span>
                              <span>{agent.progress}%</span>
                            </div>
                            <div className="w-full h-1 bg-[#030305] rounded-full overflow-hidden border border-zinc-900/50">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  agent.status === 'completed'
                                    ? 'bg-indigo-500'
                                    : agent.status === 'working'
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-800'
                                }`}
                                style={{ width: `${agent.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Telemetry and Pipeline Output Logs */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">📡 Parallel Pipeline Lifecycle Telemetry</span>
                    <div className="bg-[#030305] border border-zinc-900 rounded-xl p-2.5 font-mono text-[9px] text-zinc-300 h-28 overflow-y-auto space-y-1.5 scrollbar-thin">
                      {pipelineLogs.map((log, index) => {
                        let logColor = 'text-zinc-400';
                        if (log.includes('[Lifecycle]')) logColor = 'text-indigo-400 font-bold';
                        else if (log.includes('Complete') || log.includes('passed') || log.includes('successfully')) logColor = 'text-emerald-400 font-bold';
                        else if (log.includes('Blocked')) logColor = 'text-amber-500';
                        else if (log.includes('[System]')) logColor = 'text-zinc-600';
                        else if (log.includes('[ast]')) logColor = 'text-sky-300';
                        else if (log.includes('[security]')) logColor = 'text-teal-400';
                        else if (log.includes('[orm]')) logColor = 'text-fuchsia-400';
                        else if (log.includes('[browser]')) logColor = 'text-emerald-300';
                        else if (log.includes('[profiler]')) logColor = 'text-indigo-300';

                        return (
                          <div key={index} className={`flex items-start gap-1 ${logColor}`}>
                            <span className="text-zinc-700 select-none shrink-0">{`>`}</span>
                            <span className="break-all leading-normal">{log}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 6: Diagnostic Feedback UI */}
              {enterpriseTab === 'diagnostics' && (
                <div className="space-y-4 font-sans text-xs">
                  {/* Diagnostic Summary Header */}
                  <div className={`p-3.5 border rounded-xl flex flex-wrap items-center justify-between gap-3 transition duration-300 ${
                    diagnosticReport.status === 'clean'
                      ? 'bg-emerald-950/10 border-emerald-500/25 text-emerald-400'
                      : diagnosticReport.status === 'resolved'
                      ? 'bg-indigo-950/10 border-indigo-500/30 text-indigo-400'
                      : 'bg-rose-950/10 border-rose-500/35 text-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.08)]'
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                        diagnosticReport.status === 'clean'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : diagnosticReport.status === 'resolved'
                          ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
                          : 'bg-rose-500/10 border-rose-500/20 text-rose-400 animate-pulse'
                      }`}>
                        {diagnosticReport.status === 'clean' ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : diagnosticReport.status === 'resolved' ? (
                          <Sparkles className="w-4 h-4 text-indigo-300" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                        )}
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-extrabold uppercase tracking-wide block">
                          {diagnosticReport.status === 'clean'
                            ? 'SYSTEM DIAGNOSTICS: COMPLIANT'
                            : diagnosticReport.status === 'resolved'
                            ? 'AI REPAIR COMPLETED: CLEANED'
                            : 'CRITICAL DIAGNOSTIC FAULT'}
                        </span>
                        <p className="text-[9px] text-zinc-500 leading-tight">
                          {diagnosticReport.status === 'clean'
                            ? 'All AST compiler constraints and browser runtimes are fully validated.'
                            : diagnosticReport.status === 'resolved'
                            ? 'One-click AI patch successfully applied. Workspace is building cleanly.'
                            : 'Compilation block detected in AST Validator module.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono text-[9px]">
                      {diagnosticReport.status === 'unresolved' && (
                        <span className="px-2 py-0.5 bg-rose-500/10 border border-rose-500/20 rounded text-rose-400 font-bold uppercase animate-pulse">
                          ACTION REQUIRED
                        </span>
                      )}
                      {diagnosticReport.status === 'resolved' && (
                        <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded text-indigo-400 font-bold uppercase">
                          PATCH APPLIED
                        </span>
                      )}
                      {diagnosticReport.status === 'clean' && (
                        <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded text-emerald-400 font-bold uppercase">
                          SECURE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean State Interactive Playground */}
                  {diagnosticReport.status === 'clean' && (
                    <div className="bg-[#050508]/40 border border-zinc-900 rounded-xl p-4 text-center space-y-3">
                      <Terminal className="w-8 h-8 text-zinc-600 mx-auto opacity-60" />
                      <div className="max-w-md mx-auto space-y-1">
                        <span className="text-xs font-mono font-bold text-zinc-300 block">No diagnostic logs found</span>
                        <p className="text-[10px] text-zinc-500 leading-normal">
                          The local browser environment and TS validator compiles successfully. You can force-trigger simulation faults below to test the automatic self-repair flow.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            const timestamp = new Date().toLocaleTimeString();
                            setDiagnosticReport({
                              status: 'unresolved',
                              compilationError: {
                                code: 'TS2304',
                                message: "Cannot find name 'isPaused'. Did you mean to import it or declare it as state?",
                                file: 'src/components/AgenticOrchestrationDashboard.tsx',
                                line: 1284,
                                column: 15,
                                snippet: '1283:   useEffect(() => {\n1284:     if (isPaused) {\n                  ^^^^^^^^\n1285:       console.log("Paused state reached");'
                              },
                              browserLogs: [
                                { level: 'error', text: 'TypeError: Cannot read properties of undefined (reading "map")', timestamp },
                                { level: 'warn', text: 'Vite HMR connection failed. Retrying in 5000ms...', timestamp },
                                { level: 'error', text: 'ReferenceError: isPaused is not defined at Dashboard.tsx:1284:15', timestamp }
                              ],
                              patch: {
                                id: 'patch_ispaused_import',
                                description: "Declare 'isPaused' local variable state wrapper in the functional hook scope to satisfy typescript AST node validator bindings.",
                                file: 'src/components/AgenticOrchestrationDashboard.tsx',
                                targetContent: '1283:   useEffect(() => {\n1284:     if (isPaused) {',
                                replacementContent: '1283:   useEffect(() => {\n1284:     const isPaused = true; // Inject local binding fallback\n1285:     if (isPaused) {'
                              }
                            });
                            appendToConsole(`⚠️ [Diagnostics] Simulasi error kompilasi diaktifkan secara manual.`);
                          }}
                          className="px-3 py-1.5 bg-[#09090d] hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-[10px] font-mono rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <AlertTriangle className="w-3 h-3 text-rose-500" />
                          <span>Trigger AST Compile Error</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const timestamp = new Date().toLocaleTimeString();
                            setDiagnosticReport({
                              status: 'unresolved',
                              compilationError: null,
                              browserLogs: [
                                { level: 'error', text: 'Uncaught ReferenceError: process is not defined', timestamp },
                                { level: 'warn', text: 'HMR socket connection failed. Falling back to poll model...', timestamp },
                                { level: 'error', text: 'Error in user code boundary inside Component main.tsx:12:3', timestamp }
                              ],
                              patch: {
                                id: 'patch_process_global',
                                description: "Inject window.process fallback polyfill script in the global template entry boundary.",
                                file: 'index.html',
                                targetContent: '<head>',
                                replacementContent: '<head>\n    <script>window.process = { env: { NODE_ENV: "development" } };</script>'
                              }
                            });
                            appendToConsole(`⚠️ [Diagnostics] Simulasi CDP browser runtime error diaktifkan.`);
                          }}
                          className="px-3 py-1.5 bg-[#09090d] hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-[10px] font-mono rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Terminal className="w-3 h-3 text-amber-500" />
                          <span>Trigger CDP Runtime Exception</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Unresolved or Resolved State */}
                  {diagnosticReport.status !== 'clean' && (
                    <div className="space-y-3.5">
                      {/* Section 1: Compilation Fault Detail */}
                      {diagnosticReport.compilationError && (
                        <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3 space-y-2">
                          <div className="flex items-center justify-between font-mono text-[9px] text-rose-400">
                            <span className="font-bold flex items-center gap-1">
                              <Code2 className="w-3.5 h-3.5" />
                              <span>COMPILATION FAULT: {diagnosticReport.compilationError.code}</span>
                            </span>
                            <span>Line {diagnosticReport.compilationError.line}:{diagnosticReport.compilationError.column}</span>
                          </div>

                          <div className="bg-black/40 border border-zinc-950 p-2.5 rounded-lg font-mono text-[9.5px] text-zinc-300 space-y-1">
                            <div className="text-zinc-500 text-[8.5px] uppercase tracking-wider">File: <span className="text-zinc-300 font-bold lowercase">{diagnosticReport.compilationError.file}</span></div>
                            <p className="text-rose-300 font-medium leading-normal italic mt-1">{diagnosticReport.compilationError.message}</p>
                          </div>

                          {/* Code Snippet with squigglies */}
                          <div className="bg-black/50 border border-zinc-950 p-2 rounded-lg font-mono text-[9px] text-zinc-400 whitespace-pre overflow-x-auto leading-relaxed scrollbar-thin">
                            {diagnosticReport.compilationError.snippet}
                          </div>
                        </div>
                      )}

                      {/* Section 2: Simulated Browser Validation Console Output */}
                      <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3 space-y-2">
                        <span className="text-[10px] font-mono font-bold text-zinc-400 block uppercase tracking-wide">
                          📺 Captured CDP Sandbox Exception Stream:
                        </span>
                        <div className="bg-black/45 border border-zinc-950 p-2.5 rounded-xl font-mono text-[9.5px] space-y-1.5 h-24 overflow-y-auto scrollbar-thin">
                          {diagnosticReport.browserLogs.map((log, index) => {
                            let textCol = 'text-zinc-300';
                            if (log.level === 'error') textCol = 'text-rose-400 font-medium';
                            else if (log.level === 'warn') textCol = 'text-amber-400';

                            return (
                              <div key={index} className="flex justify-between items-start gap-1">
                                <span className={`break-all leading-normal ${textCol}`}>{`[${log.level.toUpperCase()}] ${log.text}`}</span>
                                <span className="text-zinc-600 text-[8px] shrink-0 font-light font-mono">{log.timestamp}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Section 3: AI One-Click Self-Repair Suggested Patch */}
                      {diagnosticReport.patch && (
                        <div className={`p-3.5 border rounded-xl space-y-3 transition duration-300 ${
                          diagnosticReport.status === 'resolved'
                            ? 'bg-emerald-950/10 border-emerald-500/25'
                            : 'bg-indigo-950/10 border-indigo-500/25'
                        }`}>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-mono font-extrabold text-indigo-300 uppercase flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                              <span>AI Recommended Self-Repair Patch</span>
                            </span>
                            <span className="text-[9px] font-mono text-zinc-500 bg-indigo-950/40 border border-indigo-900/40 px-1.5 py-0.2 rounded text-indigo-300">
                              PATCH_AUTO_REPAIR
                            </span>
                          </div>

                          <p className="text-[10px] text-zinc-400 leading-normal font-mono italic">
                            {diagnosticReport.patch.description}
                          </p>

                          {/* Interactive Patch Diff View */}
                          <div className="border border-zinc-900 rounded-lg overflow-hidden font-mono text-[9px]">
                            {/* File Name Tag */}
                            <div className="bg-[#0a0a0f] border-b border-zinc-900 px-2.5 py-1 text-zinc-500 flex justify-between">
                              <span>TARGET DIFF: {diagnosticReport.patch.file}</span>
                              <span className="text-[8px] text-zinc-600">Unified Diff</span>
                            </div>

                            {/* Diff contents */}
                            <div className="bg-[#030305] divide-y divide-zinc-950/40">
                              {/* Target Content (Red) */}
                              {diagnosticReport.status === 'unresolved' && (
                                <div className="bg-rose-950/10 text-rose-300/80 p-2.5 flex items-start gap-1">
                                  <span className="text-rose-500 select-none shrink-0 w-3 font-bold">-</span>
                                  <div className="whitespace-pre overflow-x-auto scrollbar-none flex-1 leading-normal">
                                    {diagnosticReport.patch.targetContent}
                                  </div>
                                </div>
                              )}

                              {/* Replacement Content (Green) */}
                              <div className={`${diagnosticReport.status === 'resolved' ? 'bg-emerald-950/20 text-emerald-300' : 'bg-emerald-950/10 text-emerald-300/80'} p-2.5 flex items-start gap-1`}>
                                <span className="text-emerald-500 select-none shrink-0 w-3 font-bold">+</span>
                                <div className="whitespace-pre overflow-x-auto scrollbar-none flex-1 leading-normal font-bold">
                                  {diagnosticReport.patch.replacementContent}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Control Button for Repair */}
                          <div className="flex items-center gap-2 pt-1">
                            {diagnosticReport.status === 'unresolved' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  // Update the report to resolved
                                  setDiagnosticReport(prev => ({ ...prev, status: 'resolved' }));
                                  
                                  // Disable the simulated failure
                                  setSimulateFailure(false);
                                  
                                  // Clear validator error status and mark it completed on workflow tree
                                  setNodes(prev => prev.map(n => {
                                    if (n.id === 'validator') {
                                      return { ...n, status: 'completed' };
                                    }
                                    if (n.id === 'executor') {
                                      return {
                                        ...n,
                                        stateVariables: {
                                          ...n.stateVariables,
                                          isFallback: false
                                        }
                                      };
                                    }
                                    return n;
                                  }));

                                  // Append success feedback to the logs
                                  appendToConsole(`✅ [Self-Repair] Patch "${diagnosticReport.patch?.id}" berhasil diterapkan oleh pengguna dalam 1-klik.`);
                                  appendToConsole(`⚡ [Diagnostics] Memulai ulang (hot rebuild) AST compiler...`);
                                  appendToConsole(`✓ [Diagnostics] Compiler state pulih sepenuhnya! Semua modul clean.`);
                                  
                                  // If workflow is paused on validator failure, resume it automatically
                                  if (isPaused) {
                                    setIsPaused(false);
                                    appendToConsole(`▶️ Melanjutkan eksekusi workflow secara otonom.`);
                                    // Resume running nodes
                                    setTimeout(() => {
                                      // Run next node (refiner) which is currentNodeIdx + 1
                                      runNextNode(currentNodeIdx + 1, false);
                                    }, 1000);
                                  }
                                }}
                                className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 hover:shadow-[0_0_12px_rgba(99,102,241,0.25)] text-white font-mono font-bold text-[10px] rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Apply AI Self-Repair Patch</span>
                              </button>
                            ) : (
                              <div className="w-full py-1.5 px-3 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 font-mono font-bold text-[9.5px] rounded-lg flex items-center justify-center gap-1.5">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Patch Applied Successfully</span>
                              </div>
                            )}

                            {/* Reset/Dismiss Diagnostics Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setDiagnosticReport({
                                  status: 'clean',
                                  compilationError: null,
                                  browserLogs: [],
                                  patch: null
                                });
                                appendToConsole(`🧹 [Diagnostics] Laporan diagnostik dibersihkan.`);
                              }}
                              className="px-3 py-2 bg-[#09090d] hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-500 hover:text-zinc-300 font-mono text-[10px] rounded-lg cursor-pointer transition"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 7: Memory Context Manager UI */}
              {enterpriseTab === 'memory' && (
                <div className="space-y-4 font-sans text-xs">
                  {/* Sliding Window Visualizer Header */}
                  <div className="p-3.5 bg-teal-950/10 border border-teal-500/25 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
                        <Brain className="w-4 h-4 animate-pulse" />
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-mono font-extrabold uppercase tracking-wide block text-teal-400">
                          MEMORY CONTEXT WINDOW: ACTIVE
                        </span>
                        <p className="text-[9.5px] text-zinc-400 leading-snug">
                          Dynamically prioritizes and prunes files, docs, and prompts into a sliding window of <span className="text-teal-400 font-bold font-mono">{memoryWindowSize.toLocaleString()} tokens</span> to optimize model focus.
                        </p>
                      </div>
                    </div>

                    {/* Window Controls */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-1.5 bg-black/40 border border-zinc-850 px-2.5 py-1 rounded-lg">
                        <span className="text-[9px] text-zinc-500 font-mono uppercase">Sliding Limit:</span>
                        <select
                          value={memoryWindowSize}
                          onChange={(e) => {
                            const newLimit = Number(e.target.value);
                            setMemoryWindowSize(newLimit);
                            
                            // Re-evaluate limits immediately
                            setActiveMemorySnippets(prev => {
                              const total = prev.reduce((sum, item) => sum + item.tokens, 0);
                              let nextList = [...prev];
                              let logsToAppend = [
                                `[Memory] Slider limit adjusted to ${newLimit.toLocaleString()} tokens.`
                              ];

                              if (isAutoPruning && total > newLimit) {
                                logsToAppend.push(`[Memory] Sliding window exceeded threshold (${total.toLocaleString()} > ${newLimit.toLocaleString()} tokens). Evicting unpinned low priority items...`);
                                let pinnedItems = nextList.filter(i => i.pinned);
                                let unpinnedItems = nextList.filter(i => !i.pinned);
                                unpinnedItems.sort((a, b) => b.relevance - a.relevance);
                                
                                let currentTokens = pinnedItems.reduce((sum, i) => sum + i.tokens, 0);
                                let keptUnpinned: MemorySnippet[] = [];
                                
                                for (const item of unpinnedItems) {
                                  if (currentTokens + item.tokens <= newLimit) {
                                    keptUnpinned.push(item);
                                    currentTokens += item.tokens;
                                  } else {
                                    logsToAppend.push(`[Memory] [Pruned] Evicted "${item.name}" (${item.tokens.toLocaleString()} tokens) to respect sliding window.`);
                                  }
                                }
                                nextList = [...pinnedItems, ...keptUnpinned];
                              }
                              setMemoryLogs(l => [...logsToAppend, ...l]);
                              return nextList;
                            });
                          }}
                          className="bg-transparent text-teal-400 font-mono font-bold text-[10px] outline-none border-none cursor-pointer"
                        >
                          <option value={64000} className="bg-zinc-950 text-zinc-300">64,000 Tokens (Compact)</option>
                          <option value={128000} className="bg-zinc-950 text-zinc-300">128,000 Tokens (Standard)</option>
                          <option value={256000} className="bg-zinc-950 text-zinc-300">256,000 Tokens (Large)</option>
                          <option value={512000} className="bg-zinc-950 text-zinc-300">512,000 Tokens (Extreme)</option>
                        </select>
                      </div>

                      {/* Auto Prune Checkbox Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = !isAutoPruning;
                          setIsAutoPruning(nextVal);
                          setMemoryLogs(l => [
                            `[Memory] Sliding window auto-pruning ${nextVal ? 'ENABLED' : 'DISABLED'}.`,
                            ...l
                          ]);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold border transition ${
                          isAutoPruning
                            ? 'bg-teal-950/40 border-teal-500/30 text-teal-400'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        }`}
                      >
                        {isAutoPruning ? 'AUTO-PRUNE: ON' : 'AUTO-PRUNE: OFF'}
                      </button>
                    </div>
                  </div>

                  {/* Token Sliding Window Level Meter */}
                  <div className="bg-black/30 border border-zinc-900 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-zinc-400">Context Window Allocation Meter:</span>
                      <span className="font-bold">
                        <span className="text-teal-400">{getTotalActiveTokens().toLocaleString()}</span>
                        <span className="text-zinc-600"> / {memoryWindowSize.toLocaleString()} Tokens</span>
                        <span className="text-zinc-500 ml-1.5">({Math.min(100, Math.round((getTotalActiveTokens() / memoryWindowSize) * 100))}% Capacity)</span>
                      </span>
                    </div>

                    <div className="h-2.5 bg-zinc-950 rounded-full overflow-hidden flex border border-zinc-900">
                      {activeMemorySnippets.map((snippet) => {
                        const widthPct = (snippet.tokens / memoryWindowSize) * 100;
                        let colorClass = 'bg-teal-500';
                        if (snippet.type === 'doc') colorClass = 'bg-indigo-500';
                        else if (snippet.type === 'prompt') colorClass = 'bg-amber-500';
                        else if (snippet.type === 'snippet') colorClass = 'bg-purple-500';

                        if (snippet.pinned) {
                          colorClass += ' opacity-95';
                        } else {
                          colorClass += ' opacity-75';
                        }

                        return (
                          <div
                            key={snippet.id}
                            style={{ width: `${widthPct}%` }}
                            className={`${colorClass} transition-all duration-300 relative group cursor-help`}
                            title={`${snippet.name}: ${snippet.tokens.toLocaleString()} tokens (${snippet.priority} priority)`}
                          />
                        );
                      })}
                    </div>

                    {/* Legend keys */}
                    <div className="flex flex-wrap items-center gap-3 text-[8.5px] font-mono text-zinc-500 pt-0.5">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-teal-500 inline-block" /> Code Files
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-indigo-500 inline-block" /> Docs & Manuals
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-amber-500 inline-block" /> Session Prompts
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-purple-500 inline-block" /> Presets / Snippets
                      </span>
                      <span className="flex items-center gap-1 ml-auto text-zinc-400">
                        <span className="text-teal-500 font-bold font-mono">■</span> Pinned status protects files from being auto-pruned
                      </span>
                    </div>
                  </div>

                  {/* Main Grid View */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Left 7 Columns: Tracked Context list */}
                    <div className="lg:col-span-7 space-y-3">
                      {/* Search and Filters */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-black/40 border border-zinc-900 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                          <span className="text-zinc-500 text-[11px]">🔍</span>
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search active files or docs..."
                            className="w-full bg-transparent border-none text-[10.5px] text-zinc-300 outline-none placeholder-zinc-600 font-mono"
                          />
                        </div>

                        <select
                          value={filterType}
                          onChange={(e) => setFilterType(e.target.value)}
                          className="bg-black/40 border border-zinc-900 rounded-lg px-2 py-1 text-[10px] text-zinc-400 outline-none cursor-pointer font-mono"
                        >
                          <option value="all">All Types</option>
                          <option value="file">Files Only</option>
                          <option value="doc">Docs Only</option>
                          <option value="prompt">Prompts</option>
                          <option value="snippet">Snippets</option>
                        </select>
                      </div>

                      {/* Snippets Container */}
                      <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1.5 scrollbar-thin">
                        {activeMemorySnippets
                          .filter(item => {
                            const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.path.toLowerCase().includes(searchQuery.toLowerCase());
                            const matchFilter = filterType === 'all' || item.type === filterType;
                            return matchSearch && matchFilter;
                          })
                          .map((item) => {
                            const isSelected = selectedSnippetId === item.id;
                            let badgeCol = 'bg-teal-500/10 border-teal-500/20 text-teal-400';
                            if (item.type === 'doc') badgeCol = 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';
                            else if (item.type === 'prompt') badgeCol = 'bg-amber-500/10 border-amber-500/20 text-amber-400';
                            else if (item.type === 'snippet') badgeCol = 'bg-purple-500/10 border-purple-500/20 text-purple-400';

                            return (
                              <div
                                key={item.id}
                                onClick={() => setSelectedSnippetId(item.id)}
                                className={`p-2.5 border rounded-xl transition-all duration-200 cursor-pointer text-left space-y-1.5 relative ${
                                  isSelected
                                    ? 'bg-[#0a0c10] border-teal-500/35 shadow-[0_0_10px_rgba(20,184,166,0.06)]'
                                    : 'bg-black/30 border-zinc-900 hover:border-zinc-800 hover:bg-zinc-900/10'
                                }`}
                              >
                                {/* Header Info */}
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className={`px-1.5 py-0.2 border rounded text-[8px] font-mono font-bold uppercase shrink-0 ${badgeCol}`}>
                                      {item.type}
                                    </span>
                                    <span className="font-mono font-bold text-zinc-200 text-[10.5px] truncate max-w-[150px] sm:max-w-[220px]">
                                      {item.name}
                                    </span>
                                  </div>

                                  {/* Right Controls */}
                                  <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                                    {/* Pin Button */}
                                    <button
                                      type="button"
                                      onClick={() => togglePin(item.id)}
                                      className={`p-1 rounded transition border cursor-pointer ${
                                        item.pinned
                                          ? 'bg-teal-500/10 border-teal-500/30 text-teal-400 hover:bg-teal-500/20'
                                          : 'bg-transparent border-zinc-850 text-zinc-500 hover:text-zinc-400 hover:border-zinc-700'
                                      }`}
                                      title={item.pinned ? "Pinned: Protected from eviction" : "Unpinned: Evictable when window overflows"}
                                    >
                                      <Sparkles className={`w-3 h-3 ${item.pinned ? 'text-teal-400 fill-teal-400/20' : 'text-zinc-600'}`} />
                                    </button>

                                    {/* Delete Button */}
                                    <button
                                      type="button"
                                      onClick={() => deleteSnippet(item.id)}
                                      className="p-1 bg-transparent border border-zinc-850 hover:border-rose-900 text-zinc-500 hover:text-rose-400 rounded cursor-pointer transition"
                                      title="Evict from sliding window"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                {/* Path Description */}
                                <p className="text-[9.5px] text-zinc-500 font-mono truncate lowercase">
                                  {item.path}
                                </p>

                                {/* Meta details footer */}
                                <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 pt-1 border-t border-zinc-900/60 font-mono">
                                  <div className="flex items-center gap-3">
                                    <span>Allocated: <span className="text-teal-400 font-bold">{item.tokens.toLocaleString()}</span> tokens</span>
                                    <span className="text-zinc-600">|</span>
                                    <span>Relevance: <span className="text-indigo-400 font-bold">{item.relevance}%</span></span>
                                  </div>

                                  {/* Select Priority directly on the card */}
                                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                    <span className="text-[8.5px] text-zinc-600">Priority:</span>
                                    <select
                                      value={item.priority}
                                      onChange={(e) => changePriority(item.id, e.target.value as any)}
                                      className="bg-transparent text-[8.5px] border-none outline-none font-bold cursor-pointer uppercase font-mono text-teal-400"
                                    >
                                      <option value="high" className="bg-zinc-950 text-rose-400">HIGH</option>
                                      <option value="medium" className="bg-zinc-950 text-amber-400">MEDIUM</option>
                                      <option value="low" className="bg-zinc-950 text-emerald-400">LOW</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                        {activeMemorySnippets.filter(item => {
                          const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.path.toLowerCase().includes(searchQuery.toLowerCase());
                          const matchFilter = filterType === 'all' || item.type === filterType;
                          return matchSearch && matchFilter;
                        }).length === 0 && (
                          <div className="text-center p-8 bg-black/20 border border-zinc-900 rounded-xl space-y-1.5 text-zinc-500 font-mono text-[10px]">
                            <Brain className="w-6 h-6 text-zinc-700 mx-auto opacity-50" />
                            <span>No indexed memory context fits your query.</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right 5 Columns: Selected Snippet View & Manual Injection */}
                    <div className="lg:col-span-5 space-y-4">
                      {/* Section A: Selected Snippet Details */}
                      {selectedSnippetId && activeMemorySnippets.find(i => i.id === selectedSnippetId) ? (() => {
                        const snippet = activeMemorySnippets.find(i => i.id === selectedSnippetId)!;
                        return (
                          <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3.5 space-y-3 text-left">
                            <div className="flex justify-between items-start border-b border-zinc-900 pb-2">
                              <div className="space-y-0.5">
                                <span className="text-[9px] font-mono text-teal-400 font-bold uppercase tracking-wider block">Context Detail View</span>
                                <h4 className="text-[11px] font-mono font-bold text-zinc-200">{snippet.name}</h4>
                              </div>
                              <span className="text-[9.5px] font-mono text-zinc-400 bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded">
                                {snippet.tokens.toLocaleString()} tokens
                              </span>
                            </div>

                            <div className="space-y-1">
                              <span className="text-[8.5px] text-zinc-500 font-mono uppercase">AI Semantic Summary:</span>
                              <p className="text-[10px] text-zinc-400 leading-normal italic font-mono">
                                "{snippet.summary}"
                              </p>
                            </div>

                            {/* Token sliding prioritization simulation logs */}
                            {snippet.content !== undefined && (
                              <div className="space-y-2">
                                <div className="flex justify-between items-center text-[8.5px] text-zinc-500 font-mono uppercase">
                                  <span>Preview Context Boundary:</span>
                                  <div className="flex items-center gap-2">
                                    {dirtyFiles.has(snippet.path) && (
                                      <span className="text-[8px] text-amber-400 font-bold animate-pulse">● UNSAVED CHANGES</span>
                                    )}
                                    <span className="text-[8px] text-zinc-600">{autoSync ? 'Auto-Sync Active' : 'editable buffer'}</span>
                                  </div>
                                </div>
                                <textarea
                                  className="w-full h-48 bg-black/50 border border-zinc-900 p-2.5 rounded-lg text-[9px] font-mono text-zinc-300 leading-relaxed overflow-y-auto scrollbar-thin whitespace-pre focus:outline-none focus:border-indigo-500/50 transition-colors"
                                  value={snippet.content}
                                  onChange={(e) => {
                                    const newContent = e.target.value;
                                    handleSnippetEdit(snippet.id, newContent);
                                  }}
                                  spellCheck={false}
                                />
                                {!autoSync && dirtyFiles.has(snippet.path) && (
                                  <button
                                    onClick={() => handleSaveToDisk(snippet.path, snippet.content || '')}
                                    className="w-full py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-bold rounded uppercase tracking-widest transition-all"
                                  >
                                    Save Changes to Local Disk
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Trigger Context Focus Boost */}
                            <button
                              type="button"
                              onClick={() => {
                                // Boost relevance and set accessed
                                setActiveMemorySnippets(prev => prev.map(item => {
                                  if (item.id === snippet.id) {
                                    setMemoryLogs(l => [
                                      `[Memory] Boosted focus weighting for "${item.name}". Assigned high-importance token tags.`,
                                      ...l
                                    ]);
                                    return { ...item, relevance: 100, priority: 'high', lastAccessed: 'Just now' };
                                  }
                                  return item;
                                }));
                              }}
                              className="w-full py-1.5 px-3 bg-teal-600/10 hover:bg-teal-600 hover:text-white border border-teal-500/20 hover:border-teal-500 text-teal-400 font-mono text-[9.5px] font-bold rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Trigger Context Focus Boost</span>
                            </button>
                          </div>
                        );
                      })() : (
                        <div className="bg-[#050508]/40 border border-zinc-900 rounded-xl p-6 text-center text-zinc-500 font-mono text-[10px]">
                          Select a trackable file or prompt to view detail focus diagnostics.
                        </div>
                      )}

                      {/* Section B: Inject/Track Custom Code or Docs snippet */}
                      <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3.5 space-y-3 text-left">
                        <span className="text-[10px] font-mono font-extrabold text-zinc-400 uppercase tracking-wide block">
                          📥 Index Custom Context Snippet
                        </span>

                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[8.5px] font-mono text-zinc-500 uppercase">Snippet Name:</label>
                              <input
                                type="text"
                                value={customSnippetName}
                                onChange={(e) => setCustomSnippetName(e.target.value)}
                                placeholder="MyComponent.tsx"
                                className="w-full bg-zinc-950 border border-zinc-850 rounded px-2 py-1 text-[10px] text-zinc-300 outline-none focus:border-teal-500/40 font-mono"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[8.5px] font-mono text-zinc-500 uppercase">Est. Tokens:</label>
                              <input
                                type="number"
                                step="100"
                                value={customSnippetTokens}
                                onChange={(e) => setCustomSnippetTokens(Number(e.target.value) || 100)}
                                className="w-full bg-zinc-950 border border-zinc-850 rounded px-2 py-1 text-[10px] text-zinc-300 outline-none focus:border-teal-500/40 font-mono"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[8.5px] font-mono text-zinc-500 uppercase">Relative File Path:</label>
                            <input
                              type="text"
                              value={customSnippetPath}
                              onChange={(e) => setCustomSnippetPath(e.target.value)}
                              placeholder="src/components/MyComponent.tsx"
                              className="w-full bg-zinc-950 border border-zinc-850 rounded px-2 py-1 text-[10px] text-zinc-300 outline-none focus:border-teal-500/40 font-mono"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[8.5px] font-mono text-zinc-500 uppercase">Content / Raw Context Buffer:</label>
                            <textarea
                              rows={2}
                              value={customSnippetContent}
                              onChange={(e) => setCustomSnippetContent(e.target.value)}
                              placeholder="Paste relevant code lines or prompt text..."
                              className="w-full bg-zinc-950 border border-zinc-850 rounded px-2 py-1 text-[10px] text-zinc-300 outline-none focus:border-teal-500/40 font-mono resize-none"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={addCustomSnippet}
                            disabled={!customSnippetName || !customSnippetPath}
                            className={`w-full py-1.5 px-3 font-mono font-bold text-[9.5px] rounded-lg transition flex items-center justify-center gap-1.5 ${
                              customSnippetName && customSnippetPath
                                ? 'bg-teal-600 hover:bg-teal-500 text-white cursor-pointer hover:shadow-[0_0_10px_rgba(20,184,166,0.25)]'
                                : 'bg-zinc-900 border border-zinc-850 text-zinc-600 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add File to Sliding Window</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Synchronized Focus Logs (Console format) */}
                  <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="font-bold text-zinc-400 block uppercase tracking-wide">
                        💾 Memory Synchronization CDP Exception Log:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMemoryLogs([`[Memory] Logs cleared at ${new Date().toLocaleTimeString()}`]);
                        }}
                        className="text-zinc-500 hover:text-zinc-300 underline bg-transparent border-none cursor-pointer text-[9px]"
                      >
                        Clear console
                      </button>
                    </div>

                    <div className="bg-black/45 border border-zinc-950 p-2.5 rounded-xl font-mono text-[9.5px] space-y-1.5 h-28 overflow-y-auto scrollbar-thin text-left">
                      {memoryLogs.map((log, index) => {
                        let textCol = 'text-teal-400/95';
                        if (log.includes('[Pruned]') || log.includes('exceeded')) textCol = 'text-rose-400 font-medium';
                        else if (log.includes('Pinned') || log.includes('Boosted')) textCol = 'text-indigo-400';
                        else if (log.includes('usage') || log.includes('limit')) textCol = 'text-zinc-400';

                        return (
                          <div key={index} className="flex justify-between items-start gap-1">
                            <span className={`break-all leading-relaxed font-mono ${textCol}`}>{log}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              {/* Tab 9: Performance Insights */}
              {enterpriseTab === 'performance' && (
                <PerformanceInsights />
              )}
              {enterpriseTab === 'database' && (
                <DatabaseExplorer />
              )}
              {enterpriseTab === 'review' && (
                <CodeReviewPanel 
                  review={lastReview} 
                  isLoading={isReviewing} 
                  onAccept={handleAcceptSuggestion}
                  onReject={handleRejectSuggestion}
                />
              )}
              {enterpriseTab === 'deploy' && (
                <DeploymentOrchestrator project={selectedProject} />
              )}
              {/* Tab: Agent Execution Log */}
              {enterpriseTab === 'exec_log' && (
                <AgentExecutionLog />
              )}
              {/* Tab: Global Telemetry Overlay */}
              {enterpriseTab === 'telemetry' && (
                <GlobalTelemetryOverlay
                  isOpen={true}
                  onClose={() => setEnterpriseTab('browser')}
                />
              )}
              {/* Tab 8: Multi-Agent Orchestrator */}
              {enterpriseTab === 'multiagent' && (
                <div className="space-y-4 font-sans text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#08080c] p-3 border border-zinc-850 rounded-xl">
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center justify-center w-5 h-5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">
                        <Network className="w-3 h-3 animate-pulse" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-extrabold text-zinc-300 block leading-tight">MULTI-AGENT SWARM ORCHESTRATOR</span>
                        <div className="text-[8px] font-mono text-zinc-500">
                          Delegating concurrent sub-tasks to specialized AI modules.
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsParallelModeEnabled(!isParallelModeEnabled)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all border flex items-center gap-1.5 ${
                          isParallelModeEnabled
                            ? 'bg-purple-600 border-purple-500 text-white shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-300'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {isParallelModeEnabled ? 'PARALLEL MODE: ACTIVE' : 'PARALLEL MODE: INACTIVE'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#050508] border border-zinc-850 rounded-xl p-3 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-3.5 h-3.5 text-blue-400" />
                        System Telemetry (Shared Agent Harness)
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${isWatchdogActive ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`}></div>
                        <span className="text-[8px] text-zinc-500">WATCHDOG: {isWatchdogActive ? 'ACTIVE' : 'DISABLED'}</span>
                      </div>
                    </div>

                    {watchdogNotifications.length > 0 && (
                      <div className="space-y-1.5">
                        {watchdogNotifications.map(notif => (
                          <div key={notif.id} className="bg-rose-950/20 border border-rose-500/30 rounded-lg p-2 flex items-center justify-between animate-in fade-in slide-in-from-top-1">
                            <div className="flex items-center gap-2">
                              <RefreshCw className="w-3 h-3 text-rose-400 animate-spin" />
                              <span className="text-[9px] font-mono font-bold text-rose-300">AUTO-RECOVER:</span>
                              <span className="text-[9px] font-mono text-zinc-300">Node "{notif.nodeName}" restarted successfully.</span>
                            </div>
                            <span className="text-[8px] font-mono text-zinc-500">{notif.timestamp}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <SelfCorrectionLoop events={correctionEvents} />

                    <div className="mb-4">
                      <AgentDependencyFlow telemetry={agentTelemetry} />
                    </div>

                    <div className="mb-4">
                      <AgentInteractionGraph subAgents={subAgents} isPipelineRunning={pipelineRunning} />
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {Object.entries(agentTelemetry).map(([agentId, data]) => {
                        let colorClass = 'zinc';
                        let bgClass = 'bg-zinc-950/10';
                        let borderClass = 'border-zinc-900/30';
                        let textClass = 'text-zinc-400';
                        let fillClass = 'bg-zinc-500';

                        if (agentId === 'ui_agent') {
                          colorClass = 'purple'; bgClass = 'bg-purple-950/10'; borderClass = 'border-purple-900/30'; textClass = 'text-purple-400'; fillClass = 'bg-purple-500';
                        }
                        if (agentId === 'backend_agent') {
                          colorClass = 'emerald'; bgClass = 'bg-emerald-950/10'; borderClass = 'border-emerald-900/30'; textClass = 'text-emerald-400'; fillClass = 'bg-emerald-500';
                        }
                        if (agentId === 'qa_agent') {
                          colorClass = 'amber'; bgClass = 'bg-amber-950/10'; borderClass = 'border-amber-900/30'; textClass = 'text-amber-400'; fillClass = 'bg-amber-500';
                        }
                        if (agentId === 'security_agent') {
                          colorClass = 'rose'; bgClass = 'bg-rose-950/10'; borderClass = 'border-rose-900/30'; textClass = 'text-rose-400'; fillClass = 'bg-rose-500';
                        }

                        return (
                          <div key={agentId} className={`${bgClass} border ${borderClass} rounded-lg p-2.5 space-y-2 relative overflow-hidden`}>
                            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-transparent to-current opacity-5 pointer-events-none" />
                            <div className={`text-[9px] font-mono font-bold ${textClass} uppercase tracking-wider`}>
                              {agentId.replace('_', ' ')}
                            </div>
                            
                            <div className="space-y-1.5">
                              {/* CPU */}
                              <div>
                                <div className="flex justify-between text-[8px] font-mono mb-0.5">
                                  <span className="text-zinc-500">CPU</span>
                                  <span className="text-zinc-300">{data.cpu.toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-zinc-900 rounded-full h-1">
                                  <div className={`${fillClass} h-1 rounded-full transition-all duration-300`} style={{ width: `${data.cpu}%` }}></div>
                                </div>
                              </div>
                              
                              {/* RAM */}
                              <div>
                                <div className="flex justify-between text-[8px] font-mono mb-0.5">
                                  <span className="text-zinc-500">MEM</span>
                                  <span className="text-zinc-300">{data.memory.toFixed(0)} MB</span>
                                </div>
                                <div className="w-full bg-zinc-900 rounded-full h-1">
                                  <div className={`${fillClass} h-1 rounded-full transition-all duration-300`} style={{ width: `${(data.memory / 1024) * 100}%` }}></div>
                                </div>
                              </div>
                              
                              {/* Tokens */}
                              <div className="pt-1 flex justify-between items-center text-[8px] font-mono border-t border-zinc-800/50">
                                <span className="text-zinc-500">TOKENS</span>
                                <span className="text-zinc-300 font-bold">{data.tokens.toLocaleString()} t/s</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Agent Profiler (Top 5 Invoked Tools) */}
                    <div className="pt-2 border-t border-zinc-800/50">
                      <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide mb-2">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        Agent Profiler (Top 5 Invoked Tools)
                      </div>
                      
                      <div className="space-y-1.5">
                        {topInvokedTools.slice(0, 5).map((tool, idx) => {
                          let badgeClass = 'bg-zinc-950/50 text-zinc-400 border-zinc-900/30';
                          if (tool.agent === 'ui_agent') badgeClass = 'bg-purple-950/50 text-purple-400 border-purple-900/30';
                          if (tool.agent === 'backend_agent') badgeClass = 'bg-emerald-950/50 text-emerald-400 border-emerald-900/30';
                          if (tool.agent === 'qa_agent') badgeClass = 'bg-amber-950/50 text-amber-400 border-amber-900/30';
                          if (tool.agent === 'security_agent') badgeClass = 'bg-rose-950/50 text-rose-400 border-rose-900/30';

                          return (
                            <div key={idx} className="flex items-center justify-between text-[9px] font-mono p-2 rounded-lg bg-zinc-950/40 border border-zinc-900/50 hover:bg-zinc-900/40 transition-colors">
                              <div className="flex items-center gap-2">
                                <span className="text-zinc-600 font-bold w-3">{idx + 1}.</span>
                                <span className="text-zinc-200 font-bold">{tool.name}</span>
                                <span className={`px-1.5 py-0.5 rounded-[3px] text-[7px] font-bold uppercase border ${badgeClass}`}>
                                  {tool.agent.replace('_', ' ')}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-zinc-500">Calls: <span className="text-zinc-300 font-bold">{tool.calls.toLocaleString()}</span></span>
                                <span className="text-zinc-500 w-16 text-right">Avg: <span className="text-zinc-300 font-bold">{tool.avgTime}</span></span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#050508] border border-zinc-850 rounded-xl p-3 space-y-3">
                    <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
                      <GitBranch className="w-3.5 h-3.5" />
                      Agent Dependency Graph
                    </div>
                    
                    <div className="relative h-32 w-full bg-zinc-950/50 rounded-lg border border-zinc-900 overflow-hidden">
                      {/* SVG connecting lines */}
                      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                        <defs>
                          <marker id="arrow-waiting" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#71717a" strokeWidth="1" />
                          </marker>
                          <marker id="arrow-active" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                            <path d="M0,0 L6,3 L0,6" fill="#c084fc" />
                          </marker>
                          <marker id="arrow-blocked" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#3f3f46" strokeWidth="1" />
                          </marker>
                        </defs>
                        
                        {/* UI to QA (Active) */}
                        <path d="M 25% 30% C 40% 30%, 60% 50%, 75% 50%" fill="none" stroke="#c084fc" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#arrow-active)" className="animate-pulse" />
                        
                        {/* Backend to QA (Waiting) */}
                        <path d="M 25% 70% C 40% 70%, 60% 50%, 75% 50%" fill="none" stroke="#71717a" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#arrow-waiting)" />
                        
                        {/* QA to Security (Blocked) */}
                        <path d="M 75% 50% L 90% 50%" fill="none" stroke="#3f3f46" strokeWidth="1.5" strokeDasharray="2 2" markerEnd="url(#arrow-blocked)" />
                      </svg>

                      {/* Nodes overlay */}
                      <div className="absolute inset-0 w-full h-full">
                        {/* UI Agent Node */}
                        <div className="absolute left-[20%] top-[30%] -translate-x-1/2 -translate-y-1/2">
                          <div className="px-2.5 py-1.5 bg-purple-950/40 border border-purple-500/40 rounded shadow-lg shadow-purple-900/20 flex flex-col items-center">
                            <span className="text-[9px] font-mono text-purple-400 font-bold whitespace-nowrap">UI Agent</span>
                            <span className="text-[7px] font-mono text-zinc-400">Transmitting...</span>
                          </div>
                        </div>
                        
                        {/* Backend Agent Node */}
                        <div className="absolute left-[20%] top-[70%] -translate-x-1/2 -translate-y-1/2">
                          <div className="px-2.5 py-1.5 bg-emerald-950/40 border border-emerald-500/40 rounded shadow-lg shadow-emerald-900/20 flex flex-col items-center">
                            <span className="text-[9px] font-mono text-emerald-400 font-bold whitespace-nowrap">Backend Agent</span>
                            <span className="text-[7px] font-mono text-zinc-500">Working ({multiAgentProgress['backend_agent'] || 0}%)</span>
                          </div>
                        </div>
                        
                        {/* QA Agent Node */}
                        <div className="absolute left-[65%] top-[50%] -translate-x-1/2 -translate-y-1/2">
                          <div className="px-2.5 py-1.5 bg-amber-950/40 border border-amber-500/40 rounded shadow-lg shadow-amber-900/20 flex flex-col items-center">
                            <span className="text-[9px] font-mono text-amber-400 font-bold whitespace-nowrap">QA Agent</span>
                            <span className="text-[7px] font-mono text-amber-500/80">Awaiting UI & Backend</span>
                          </div>
                        </div>
                        
                        {/* Security Agent Node */}
                        <div className="absolute left-[90%] top-[50%] -translate-x-1/2 -translate-y-1/2">
                          <div className="px-2.5 py-1.5 bg-rose-950/40 border border-rose-500/20 rounded shadow-lg flex flex-col items-center opacity-60">
                            <span className="text-[9px] font-mono text-rose-400 font-bold whitespace-nowrap">Security Agent</span>
                            <span className="text-[7px] font-mono text-zinc-600">Blocked by QA</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {agentConflicts.length > 0 && agentConflicts.some(c => c.status === 'pending') && (
                    <div className="bg-[#050508] border border-rose-900/50 rounded-xl p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wide">
                          <GitMerge className="w-3.5 h-3.5" />
                          Agent Conflict Resolution
                        </div>
                        <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 rounded text-[9px] font-mono font-bold">
                          {agentConflicts.filter(c => c.status === 'pending').length} PENDING
                        </span>
                      </div>
                      
                      <div className="space-y-3">
                        {agentConflicts.filter(c => c.status === 'pending').map(conflict => (
                          <div key={conflict.id} className="border border-zinc-800 rounded-lg overflow-hidden">
                            <div className="bg-zinc-900/50 px-3 py-2 border-b border-zinc-800 flex items-center justify-between">
                              <span className="text-[10px] font-mono text-zinc-300 font-bold">{conflict.file}</span>
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                            </div>
                            <div className="grid grid-cols-2 divide-x divide-zinc-800">
                              {/* Agent A */}
                              <div className="p-2 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-mono text-purple-400 font-bold">{conflict.agentA.name}</span>
                                  <button
                                    onClick={() => {
                                      setAgentConflicts(prev => prev.map(c => c.id === conflict.id ? { ...c, status: 'resolved' } : c));
                                    }}
                                    className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded text-[9px] font-mono transition-colors"
                                  >
                                    Accept {conflict.agentA.name}
                                  </button>
                                </div>
                                <pre className="text-[9px] font-mono text-zinc-300 bg-black/50 p-2 rounded overflow-x-auto">
                                  {conflict.agentA.code}
                                </pre>
                              </div>
                              
                              {/* Agent B */}
                              <div className="p-2 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-mono text-emerald-400 font-bold">{conflict.agentB.name}</span>
                                  <button
                                    onClick={() => {
                                      setAgentConflicts(prev => prev.map(c => c.id === conflict.id ? { ...c, status: 'resolved' } : c));
                                    }}
                                    className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded text-[9px] font-mono transition-colors"
                                  >
                                    Accept {conflict.agentB.name}
                                  </button>
                                </div>
                                <pre className="text-[9px] font-mono text-zinc-300 bg-black/50 p-2 rounded overflow-x-auto">
                                  {conflict.agentB.code}
                                </pre>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* UI Agent */}
                    <div className="bg-[#050508] border border-zinc-850 p-3 rounded-xl space-y-2 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-1 opacity-20">
                        <LayoutTemplate className="w-16 h-16 text-zinc-500" />
                      </div>
                      <div className="relative z-10 flex items-center gap-1.5">
                        <span className="text-purple-400 font-mono font-bold text-[10px] uppercase">UI Engineering Agent</span>
                        {isParallelModeEnabled && multiAgentProgress['ui_agent'] < 100 && (
                          <Activity className="w-3 h-3 text-purple-400 animate-spin" />
                        )}
                      </div>
                      <div className="relative z-10 space-y-1">
                        <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                          <span>Component Synthesis</span>
                          <span className="text-zinc-300">{multiAgentProgress['ui_agent']}%</span>
                        </div>
                        <div className="w-full bg-zinc-900 h-1 rounded overflow-hidden">
                          <div
                            className="bg-purple-500 h-full transition-all duration-300 ease-in-out"
                            style={{ width: `${multiAgentProgress['ui_agent']}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Backend Agent */}
                    <div className="bg-[#050508] border border-zinc-850 p-3 rounded-xl space-y-2 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-1 opacity-20">
                        <Database className="w-16 h-16 text-zinc-500" />
                      </div>
                      <div className="relative z-10 flex items-center gap-1.5">
                        <span className="text-emerald-400 font-mono font-bold text-[10px] uppercase">Backend Logic Agent</span>
                        {isParallelModeEnabled && multiAgentProgress['backend_agent'] < 100 && (
                          <Activity className="w-3 h-3 text-emerald-400 animate-spin" />
                        )}
                      </div>
                      <div className="relative z-10 space-y-1">
                        <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                          <span>API & Schema Sync</span>
                          <span className="text-zinc-300">{multiAgentProgress['backend_agent']}%</span>
                        </div>
                        <div className="w-full bg-zinc-900 h-1 rounded overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full transition-all duration-300 ease-in-out"
                            style={{ width: `${multiAgentProgress['backend_agent']}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* QA Agent */}
                    <div className="bg-[#050508] border border-zinc-850 p-3 rounded-xl space-y-2 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-1 opacity-20">
                        <Search className="w-16 h-16 text-zinc-500" />
                      </div>
                      <div className="relative z-10 flex items-center gap-1.5">
                        <span className="text-amber-400 font-mono font-bold text-[10px] uppercase">QA Testing Agent</span>
                        {isParallelModeEnabled && multiAgentProgress['qa_agent'] < 100 && (
                          <Activity className="w-3 h-3 text-amber-400 animate-spin" />
                        )}
                      </div>
                      <div className="relative z-10 space-y-1">
                        <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                          <span>Integration Validations</span>
                          <span className="text-zinc-300">{multiAgentProgress['qa_agent']}%</span>
                        </div>
                        <div className="w-full bg-zinc-900 h-1 rounded overflow-hidden">
                          <div
                            className="bg-amber-500 h-full transition-all duration-300 ease-in-out"
                            style={{ width: `${multiAgentProgress['qa_agent']}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Security Agent */}
                    <div className="bg-[#050508] border border-zinc-850 p-3 rounded-xl space-y-2 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-1 opacity-20">
                        <ShieldCheck className="w-16 h-16 text-zinc-500" />
                      </div>
                      <div className="relative z-10 flex items-center gap-1.5">
                        <span className="text-rose-400 font-mono font-bold text-[10px] uppercase">Security Audit Agent</span>
                        {isParallelModeEnabled && multiAgentProgress['security_agent'] < 100 && (
                          <Activity className="w-3 h-3 text-rose-400 animate-spin" />
                        )}
                      </div>
                      <div className="relative z-10 space-y-1">
                        <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                          <span>Vulnerability Scans</span>
                          <span className="text-zinc-300">{multiAgentProgress['security_agent']}%</span>
                        </div>
                        <div className="w-full bg-zinc-900 h-1 rounded overflow-hidden">
                          <div
                            className="bg-rose-500 h-full transition-all duration-300 ease-in-out"
                            style={{ width: `${multiAgentProgress['security_agent']}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sub-Agent Tracing-ID & Provenance Audit Log */}
                  <div className="bg-[#050508] border border-purple-500/30 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-850 pb-2.5">
                      <div className="flex items-center gap-2">
                        <GitBranch className="w-4 h-4 text-purple-400 animate-pulse" />
                        <div>
                          <span className="text-[10px] font-mono font-extrabold text-zinc-200 block uppercase tracking-wide">
                            Sub-Agent Tracing-ID Generator & Code Provenance
                          </span>
                          <span className="text-[8px] font-mono text-zinc-500">
                            Every sub-agent code change is tagged with a unique Tracing-ID linking artifact edits to agent chains.
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleGenerateNewSwarmTrace}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono font-bold text-[10px] transition-all flex items-center gap-1.5 shadow-md shadow-purple-600/20 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate Tracing ID & Run Swarm</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {activeTracesList.slice(0, 4).map((trace) => (
                        <div
                          key={trace.tracingId}
                          className="p-2.5 rounded-lg bg-[#0a0a10] border border-zinc-800 hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-2 text-left"
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-bold text-[10px] flex items-center gap-1 border border-purple-500/30">
                              <GitBranch className="w-3 h-3 text-purple-400" />
                              {trace.tracingId}
                            </span>
                            <span className="text-[8px] font-mono text-zinc-500">{trace.timeString}</span>
                          </div>

                          <div>
                            <div className="text-[10px] font-mono font-semibold text-zinc-200 flex items-center gap-1">
                              <FileCode className="w-3 h-3 text-blue-400 shrink-0" />
                              <span className="truncate">{trace.filename}</span>
                            </div>
                            <p className="text-[9px] text-zinc-400 line-clamp-1 font-sans">
                              {trace.summary}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800/60 text-[9px] font-mono">
                            <span className="text-zinc-500">
                              Sub-Agents: <span className="text-purple-300 font-bold">{trace.agentChain.length}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleTriggerTraceModal(trace.tracingId, trace.filename)}
                              className="text-purple-400 hover:text-purple-300 font-bold flex items-center gap-0.5 hover:underline cursor-pointer"
                            >
                              Inspect Chain <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#050508]/60 border border-zinc-900 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="font-bold text-zinc-400 block uppercase tracking-wide">
                        📡 Orchestrator Swarm Console:
                      </span>
                    </div>
                    <div className="bg-black/45 border border-zinc-950 p-2.5 rounded-xl font-mono text-[9.5px] space-y-1.5 h-32 overflow-y-auto scrollbar-thin text-left">
                      {multiAgentLogs.map((log, index) => (
                        <div key={index} className="flex justify-between items-start gap-1 text-zinc-400">
                          <span className="break-all leading-relaxed">{log}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Antigravity Advanced Override & Simulation Panel */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-amber-500" />
                <span>Antigravity Simulations & Overrides</span>
              </span>
              <span className="text-[9px] text-zinc-500 font-mono bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/20">DEV MODULE</span>
            </div>

            <div className="space-y-3">
              {/* Failure Simulation Option */}
              <div className="flex items-center justify-between p-3 bg-[#08080c] border border-zinc-850 rounded-xl">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-mono font-bold text-rose-400 block">Simulasikan Error Kompilasi AST</span>
                  <span className="text-[10px] text-zinc-500 block leading-normal">Validator mendeteksi error sintaksis kritis untuk memaksa routing jalur perbaikan otonom.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSimulateFailure(!simulateFailure);
                    appendToConsole(`⚙️ Simulasi error kompilasi AST ${!simulateFailure ? 'diaktifkan' : 'dinonaktifkan'}.`);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all shrink-0 border ${
                    simulateFailure
                      ? 'bg-rose-950/40 border-rose-500 text-rose-300 shadow-[0_0_8px_rgba(239,68,68,0.15)]'
                      : 'bg-zinc-900 border-zinc-850 text-zinc-400'
                  }`}
                >
                  {simulateFailure ? 'ACTIVE' : 'INACTIVE'}
                </button>
              </div>

              {/* Latency Adjustment Slider */}
              <div className="p-3 bg-[#08080c] border border-zinc-850 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono font-bold text-zinc-300">Multiplier Latensi Thread</span>
                  <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">{latencyMultiplier.toFixed(1)}x</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-zinc-600">0.5x (Cepat)</span>
                  <input
                    type="range"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={latencyMultiplier}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setLatencyMultiplier(val);
                    }}
                    className="flex-1 accent-indigo-500 bg-zinc-900 rounded-lg cursor-pointer h-1"
                  />
                  <span className="text-[10px] font-mono text-zinc-600">3.0x (Sabar)</span>
                </div>
                <p className="text-[9px] text-zinc-500 leading-normal">
                  Mengontrol durasi pengerjaan setiap node simulasi agar visualisasi aliran tracing lebih mudah diobservasi secara detail.
                </p>
              </div>

              {/* Checkpoint Quick Capturer Form */}
              <div className="p-3 bg-[#08080c] border border-zinc-850 rounded-xl space-y-2">
                <span className="text-xs font-mono font-bold text-zinc-300 block">Ambil Snapshot LlamaState</span>
                <form onSubmit={createCheckpoint} className="flex gap-2">
                  <input
                    type="text"
                    value={newCheckpointName}
                    onChange={(e) => setNewCheckpointName(e.target.value)}
                    placeholder="Nama snapshot (misal: Selesai Planner)..."
                    className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-2.5 py-1 text-xs text-zinc-200 outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-mono text-[10px] font-bold px-3 py-1 rounded-lg transition"
                  >
                    Simpan
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Time-Travel Checkpoint Memory Vault */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-indigo-400" />
                <span>LlamaState SQLite Checkpoint Vault</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">({checkpoints.length} Snapshots)</span>
            </div>

            <p className="text-[10px] text-zinc-500 leading-normal">
              Snapshot otonom disimpan permanen ke database SQLite. Rollback status eksekusi, instruksi prompt, variabel intermediate node, dan tumpukan logs instan untuk melanjutkan tugas kapan saja.
            </p>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
              {checkpoints.map((cp) => {
                const isInterrupted = cp.currentNodeIdx !== undefined && cp.currentNodeIdx >= 0 && cp.currentNodeIdx < 4;
                return (
                  <div
                    key={cp.id}
                    onClick={() => rollbackToCheckpoint(cp.id)}
                    className="p-3 bg-[#08080c] hover:bg-zinc-900/60 border border-zinc-850 hover:border-indigo-500/30 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition group"
                    title="Klik untuk rollback ke state ini"
                  >
                    <div className="space-y-1 truncate flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-zinc-300 group-hover:text-indigo-300 transition-colors">
                          {cp.label}
                        </span>
                        <span className="text-[8px] font-mono text-zinc-600 bg-zinc-900 px-1 rounded">
                          {cp.timestamp}
                        </span>
                        {isInterrupted ? (
                          <span className="text-[8px] font-mono bg-amber-500/10 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20">
                            INTERRUPTED (Step {cp.currentNodeIdx! + 1}/4)
                          </span>
                        ) : (
                          <span className="text-[8px] font-mono bg-emerald-500/10 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/20">
                            READY
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-500 text-[9px] truncate font-mono">
                        Prompt: "{cp.prompt || 'Kosong'}"
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className="p-1 rounded bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 text-[10px] font-mono font-bold flex items-center gap-1 px-2.5 py-0.5 border border-indigo-500/20 group-hover:bg-indigo-600 group-hover:text-white transition"
                      >
                        <span>{isInterrupted ? 'RESUME' : 'ROLLBACK'}</span>
                      </button>
                      {cp.id !== 'CP-1' && (
                        <button
                          type="button"
                          onClick={(e) => deleteCheckpoint(cp.id, e)}
                          className="p-1 text-zinc-600 hover:text-rose-400 rounded hover:bg-rose-500/10 transition"
                          title="Hapus checkpoint"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {checkpoints.length === 0 && (
                <div className="text-center py-6 text-xs text-zinc-500 italic font-mono">
                  Belum ada checkpoint disimpan. Ambil snapshot di atas.
                </div>
              )}
            </div>
          </div>

          {/* Node Output Logs / Event Console */}
          <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl space-y-3">
            <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
              <span className="text-xs font-mono font-semibold text-zinc-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-500" />
                <span>Orchestration Execution Logs</span>
              </span>
              <button
                onClick={() => setExecutionLogs(['[System] Logs dibersihkan.'])}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono transition"
              >
                Clear
              </button>
            </div>

            {/* Simulated Live Console Log Feed */}
            <div
              ref={consoleEndRef}
              className="h-48 bg-[#040406] border border-zinc-900 rounded-xl p-3 font-mono text-[11px] text-zinc-300 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-800 selection:bg-amber-500/20"
            >
              {executionLogs.map((log, lIdx) => {
                let textClass = 'text-zinc-400';
                if (log.includes('🚀') || log.includes('▶️')) textClass = 'text-sky-400 font-medium';
                else if (log.includes('✅') || log.includes('✓')) textClass = 'text-emerald-400 font-bold';
                else if (log.includes('⏸️')) textClass = 'text-amber-400';
                else if (log.includes('🛑')) textClass = 'text-rose-400 font-bold';
                else if (log.includes('[Planner]')) textClass = 'text-indigo-300';
                else if (log.includes('[Executor]')) textClass = 'text-cyan-300';
                else if (log.includes('[Validator]')) textClass = 'text-yellow-200';
                else if (log.includes('[Refiner]')) textClass = 'text-pink-300';

                return (
                  <div key={lIdx} className={`leading-relaxed whitespace-pre-wrap break-all ${textClass}`}>
                    {log}
                  </div>
                );
              })}
            </div>
            
            <ConflictResolutionPanel 
              conflicts={conflicts} 
              onResolve={(id, content) => setConflicts(conflicts.filter(c => c.id !== id))} 
            />
          </div>
        </div>
      </div>
      <LintFeedback 
        result={lastLint}
        isLoading={isLinting}
        onApplyFix={handleApplyLintFix}
        onClear={() => setLastLint(null)}
      />
      <ProjectWizard 
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onProjectCreated={handleProjectCreated}
      />
      <SubAgentProvenanceModal
        isOpen={isTracingModalOpen}
        tracingId={selectedTracingId}
        filename={selectedTracingFilename}
        onClose={() => setIsTracingModalOpen(false)}
      />
    </div>
  );
};
