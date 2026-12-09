import React, { useState, useRef, useEffect, useMemo } from 'react';

import { AgenticInsightPanel } from './AgenticInsightPanel';
import { AgenticMemoryMap } from './AgenticMemoryMap';
import { ReasoningChainVisualizer } from './ReasoningChainVisualizer';
import { ReasoningDepthGauge } from './ReasoningDepthGauge';
import { ContextRelevanceTuner } from './ContextRelevanceTuner';
import { AgenticLogicOptimizer } from './AgenticLogicOptimizer';
import { AgenticLogicDeepDiveModal } from './AgenticLogicDeepDiveModal';
import { AgenticHeuristicDebugger } from './AgenticHeuristicDebugger';
import { Network, Sliders, Terminal, Flame, Lightbulb, ArrowRight } from 'lucide-react';

import ReactMarkdown from 'react-markdown';
import { ChatMessage, AIProvider, GroundingSource, CodeArtifact } from '../types';
import { detectFilename } from '../utils/filenameDetector';
import { AgentThoughtSandboxLoader } from './AgentThoughtSandboxLoader';
import { AgenticExecutionTrace } from './AgenticExecutionTrace';
import { SessionSparklineWidget } from './SessionMetricsVisualization';
import { ChatMilestoneTrackerInline } from './ProjectTaskTracker';
import { AISuggestionEngineBar } from './AISuggestionEngineBar';
import { AISuggestionItem, fetchAISuggestions, generateContextualFallbackSuggestions } from '../utils/aiSuggestionEngine';
import { AISuggestionRefactorAgent } from './AISuggestionRefactorAgent';
import { ProjectMilestone } from '../types';
import {
  Send,
  Image as ImageIcon,
  Bot,
  User,
  Sparkles,
  Volume2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Code2,
  Copy,
  Check,
  RefreshCw,
  X,
  Cpu,
  Brain,
  FileCode,
  Play,
  Clock,
  Zap,
  Gauge,
  Activity,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Target,
  Compass,
  Globe,
  Database,
  GitFork,
  Share2,
  Users,
  Wand2,
  GitBranch,
  Layers,
  UserCheck,
  Package,
  Server,
  Workflow,
  Paintbrush,
  Library,
  TestTube,
} from 'lucide-react';

const stopWords = new Set([
  'dan', 'atau', 'yang', 'untuk', 'di', 'ke', 'dari', 'ini', 'itu', 'dengan', 'pada', 
  'adalah', 'yaitu', 'kok', 'kan', 'tapi', 'saja', 'sih', 'dong', 'ya', 'nih', 'lah', 
  'sudah', 'belum', 'masih', 'akan', 'telah', 'maka', 'jika', 'karena', 'seperti', 
  'seharusnya', 'ternyata', 'oalah', 'saya', 'kamu', 'dia', 'mereka', 'kita', 'kami',
  'buat', 'bikin', 'tambah', 'ubah', 'hapus', 'edit', 'perbaiki', 'bisa', 'tidak', 
  'bukan', 'ada', 'sangat', 'sekali', 'lebih', 'kurang', 'terlalu', 'paling', 'coba',
  'ganti', 'tolong', 'gimana', 'bagaimana', 'selalu', 'selesai', 'ingin', 'mau',
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'to', 'in', 'on', 'at', 
  'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through', 'during', 
  'before', 'after', 'above', 'below', 'up', 'down', 'from', 'of', 'off', 'over', 
  'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 
  'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 
  's', 't', 'can', 'will', 'just', 'don', 'should', 'now', 'd', 'll', 'm', 'o', 're', 
  've', 'y', 'ain', 'aren', 'couldn', 'didn', 'doesn', 'hadn', 'hasn', 'haven', 'isn', 
  'ma', 'mightn', 'mustn', 'needn', 'shan', 'shouldn', 'wasn', 'weren', 'won', 'wouldn'
]);


interface MessageMetricsOverlayProps {
  latencyMs?: number;
  tokensUsage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  contentLength?: number;
}

const MessageMetricsOverlay: React.FC<MessageMetricsOverlayProps> = ({
  latencyMs,
  tokensUsage,
  contentLength = 0,
}) => {
  const completionTokens = tokensUsage?.completionTokens ?? Math.max(1, Math.round(contentLength / 4));
  const promptTokens = tokensUsage?.promptTokens ?? Math.max(15, Math.round(contentLength / 8));
  const totalTokens = tokensUsage?.totalTokens ?? (promptTokens + completionTokens);

  const formattedLatency = latencyMs !== undefined
    ? latencyMs >= 1000
      ? `${(latencyMs / 1000).toFixed(2)}s`
      : `${latencyMs}ms`
    : null;

  const tokSpeed = latencyMs && completionTokens && latencyMs > 0
    ? (completionTokens / (latencyMs / 1000)).toFixed(1)
    : null;

  return (
    <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0c0c14] border border-indigo-900/40 text-[10px] font-mono text-zinc-300 shadow-sm backdrop-blur-xs select-none">
      {formattedLatency && (
        <div className="flex items-center gap-1 text-emerald-400 font-medium" title="Latency / Response Time">
          <Clock className="w-3 h-3 text-emerald-400 shrink-0" />
          <span>{formattedLatency}</span>
        </div>
      )}

      {formattedLatency && <span className="text-zinc-700">•</span>}

      <div className="flex items-center gap-1.5" title="Token Usage Statistics">
        <Zap className="w-3 h-3 text-amber-400 shrink-0" />
        <div className="flex items-center gap-1">
          <span className="text-zinc-400">
            In: <strong className="text-zinc-200 font-semibold">{promptTokens}</strong>
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">
            Out: <strong className="text-zinc-200 font-semibold">{completionTokens}</strong>
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-indigo-300 font-medium">
            Total: <strong className="text-indigo-200 font-semibold">{totalTokens}</strong> tok
          </span>
        </div>
      </div>

      {tokSpeed && (
        <>
          <span className="text-zinc-700">•</span>
          <div className="flex items-center gap-1 text-sky-400 font-medium" title="Generation Speed">
            <Gauge className="w-3 h-3 shrink-0" />
            <span>{tokSpeed} t/s</span>
          </div>
        </>
      )}
    </div>
  );
};

interface CodeBlockItemProps {
  lang: string;
  codeText: string;
  onOpenArtifact: (artifact: CodeArtifact) => void;
  onCopy: (id: string, text: string) => void;
}

const CodeBlockItem: React.FC<CodeBlockItemProps> = ({
  lang,
  codeText,
  onOpenArtifact,
  onCopy,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const linesCount = codeText.split('\n').length;
  const isLargeCode = linesCount > 3;

  const detectedFilename = detectFilename(codeText, lang);
  const ext = detectedFilename.split('.').pop() || lang || 'tsx';

  const artifactObj: CodeArtifact = {
    id: `art_${detectedFilename.replace(/[^a-zA-Z0-9_]/g, '_')}_${Date.now()}`,
    filename: detectedFilename,
    language: lang,
    code: codeText,
  };

  const handleCopy = () => {
    onCopy(detectedFilename + '_' + Date.now(), codeText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-2xl overflow-hidden border border-indigo-500/30 bg-[#0a0a10] font-sans text-xs shadow-lg shadow-indigo-950/20">
      {/* Compact Artifact Banner in Chat */}
      <div className="p-3 bg-gradient-to-r from-indigo-950/40 via-zinc-900 to-zinc-950 flex flex-wrap items-center justify-between gap-3 border-b border-indigo-900/30">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400">
            <FileCode className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-100 font-mono text-xs">{detectedFilename}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-950 text-indigo-300 border border-indigo-800/50">
                .{ext}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
              {linesCount} baris kode • Tampil di Preview Panel
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs flex items-center gap-1.5 transition-colors font-mono"
            title="Salin Kode"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isCopied ? 'Tersalin' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenArtifact(artifactObj)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-2 shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current text-indigo-100" />
            <span>Buka di Preview Panel</span>
          </button>
        </div>
      </div>

      {/* Optional Raw Code Expander */}
      {isLargeCode && (
        <div className="px-3 py-1.5 bg-[#060608] border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-indigo-300 transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-indigo-400" /> : <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />}
            <span>{isExpanded ? 'Sembunyikan Kode Mentah di Chat' : 'Tampilkan Kode Mentah di Chat'}</span>
          </button>
          <span className="text-[10px] text-zinc-500">{isExpanded ? 'Full Code View' : 'Collapsed in Chat'}</span>
        </div>
      )}

      {/* Raw Code Content (Only if expanded or if short code) */}
      {(isExpanded || !isLargeCode) && (
        <pre className="p-4 overflow-x-auto text-zinc-200 leading-relaxed font-mono text-xs bg-[#050508] border-t border-zinc-800/80 max-h-96">
          <code>{codeText}</code>
        </pre>
      )}
    </div>
  );
};

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  onSendMessage: (content: string, imageAttachment?: string) => Promise<void>;
  isLoading: boolean;
  provider: AIProvider;
  model: string;
  onOpenArtifact: (artifact: CodeArtifact) => void;
  onPlayTTS?: (text: string) => Promise<void>;
  onUpdateMessageReaction?: (messageId: string, reaction?: 'upvote' | 'downvote' | null, bookmarked?: boolean) => void;
  draftVariationsEnabled: boolean;
  onToggleDraftVariations: () => void;
  onSelectVariation: (messageId: string, variationIndex: number) => void;
  onOpenMetricsModal?: () => void;
  onOpenTaskTracker?: () => void;
  onOpenDeepResearch?: () => void;
  onOpenKnowledgeBase?: () => void;
  onOpenAgentTopology?: () => void;
  onOpenPromptChainEditor?: () => void;
  onOpenPromptTemplateEngine?: () => void;
  onOpenRolePlayPersonas?: () => void;
  onOpenAssetBundler?: () => void;
  onOpenApiIntegration?: () => void;
  onOpenCiCdPipeline?: () => void;
  onOpenTailwindLinter?: () => void;
  onOpenComponentRegistry?: () => void;
  onOpenUnitTestGenerator?: () => void;
  onOpenBatchRefactor?: () => void;
  onOpenCollabShare?: () => void;
  collabUsersCount?: number;
  isCollabActive?: boolean;
  collabToken?: string | null;
  googleSearchEnabled?: boolean;
  onToggleGoogleSearch?: () => void;
  milestones?: ProjectMilestone[];
  onToggleSubTask?: (milestoneId: string, subTaskId: string) => void;
  geminiApiKey?: string;
  onOpenTaskSuggesterModal?: () => void;
  onAddSubTaskToTracker?: (item: AISuggestionItem) => void;
  artifacts?: CodeArtifact[];
  onUpdateArtifact?: (filename: string, code: string, explanation: string, isCommit?: boolean) => void;
  agenticThrottlingEnabled?: boolean;
  predictiveBranchingEnabled?: boolean;
  onTypingChange?: (isTyping: boolean) => void;
  onOpenSettings?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  onSendMessage,
  isLoading,
  provider,
  model,
  onOpenArtifact,
  onPlayTTS,
  onUpdateMessageReaction,
  draftVariationsEnabled,
  onToggleDraftVariations,
  onSelectVariation,
  onOpenSettings,
  onOpenMetricsModal,
  onOpenTaskTracker,
  onOpenDeepResearch,
  onOpenKnowledgeBase,
  onOpenAgentTopology,
  onOpenPromptChainEditor,
  onOpenPromptTemplateEngine,
  onOpenRolePlayPersonas,
  onOpenAssetBundler,
  onOpenApiIntegration,
  onOpenCiCdPipeline,
  onOpenTailwindLinter,
  onOpenComponentRegistry,
  onOpenUnitTestGenerator,
  onOpenBatchRefactor,
  onOpenCollabShare,
  collabUsersCount = 0,
  isCollabActive = false,
  collabToken = null,
  googleSearchEnabled = false,
  onToggleGoogleSearch,
  milestones = [],
  onToggleSubTask,
  geminiApiKey,
  onOpenTaskSuggesterModal,
  onAddSubTaskToTracker,
  artifacts = [],
  onUpdateArtifact,
  agenticThrottlingEnabled = true,
  predictiveBranchingEnabled = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestionItem[]>(() => generateContextualFallbackSuggestions(messages));
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState<boolean>(false);
  const [isRefactorAgentOpen, setIsRefactorAgentOpen] = useState(false);
  const [activeRefactorSuggestion, setActiveRefactorSuggestion] = useState<AISuggestionItem | null>(null);
  const [isTypingLocal, setIsTypingLocal] = useState(false);

  const [isInsightExpanded, setIsInsightExpanded] = useState(false);
  const [showMemoryMap, setShowMemoryMap] = useState(false);
  const [activeAgenticPanel, setActiveAgenticPanel] = useState<'none' | 'prompt_opt' | 'logic_optimizer' | 'depth_gauge' | 'insight_log' | 'reasoning_chain' | 'context_tuner' | 'memory_map'>('none');

  const [showReasoningChain, setShowReasoningChain] = useState(false);
  const [showContextTuner, setShowContextTuner] = useState(false);
  const [isDeepDiveOpen, setIsDeepDiveOpen] = useState(false);

  useEffect(() => {
    console.log('[DEBUG ChatWorkspace] Messages prop changed, new count:', messages.length);
  }, [messages]);
  const [isHeuristicDebuggerOpen, setIsHeuristicDebuggerOpen] = useState(false);
  const [showPromptOptimizationSuggestion, setShowPromptOptimizationSuggestion] = useState(true);


  // Mock data for the visualization
  const [insightLogs] = useState([
    { id: '1', timestamp: Date.now() - 10000, tool: 'Code Contextizer', reason: 'Analyzing dependency graph for recent file edits', status: 'completed' as const },
    { id: '2', timestamp: Date.now() - 5000, tool: 'Security Scanner', reason: 'Scanning new imports for known vulnerabilities', status: 'completed' as const },
    { id: '3', timestamp: Date.now() - 2000, tool: 'Heuristic Tuning', reason: 'Adjusting context window based on aggressiveness setting', status: 'completed' as const },
    { id: '4', timestamp: Date.now(), tool: 'Predictive Branching', reason: 'Monitoring architectural divergence', status: 'running' as const }
  ]);

  const [memoryNodes] = useState([
    { id: 'n1', type: 'code' as const, label: 'ChatWorkspace.tsx', relevance: 0.9 },
    { id: 'n2', type: 'code' as const, label: 'ArtifactViewer.tsx', relevance: 0.7 },
    { id: 'n3', type: 'prompt' as const, label: 'Refactor Request', relevance: 0.8 },
    { id: 'n4', type: 'artifact' as const, label: 'Previous Build', relevance: 0.4 },
    { id: 'n5', type: 'context' as const, label: 'User Preferences', relevance: 0.6 }
  ]);

  const [memoryLinks] = useState([
    { source: 'n1', target: 'n3', weight: 0.8 },
    { source: 'n2', target: 'n3', weight: 0.6 },
    { source: 'n4', target: 'n2', weight: 0.5 },
    { source: 'n5', target: 'n3', weight: 0.4 },
    { source: 'n1', target: 'n2', weight: 0.7 }
  ]);


  // Typing detection logic
  useEffect(() => {
    if (!inputText) {
      setIsTypingLocal(false);
      return;
    }
    
    setIsTypingLocal(true);

    const typingTimer = setTimeout(() => {
      setIsTypingLocal(false);
    }, 1500);

    return () => clearTimeout(typingTimer);
  }, [inputText]);

  useEffect(() => {
    if (isLoading || (agenticThrottlingEnabled && isTypingLocal)) {
      if (isLoading) setAiSuggestions([]);
      return;
    }

    let isMounted = true;
    const loadSuggestions = async () => {
      try {
        const results = await fetchAISuggestions(messages, artifacts, geminiApiKey);
        if (isMounted && results && results.length > 0) {
          setAiSuggestions(results);
        }
      } catch (e) {
        if (isMounted) {
          setAiSuggestions(generateContextualFallbackSuggestions(messages));
        }
      }
    };

    // If throttling is enabled, increase debounce delay to avoid interrupting initial pauses
    const debounceTime = agenticThrottlingEnabled ? 1200 : 500;
    const timer = setTimeout(loadSuggestions, debounceTime);
    
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isLoading, messages.length, geminiApiKey, artifacts, agenticThrottlingEnabled, isTypingLocal]);

  const handleRefreshSuggestions = async () => {
    setIsRefreshingSuggestions(true);
    try {
      const results = await fetchAISuggestions(messages, artifacts, geminiApiKey);
      if (results && results.length > 0) {
        setAiSuggestions(results);
      } else {
        setAiSuggestions(generateContextualFallbackSuggestions(messages));
      }
    } catch (err) {
      setAiSuggestions(generateContextualFallbackSuggestions(messages));
    } finally {
      setIsRefreshingSuggestions(false);
    }
  }; 
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingTTS, setPlayingTTS] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    e?.stopPropagation();

    console.log('[ChatWorkspace.tsx:handleSubmit] Submission pipeline triggered. Current state:', {
      inputText: inputText ? `"${inputText}"` : 'empty',
      hasImagePreview: !!imagePreview,
      isLoading,
      eventType: e?.type || 'direct'
    });

    if ((!inputText.trim() && !imagePreview) || isLoading) {
      console.warn('[ChatWorkspace.tsx:handleSubmit] Submission cancelled early:', {
        reason: isLoading ? 'loading_in_progress' : 'empty_content'
      });
      return;
    }

    const textToSend = inputText;
    const imgToSend = imagePreview || undefined;

    // Reset input fields IMMEDIATELY for zero latency response feeling
    console.log('[ChatWorkspace.tsx:handleSubmit] Resetting input fields immediately...');
    setInputText('');
    setImagePreview(null);

    console.log('[ChatWorkspace.tsx:handleSubmit] Attempting to invoke onSendMessage with:', {
      textLength: textToSend.length,
      hasImage: !!imgToSend
    });

    try {
      // Call onSendMessage with the saved input content and await the update
      await onSendMessage(textToSend, imgToSend);
      console.log('[ChatWorkspace.tsx:handleSubmit] onSendMessage successfully completed.');
    } catch (sendError) {
      console.error('[ChatWorkspace.tsx:handleSubmit] Error during onSendMessage invocation:', {
        error: sendError,
        message: sendError instanceof Error ? sendError.message : 'Unknown error',
        stack: sendError instanceof Error ? sendError.stack : 'No stack',
      });
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleThinking = (msgId: string) => {
    setExpandedThinking((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Extract code artifacts from markdown text
  const extractArtifactsFromText = (text: string): CodeArtifact[] => {
    if (!text) return [];
    const artifacts: CodeArtifact[] = [];
    const codeBlockRegex = /```([a-zA-Z0-9_+#-]+)?\n([\s\S]*?)```/g;
    let match;
    let count = 1;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      const lang = (match[1] || 'plaintext').trim();
      let code = (match[2] || '').trim();
      code = code.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();

      if (!code) continue;

      const ext =
        lang === 'tsx' || lang === 'jsx' ? 'tsx' :
        lang === 'javascript' || lang === 'js' ? 'js' :
        lang === 'html' ? 'html' :
        lang === 'css' ? 'css' :
        lang === 'python' || lang === 'py' ? 'py' :
        lang === 'json' ? 'json' : 'txt';

      artifacts.push({
        id: `art_${count}_${Date.now()}`,
        filename: `Component_${count}.${ext}`,
        language: lang,
        code,
      });
      count++;
    }

    return artifacts;
  };


  const handleTTS = async (msgId: string, text: string) => {
    if (!onPlayTTS) return;
    setPlayingTTS(msgId);
    await onPlayTTS(text);
    setPlayingTTS(null);
  };

  const renderedMessagesFeed = useMemo(() => {
    console.log('[DEBUG ChatWorkspace] Recomputing renderedMessagesFeed, messages count:', messages.length);
    return messages.map((msg, idx) => {
      const isUser = msg.role === 'user';
      const artifacts = !isUser ? extractArtifactsFromText(msg.content) : [];

      return (
        <div
          key={msg.id}
          className={`flex gap-6 max-w-4xl mx-auto ${
            isUser ? 'flex-row' : 'flex-row'
          }`}
        >
          {/* Avatar */}
          <div
            className={`flex-shrink-0 w-8 h-8 rounded border flex items-center justify-center text-xs font-bold ${
              isUser
                ? 'bg-zinc-800 border-zinc-700 text-zinc-300'
                : 'bg-indigo-600/20 border-indigo-500/50 text-indigo-400'
            }`}
          >
            {isUser ? 'U' : 'AG'}
          </div>

          {/* Message Body */}
          <div className="space-y-3 flex-1 min-w-0">
            {/* Sender Header */}
            <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono uppercase tracking-wide">
              <span>{isUser ? 'USER QUERY' : `${msg.provider || provider} • RESPONSE`}</span>
              <span>•</span>
              <span className="text-zinc-600">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              {msg.role === 'assistant' && (msg.latencyMs !== undefined || msg.tokensUsage) && (
                <>
                  <span className="text-zinc-700 mx-1">|</span>
                  <MessageMetricsOverlay 
                    latencyMs={msg.latencyMs} 
                    tokensUsage={msg.tokensUsage}
                    contentLength={msg.content.length}
                  />
                </>
              )}
            </div>

            {/* Artifact Cards Pre-Render */}
            {!isUser && artifacts.length > 0 && (
              <div className="flex flex-col gap-3 mb-4">
                {artifacts.map((art, aIdx) => (
                  <div 
                    key={`art-card-${aIdx}`}
                    onClick={() => onOpenArtifact(art)}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 hover:border-indigo-500/50 transition-all cursor-pointer shadow-sm hover:shadow-indigo-500/10"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform">
                        <Code2 className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <div className="text-xs font-bold font-mono text-zinc-200 group-hover:text-indigo-300 transition-colors">
                          {art.filename}
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center gap-2">
                          <span>{art.code.split('\n').length} lines</span>
                          <span>•</span>
                          <span className="uppercase text-indigo-400/80 font-mono tracking-wider">code</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 sm:mt-0 flex items-center gap-2 text-[10px] font-mono text-zinc-400 font-bold uppercase tracking-wider">
                      {predictiveBranchingEnabled && msg.executionTrace?.some(t => t.thought.toLowerCase().includes('refactor') || t.thought.toLowerCase().includes('architecture')) && (
                        <div 
                          className="flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mr-2 hover:bg-emerald-500/20 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Logic to create branch
                            if (onUpdateArtifact) {
                               // Assuming we pass the current code but signal it's a branch
                               // The user asked to *suggest* creating a branch.
                               alert('Branch suggestion accepted. Creating new artifact branch...');
                               onUpdateArtifact(art.filename, art.code, 'Auto-branched for architectural refactor', true);
                            }
                          }}
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>Branch Suggested</span>
                        </div>
                      )}
                      <span className="group-hover:text-indigo-400 transition-colors">View Artifact</span>
                      <ExternalLink className="w-3.5 h-3.5 group-hover:text-indigo-400 transition-colors" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Agentic Trace Logs Pre-Render */}
            {msg.executionTrace && msg.executionTrace.length > 0 && (
              <div className="mb-4">
                <AgenticExecutionTrace steps={msg.executionTrace} />
              </div>
            )}

            {/* Text Content */}
            <div className={`prose prose-invert max-w-none text-sm leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800 prose-a:text-indigo-400 hover:prose-a:text-indigo-300 prose-headings:font-serif ${isUser ? 'text-zinc-300 font-medium text-[15px]' : 'text-zinc-300'}`}>
              {msg.role === 'assistant' && msg.groundingUrls && msg.groundingUrls.length > 0 ? (
                <div className="mb-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-400 uppercase tracking-wider mb-2">
                    <Globe className="w-3 h-3" />
                    <span>Google Search Grounding Data:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {msg.groundingUrls.map((q, i) => (
                      <span key={i} className="px-2 py-1 rounded-md bg-cyan-950/30 border border-cyan-900/50 text-cyan-300 text-[10px]">{q.title}</span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* We only render the text content, extracting out the <sempatin_artifact> blocks */}
              <ReactMarkdown
                components={{
                  p({ node, children, ...props }: any) {
                    return <div className="mb-4 last:mb-0" {...props}>{children}</div>;
                  },
                  pre({ node, children, ...props }: any) {
                    return <div className="my-4" {...props}>{children}</div>;
                  },
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '');
                    const isArtifact = className?.includes('language-sempatin_artifact');
                    
                    // Don't render artifact blocks as raw code
                    if (isArtifact) return null;

                    return !inline ? (
                      <CodeBlockItem 
                        lang={match?.[1] || 'text'} 
                        codeText={String(children).replace(/\n$/, '')} 
                        onOpenArtifact={onOpenArtifact}
                        onCopy={(id, text) => {
                          if (navigator.clipboard?.writeText) {
                            navigator.clipboard.writeText(text).catch((err) => console.warn('Clipboard write failed:', err));
                          } else {
                            console.warn('Clipboard API not available');
                          }
                          setCopiedId(id);
                          setTimeout(() => setCopiedId(null), 2000);
                        }}
                      />
                    ) : (
                      <code className="bg-zinc-800 text-indigo-300 px-1.5 py-0.5 rounded text-[13px] font-mono" {...props}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {(msg.content || '').replace(/```sempatin_artifact[\s\S]*?```/g, '')}
              </ReactMarkdown>

              {/* Custom action card for errors / quota exceeded */}
              {(msg.status === 'error' || (msg.content || '').includes('Gagal Memproses Pesan') || (msg.content || '').includes('resource_exhausted')) && (
                <div className="mt-4 p-4 rounded-xl bg-red-950/20 border border-red-500/20 flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                      <Sliders className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-red-200">Solusi Instan untuk Masalah Batasan Kuota (API Quota Limit)</span>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        API Key bawaan gratis terkadang mencapai batasan frekuensi harian atau per menit dari Google Cloud. Anda dapat mengatasinya dengan menggunakan API Key pribadi Anda secara gratis atau beralih ke model lokal (offline).
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mt-1">
                    {onOpenSettings && (
                      <button
                        onClick={onOpenSettings}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold font-mono uppercase tracking-wide flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/10"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Ganti / Masukkan API Key Kustom</span>
                      </button>
                    )}
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      referrerPolicy="no-referrer"
                      className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-bold font-mono uppercase tracking-wide flex items-center gap-1.5 transition-all"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Dapatkan API Key Gemini Gratis</span>
                    </a>
                  </div>
                </div>
              )}
              
              {/* Action Bar for AI Messages */}
              {!isUser && (
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-zinc-800/60">
                  <button
                    onClick={() => {
                      if (navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(msg.content).catch((err) => console.warn('Clipboard write failed:', err));
                      } else {
                        console.warn('Clipboard API not available');
                      }
                    }}
                    className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-zinc-500 hover:text-indigo-400 transition-colors uppercase tracking-wider"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </button>

                  {onPlayTTS && (
                    <>
                      <div className="w-px h-3 bg-zinc-800"></div>
                      <button
                        onClick={async () => {
                          setPlayingTTS(msg.id);
                          await onPlayTTS(msg.content);
                          setPlayingTTS(null);
                        }}
                        disabled={playingTTS !== null && playingTTS !== msg.id}
                        className="flex items-center gap-1 hover:text-zinc-300 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Volume2 className={`w-3 h-3 ${playingTTS === msg.id ? 'animate-pulse text-indigo-400' : ''}`} />
                        <span>{playingTTS === msg.id ? 'Playing...' : 'Audio TTS'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    });
  }, [messages, provider, model, playingTTS, onPlayTTS, onOpenArtifact]);

  return (
    <div className="flex-1 h-full flex flex-col bg-[#050505] text-[#e0e0e0] overflow-hidden relative font-sans">
      {/* Workspace Sub-header Info */}
      <div className="h-10 px-4 sm:px-6 border-b border-zinc-800/60 bg-[#0a0a0a]/80 flex items-center justify-between text-xs text-zinc-400">
        <div className="flex items-center gap-3">
          {/* Redundant Nexus model pill removed as requested */}
        </div>

        <div className="flex items-center gap-3">
          {onOpenTaskTracker && (
            <button
              onClick={onOpenTaskTracker}
              className="px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-800/60 hover:bg-emerald-900/60 text-[10px] font-mono text-emerald-300 font-bold transition-all flex items-center gap-1.5 shrink-0"
              title="Buka Project Task Tracker"
            >
              <Target className="w-3 h-3 text-emerald-400" />
              <span>Milestones ({milestones.length})</span>
            </button>
          )}

          {onOpenDeepResearch && (
            <button
              onClick={onOpenDeepResearch}
              className="px-2.5 py-1 rounded-full bg-cyan-950/50 border border-cyan-800/60 hover:bg-cyan-900/60 text-[10px] font-mono text-cyan-300 font-bold transition-all flex items-center gap-1.5 shrink-0"
              title="Jalankan Google Search Grounded Deep Research Agent"
            >
              <Compass className="w-3 h-3 text-cyan-400" />
              <span>Deep Research</span>
            </button>
          )}

          <SessionSparklineWidget
            messages={messages}
            provider={provider}
            model={model}
            onOpenFullAnalytics={onOpenMetricsModal}
          />

          <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-500 hidden md:flex">
            <span>MULTIMODAL: <strong className="text-indigo-400 font-normal">ACTIVE</strong></span>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scrollbar-thin scrollbar-thumb-zinc-800">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto p-6 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-xl shadow-indigo-500/20">
              <span className="font-serif italic text-2xl font-bold">A</span>
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl italic tracking-tight text-white">
                Antigravity AI Nexus
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
                Multi-model AI architecture powered by Gemini 3.6, Ollama Local AI, and zero-knowledge data privacy.
              </p>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full pt-4 text-left">
              {[
                { title: 'Explain Zero-Knowledge Proofs', prompt: 'Explain the concept of zero-knowledge proofs and their implications for local AI data privacy.' },
                { title: 'Build React Data Table', prompt: 'Create a clean, responsive React data table component with Tailwind CSS.' },
                { title: 'Local Llama 3 Infrastructure', prompt: 'Analyze performance metrics and latency of running Llama 3 70b locally via Ollama.' },
                { title: 'DeepSeek R1 Thinking Chain', prompt: 'Analyze the mathematical foundations of deep reasoning in large language models.' },
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => onSendMessage(item.prompt)}
                  className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 hover:border-indigo-500/40 hover:bg-zinc-900/60 transition-all text-xs space-y-1.5 group"
                >
                  <div className="font-bold text-xs uppercase tracking-wider text-indigo-400 group-hover:text-indigo-300">
                    {item.title}
                  </div>
                  <div className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{item.prompt}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {milestones.length > 0 && milestones[0] && (
              <div className="max-w-4xl mx-auto mb-6">
                <ChatMilestoneTrackerInline
                  milestone={milestones[0]}
                  onToggleSubTask={(mId, stId) => onToggleSubTask?.(mId, stId)}
                  onOpenFullTracker={onOpenTaskTracker}
                  onOpenArtifact={(filename) => {
                    const arts = extractArtifactsFromText(messages.map(m => m.content).join('\n'));
                    const match = arts.find(a => a.filename === filename);
                    if (match) onOpenArtifact(match);
                  }}
                />
              </div>
            )}

            {renderedMessagesFeed}

          </>
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="space-y-4 py-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <AgentThoughtSandboxLoader provider={provider} model={model} />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Glassmorphism Input Bar */}
      <footer className="p-6 md:p-8 bg-[#050505]">
        {/* AI Suggestion Engine: Contextually Relevant Next-Step Action Buttons */}
        <AISuggestionEngineBar
          suggestions={aiSuggestions}
          isLoading={isLoading}
          isRefreshing={isRefreshingSuggestions}
          onSelectSuggestion={(prompt) => {
            onSendMessage(prompt);
          }}
          onRefreshSuggestions={handleRefreshSuggestions}
          onAddSubTaskToTracker={onAddSubTaskToTracker}
          onOpenTaskSuggesterModal={onOpenTaskSuggesterModal}
          onOpenRefactorAgent={(item) => {
            setActiveRefactorSuggestion(item);
            setIsRefactorAgentOpen(true);
          }}
        />

        {/* Specialized Refactoring Agent Modal */}
        <AISuggestionRefactorAgent
          isOpen={isRefactorAgentOpen}
          onClose={() => setIsRefactorAgentOpen(false)}
          artifacts={artifacts}
          onUpdateArtifact={onUpdateArtifact || (() => {})}
          geminiApiKey={geminiApiKey}
          initialSuggestion={activeRefactorSuggestion}
        />

        {/* Agentic Logic Deep-Dive Modal */}
        <AgenticLogicDeepDiveModal
          isOpen={isDeepDiveOpen}
          onClose={() => setIsDeepDiveOpen(false)}
        />

        {/* Agentic Heuristic Debugger Modal */}
        <AgenticHeuristicDebugger
          isOpen={isHeuristicDebuggerOpen}
          onClose={() => setIsHeuristicDebuggerOpen(false)}
        />

        <div className="max-w-4xl mx-auto relative">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur opacity-20 pointer-events-none"></div>
          
          {/* Unified Slim Ribbon Toolbar */}
          <div className="p-1.5 px-3 rounded-xl bg-[#090910]/95 border border-zinc-800/80 backdrop-blur-md shadow-lg flex items-center justify-between gap-2 text-xs font-mono mb-3">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-zinc-400 shrink-0 pr-1.5 border-r border-zinc-800">
                <Brain className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Agentic Intelligence:</span>
              </div>

              {/* Pill 1: Logic Optimizer */}
              <button
                type="button"
                onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'logic_optimizer' ? 'none' : 'logic_optimizer')}
                className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                  activeAgenticPanel === 'logic_optimizer'
                    ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50 font-bold shadow-sm shadow-indigo-500/20'
                    : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <Brain className="w-2.5 h-2.5 text-indigo-400" />
                <span>Logic Optimizer</span>
                <span className="px-1 py-0.2 rounded text-[8px] bg-indigo-500/20 text-indigo-300">
                  {artifacts.length || 4}
                </span>
              </button>

              {/* Pill 2: Depth Gauge */}
              <button
                type="button"
                onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'depth_gauge' ? 'none' : 'depth_gauge')}
                className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                  activeAgenticPanel === 'depth_gauge'
                    ? 'bg-amber-950 text-amber-300 border-amber-500/50 font-bold shadow-sm shadow-amber-500/20'
                    : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <Gauge className="w-2.5 h-2.5 text-amber-400" />
                <span>Depth (5 Steps)</span>
              </button>

              {/* Pill 3: Prompt Opt (if active) */}
              {showPromptOptimizationSuggestion && (
                <button
                  type="button"
                  onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'prompt_opt' ? 'none' : 'prompt_opt')}
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                    activeAgenticPanel === 'prompt_opt'
                      ? 'bg-amber-950 text-amber-300 border-amber-500/50 font-bold shadow-sm shadow-amber-500/20'
                      : 'bg-amber-950/40 text-amber-300 border-amber-500/30 hover:bg-amber-900/50'
                  }`}
                >
                  <Lightbulb className="w-2.5 h-2.5 text-amber-400 animate-pulse" />
                  <span>Prompt Opt (-42%)</span>
                </button>
              )}

              {/* Pill 4: Insight Logs */}
              <button
                type="button"
                onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'insight_log' ? 'none' : 'insight_log')}
                className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                  activeAgenticPanel === 'insight_log'
                    ? 'bg-purple-950 text-purple-300 border-purple-500/50 font-bold shadow-sm shadow-purple-500/20'
                    : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <Terminal className="w-2.5 h-2.5 text-purple-400" />
                <span>Logs ({insightLogs.length})</span>
              </button>

              {/* Optional toggles for reasoning chain, context tuner, memory map if active */}
              {showReasoningChain && (
                <button
                  type="button"
                  onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'reasoning_chain' ? 'none' : 'reasoning_chain')}
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                    activeAgenticPanel === 'reasoning_chain'
                      ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50 font-bold'
                      : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200'
                  }`}
                >
                  <Network className="w-2.5 h-2.5 text-indigo-400" />
                  <span>Reasoning Chain</span>
                </button>
              )}

              {showContextTuner && (
                <button
                  type="button"
                  onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'context_tuner' ? 'none' : 'context_tuner')}
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                    activeAgenticPanel === 'context_tuner'
                      ? 'bg-amber-950 text-amber-300 border-amber-500/50 font-bold'
                      : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200'
                  }`}
                >
                  <Sliders className="w-2.5 h-2.5 text-amber-400" />
                  <span>Context Tuner</span>
                </button>
              )}

              {showMemoryMap && (
                <button
                  type="button"
                  onClick={() => setActiveAgenticPanel(activeAgenticPanel === 'memory_map' ? 'none' : 'memory_map')}
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] border transition-all cursor-pointer ${
                    activeAgenticPanel === 'memory_map'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50 font-bold'
                      : 'bg-zinc-900/80 text-zinc-400 border-zinc-800/80 hover:text-zinc-200'
                  }`}
                >
                  <Network className="w-2.5 h-2.5 text-emerald-400" />
                  <span>Memory Map</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeAgenticPanel !== 'none' ? (
                <button
                  type="button"
                  onClick={() => setActiveAgenticPanel('none')}
                  className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
                  title="Collapse Panel"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <span className="text-[9px] text-zinc-600 uppercase tracking-widest hidden sm:inline">Optimized Workspace</span>
              )}
            </div>
          </div>

          {/* Conditional Detail Panel Drawer Container */}
          {activeAgenticPanel !== 'none' && (
            <div className="p-3 bg-zinc-950/95 border border-zinc-800 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-200">
              {activeAgenticPanel === 'prompt_opt' && showPromptOptimizationSuggestion && (
                <div className="p-3 rounded-xl bg-gradient-to-r from-amber-950/60 via-indigo-950/40 to-zinc-950 border border-amber-500/40 flex items-center justify-between gap-3 font-sans text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                      <Lightbulb className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="font-bold text-amber-300">Prompt Optimization Engine</span>
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px]">
                          -42% Token Overhead
                        </span>
                      </div>
                      <p className="text-zinc-300 text-xs">
                        High prompt complexity detected across 4 artifacts. Rephrasing query to <em>"Refactor ChatWorkspace layout first, then audit hooks"</em> will streamline reasoning nodes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setInputText("Refactor ChatWorkspace layout first, then audit hooks");
                        setShowPromptOptimizationSuggestion(false);
                        setActiveAgenticPanel('none');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-zinc-950 font-bold text-xs flex items-center gap-1 shadow-md transition-all cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Apply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPromptOptimizationSuggestion(false);
                        setActiveAgenticPanel('none');
                      }}
                      className="p-1 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-all cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {activeAgenticPanel === 'logic_optimizer' && (
                <AgenticLogicOptimizer artifactsCount={artifacts.length || 4} />
              )}

              {activeAgenticPanel === 'depth_gauge' && (
                <ReasoningDepthGauge stepCount={5} totalDepthLevel="Deep" timeTakenSec={1.2} />
              )}

              {activeAgenticPanel === 'reasoning_chain' && showReasoningChain && (
                <ReasoningChainVisualizer isOpen={true} />
              )}

              {activeAgenticPanel === 'context_tuner' && showContextTuner && (
                <ContextRelevanceTuner artifacts={artifacts} />
              )}

              {activeAgenticPanel === 'memory_map' && showMemoryMap && (
                <AgenticMemoryMap nodes={memoryNodes} links={memoryLinks} />
              )}

              {activeAgenticPanel === 'insight_log' && (
                <div className="border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
                  <AgenticInsightPanel 
                    logs={insightLogs} 
                    isExpanded={isInsightExpanded} 
                    onToggle={() => setIsInsightExpanded(!isInsightExpanded)} 
                  />
                </div>
              )}
            </div>
          )}

        <form onSubmit={handleSubmit} className="relative space-y-2.5">
            {/* Toolbar Toggles */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap">
                <button
                  type="button"
                  onClick={onToggleDraftVariations}
                  className={`px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 transition-all cursor-pointer hover:underline ${
                    draftVariationsEnabled
                      ? 'text-indigo-400 font-semibold hover:text-indigo-300'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                  title="Draft 3 distinct coding approaches/variations to compare before finalizing"
                >
                  <Sparkles className="w-[9px] h-[9px] text-indigo-400" />
                  <span>Draft 3 Variations {draftVariationsEnabled ? '(ON)' : ''}</span>
                </button>

                {onToggleGoogleSearch && (
                  <button
                    type="button"
                    onClick={onToggleGoogleSearch}
                    className={`px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 transition-all cursor-pointer hover:underline ${
                      googleSearchEnabled
                        ? 'text-cyan-400 font-semibold hover:text-cyan-300'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                    title="Aktifkan Google Search Grounding untuk penelusuran data & dokumentasi real-time"
                  >
                    <Globe className="w-[9px] h-[9px] text-cyan-400" />
                    <span>Google Search Grounding {googleSearchEnabled ? '(ON)' : '(OFF)'}</span>
                  </button>
                )}

                {onOpenPromptChainEditor && (
                  <button
                    type="button"
                    onClick={onOpenPromptChainEditor}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-fuchsia-400/80 hover:text-fuchsia-300 hover:underline transition-all cursor-pointer"
                    title="Buka Agentic Prompt Chain Editor (DAG Pipelines & Branching Gate)"
                  >
                    <GitBranch className="w-[9px] h-[9px] text-fuchsia-400" />
                    <span>Prompt Chains</span>
                  </button>
                )}

                {onOpenPromptTemplateEngine && (
                  <button
                    type="button"
                    onClick={onOpenPromptTemplateEngine}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-purple-400/80 hover:text-purple-300 hover:underline transition-all cursor-pointer"
                    title="Buka Dynamic Prompt Template Engine"
                  >
                    <Layers className="w-[9px] h-[9px] text-purple-400" />
                    <span>Prompt Engine</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsHeuristicDebuggerOpen(true)}
                  className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-cyan-400/80 hover:text-cyan-300 hover:underline transition-all cursor-pointer"
                  title="Open Agentic Heuristic Debugger: Tune reasoning thresholds & aggressiveness in real-time"
                >
                  <Sliders className="w-[9px] h-[9px] text-cyan-400" />
                  <span>Heuristics Debugger</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDeepDiveOpen(true)}
                  className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-rose-400/80 hover:text-rose-300 hover:underline transition-all cursor-pointer"
                  title="Open Agentic Logic Deep-Dive: Reasoning Node Token Heatmap & Bottleneck Audit"
                >
                  <Flame className="w-[9px] h-[9px] text-rose-400" />
                  <span>Token Heatmap</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowReasoningChain(!showReasoningChain)}
                  className={`px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 transition-all cursor-pointer hover:underline ${
                    showReasoningChain
                      ? 'text-indigo-300 font-semibold hover:text-indigo-200'
                      : 'text-indigo-400/80 hover:text-indigo-300'
                  }`}
                  title="Toggle Agentic Reasoning Visualizer Graph overlay"
                >
                  <Workflow className="w-[9px] h-[9px] text-indigo-400" />
                  <span>Reasoning Visualizer {showReasoningChain ? '(ON)' : '(OFF)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMemoryMap(!showMemoryMap)}
                  className={`px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 transition-all cursor-pointer hover:underline ${
                    showMemoryMap
                      ? 'text-teal-300 font-semibold hover:text-teal-200'
                      : 'text-teal-400/80 hover:text-teal-300'
                  }`}
                  title="Toggle Context Memory Map & Pin to Context controls"
                >
                  <Network className="w-[9px] h-[9px] text-teal-400" />
                  <span>Memory Map {showMemoryMap ? '(ON)' : '(OFF)'}</span>
                </button>

                {onOpenAssetBundler && (
                  <button
                    type="button"
                    onClick={onOpenAssetBundler}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-emerald-400/80 hover:text-emerald-300 hover:underline transition-all cursor-pointer"
                    title="Buka Asset Bundler"
                  >
                    <Package className="w-[9px] h-[9px] text-emerald-400" />
                    <span>Asset Bundler</span>
                  </button>
                )}

                {onOpenApiIntegration && (
                  <button
                    type="button"
                    onClick={onOpenApiIntegration}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-cyan-400/80 hover:text-cyan-300 hover:underline transition-all cursor-pointer"
                    title="Inspect API Contracts"
                  >
                    <Server className="w-[9px] h-[9px] text-cyan-400" />
                    <span>API Integration</span>
                  </button>
                )}

                {onOpenCiCdPipeline && (
                  <button
                    type="button"
                    onClick={onOpenCiCdPipeline}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-indigo-400/80 hover:text-indigo-300 hover:underline transition-all cursor-pointer"
                    title="Automated CI/CD Pipeline"
                  >
                    <Workflow className="w-[9px] h-[9px] text-indigo-400" />
                    <span>CI/CD</span>
                  </button>
                )}

                {onOpenTailwindLinter && (
                  <button
                    type="button"
                    onClick={onOpenTailwindLinter}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-fuchsia-400/80 hover:text-fuchsia-300 hover:underline transition-all cursor-pointer"
                    title="Tailwind Consistency Linter"
                  >
                    <Paintbrush className="w-[9px] h-[9px] text-fuchsia-400" />
                    <span>Tailwind Linter</span>
                  </button>
                )}

                {onOpenComponentRegistry && (
                  <button
                    type="button"
                    onClick={onOpenComponentRegistry}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-teal-400/80 hover:text-teal-300 hover:underline transition-all cursor-pointer"
                    title="Visual Component Registry"
                  >
                    <Library className="w-[9px] h-[9px] text-teal-400" />
                    <span>UI Registry</span>
                  </button>
                )}

                {onOpenUnitTestGenerator && (
                  <button
                    type="button"
                    onClick={onOpenUnitTestGenerator}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-cyan-400/80 hover:text-cyan-300 hover:underline transition-all cursor-pointer"
                    title="Automated Unit Test Generator"
                  >
                    <TestTube className="w-[9px] h-[9px] text-cyan-400" />
                    <span>Unit Tests</span>
                  </button>
                )}

                {onOpenTaskTracker && (
                  <button
                    type="button"
                    onClick={onOpenTaskTracker}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-emerald-400/80 hover:text-emerald-300 hover:underline transition-all cursor-pointer"
                    title="Buka Task Tracker & Project Milestones"
                  >
                    <Target className="w-[9px] h-[9px] text-emerald-400" />
                    <span>Task Tracker</span>
                  </button>
                )}

                {onOpenKnowledgeBase && (
                  <button
                    type="button"
                    onClick={onOpenKnowledgeBase}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-teal-400/80 hover:text-teal-300 hover:underline transition-all cursor-pointer"
                    title="Buka Document Knowledge Base (RAG)"
                  >
                    <Database className="w-[9px] h-[9px] text-teal-400" />
                    <span>Knowledge Base (RAG)</span>
                  </button>
                )}

                {onOpenCollabShare && (
                  <button
                    type="button"
                    onClick={onOpenCollabShare}
                    className={`px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 transition-all cursor-pointer hover:underline ${
                      isCollabActive
                        ? 'text-emerald-400 font-semibold hover:text-emerald-300'
                        : 'text-indigo-400/80 hover:text-indigo-300'
                    }`}
                    title="Bagikan Tautan Kolaborasi Workspace Real-Time"
                  >
                    <Share2 className={`w-[9px] h-[9px] ${isCollabActive ? 'text-emerald-400 animate-pulse' : 'text-indigo-400'}`} />
                    <span>{isCollabActive ? `Live Collab (${collabUsersCount})` : 'Share Collab Link'}</span>
                  </button>
                )}

                {onOpenAgentTopology && (
                  <button
                    type="button"
                    onClick={onOpenAgentTopology}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-indigo-400/80 hover:text-indigo-300 hover:underline transition-all cursor-pointer"
                    title="Buka Visual Agent Topology Diagram"
                  >
                    <GitFork className="w-[9px] h-[9px] text-indigo-400" />
                    <span>Agent Topology</span>
                  </button>
                )}

                {onOpenBatchRefactor && (
                  <button
                    type="button"
                    onClick={onOpenBatchRefactor}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-purple-400/80 hover:text-purple-300 hover:underline transition-all cursor-pointer"
                    title="Jalankan Batch Refactor Agent pada seluruh berkas artefak"
                  >
                    <Wand2 className="w-[9px] h-[9px] text-purple-400" />
                    <span>Batch Refactor</span>
                  </button>
                )}

                {onOpenDeepResearch && (
                  <button
                    type="button"
                    onClick={onOpenDeepResearch}
                    className="px-0.5 py-0 text-[10px] font-mono leading-[1.1] flex items-center gap-0.5 bg-transparent border-0 text-cyan-400/80 hover:text-cyan-300 hover:underline transition-all cursor-pointer"
                    title="Jalankan Deep Research Agent otonom"
                  >
                    <Compass className="w-[9px] h-[9px] text-cyan-400" />
                    <span>Deep Research</span>
                  </button>
                )}
              </div>
              <div className="text-[10px] text-zinc-500 font-mono hidden sm:block">
                {googleSearchEnabled ? '🌐 Search Grounding Aktif (Data Web Real-Time)' : draftVariationsEnabled ? 'AI akan menghasilkan 3 variasi arsitektur' : 'Mode standar'}
              </div>
            </div>

            {/* Image Attachment Preview Badge */}
            {imagePreview && (
              <div className="relative inline-block mb-2">
                <img
                  src={imagePreview}
                  alt="Upload preview"
                  className="w-16 h-16 object-cover rounded-xl border border-zinc-700 shadow-md"
                />
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  className="absolute -top-2 -right-2 p-1 bg-rose-600 text-white rounded-full hover:bg-rose-500 shadow-md transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Main Input Text Box */}
            <div className="relative flex items-center bg-[#111111] border border-zinc-800 rounded-2xl px-4 py-2.5 focus-within:border-zinc-700 transition-all">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Attach Image (Vision Multimodal)"
              >
                <ImageIcon className="w-5 h-5" />
              </button>

              <textarea
                id="chat-prompt-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (!e.shiftKey) {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('[ChatWorkspace.tsx:onKeyDown] "Enter" key detected without Shift. Redirecting to handleSubmit...');
                      handleSubmit();
                    }
                    // Shift+Enter will naturally add a newline in the textarea
                  }
                }}
                placeholder={`Message AntiGravity Nexus (${provider.toUpperCase()} - ${model})...`}
                rows={1}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 px-4 outline-none text-zinc-200 placeholder-zinc-600 resize-none max-h-32 font-sans"
              />

              <div className="flex items-center gap-3 pr-1 shrink-0">
                <div className="hidden sm:flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-[10px] text-zinc-500 font-mono">ENTER</kbd>
                </div>
                <button
                  type="submit"
                  disabled={(!inputText.trim() && !imagePreview) || isLoading}
                  className="w-8 h-8 bg-zinc-100 hover:bg-white rounded-lg flex items-center justify-center text-black shadow-lg shadow-white/10 disabled:opacity-30 disabled:hover:bg-zinc-100 transition-all"
                >
                  <Send className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </footer>
    </div>
  );
};
