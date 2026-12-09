import React, { useState, useEffect, useMemo, useRef } from 'react';
import JSZip from 'jszip';
import ReactMarkdown from 'react-markdown';
import { CodeArtifact, ChatMessage, ArtifactVersion } from '../types';
import metadata from '../../metadata.json';
import { DEFAULT_STARTER_ARTIFACT } from '../data/defaultArtifact';
import { AnnotatedCodeRenderer } from './AnnotatedCodeRenderer';
import { DependencyGraph } from './DependencyGraph';
import { BatchRefactorReasoningSummaryPanel } from './BatchRefactorReasoningSummaryPanel';
import { DependencyRelationshipMap } from './DependencyRelationshipMap';
import { DeepAnalysisAuditView } from './DeepAnalysisAuditView';
import {
  CodeAnalyzer,
  useCodeAnalysis,
  applyAutoFixSyntax,
  applyAddMissingImport,
  applySuppressWarning,
} from './CodeAnalyzer';
import { motion, AnimatePresence } from 'motion/react';
import { tracingManager } from '../lib/TracingManager';
import { SubAgentProvenanceModal } from './SubAgentProvenanceModal';
import {
  Code2,
  Play,
  Copy,
  Check,
  Download,
  X,
  FileCode,
  RotateCw,
  RotateCcw,
  Maximize2,
  Minimize2,
  Monitor,
  Columns,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  FolderTree,
  Folder,
  Search,
  Sparkles,
  Terminal,
  Trash2,
  CheckCircle2,
  ListTodo,
  Plus,
  AlertCircle,
  Edit2,
  RefreshCw,
  Wand2,
  PackagePlus,
  ShieldAlert,
  Wrench,
  GitBranch,
  Network,
  Undo2,
  FileDiff,
  History,
  Layers,
  Eye,
  CheckCheck,
  Filter,
  Clock,
  ArrowLeftRight,
  Bookmark,
  BookmarkPlus,
  Bot,
  Milestone,
  ShieldCheck,
  Calendar,
  FastForward,
  GitMerge,
  Brain,
} from 'lucide-react';

export interface SideBySideDiffLine {
  oldLineNo?: number;
  oldText?: string;
  oldType?: 'normal' | 'delete' | 'empty';
  newLineNo?: number;
  newText?: string;
  newType?: 'normal' | 'add' | 'empty';
}

export interface UnifiedDiffLine {
  type: 'add' | 'delete' | 'context';
  oldLineNo?: number;
  newLineNo?: number;
  text: string;
}

export interface DiffStats {
  additions: number;
  deletions: number;
  changes: number;
  totalLines: number;
}

export function computeUnifiedDiff(oldText: string, newText: string): { lines: UnifiedDiffLine[]; stats: DiffStats } {
  const oldLines = (oldText || '').split('\n');
  const newLines = (newText || '').split('\n');
  
  const dp: number[][] = Array(oldLines.length + 1).fill(0).map(() => Array(newLines.length + 1).fill(0));
  
  for (let i = 1; i <= oldLines.length; i++) {
    for (let j = 1; j <= newLines.length; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = oldLines.length;
  let j = newLines.length;
  const tempDiff: UnifiedDiffLine[] = [];
  let additions = 0;
  let deletions = 0;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      tempDiff.unshift({
        type: 'context',
        oldLineNo: i,
        newLineNo: j,
        text: oldLines[i - 1],
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tempDiff.unshift({
        type: 'add',
        newLineNo: j,
        text: newLines[j - 1],
      });
      additions++;
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      tempDiff.unshift({
        type: 'delete',
        oldLineNo: i,
        text: oldLines[i - 1],
      });
      deletions++;
      i--;
    }
  }

  return {
    lines: tempDiff,
    stats: {
      additions,
      deletions,
      changes: additions + deletions,
      totalLines: tempDiff.length,
    },
  };
}

export function computeSideBySideDiff(oldText: string, newText: string): { lines: SideBySideDiffLine[]; stats: DiffStats } {
  const oldLines = (oldText || '').split('\n');
  const newLines = (newText || '').split('\n');
  
  const result: SideBySideDiffLine[] = [];
  const dp: number[][] = Array(oldLines.length + 1).fill(0).map(() => Array(newLines.length + 1).fill(0));
  
  for (let i = 1; i <= oldLines.length; i++) {
    for (let j = 1; j <= newLines.length; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = oldLines.length;
  let j = newLines.length;
  const tempDiff: { type: 'equal' | 'delete' | 'add'; oldLine?: number; oldVal?: string; newLine?: number; newVal?: string }[] = [];
  let additions = 0;
  let deletions = 0;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      tempDiff.unshift({ type: 'equal', oldLine: i, oldVal: oldLines[i - 1], newLine: j, newVal: newLines[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tempDiff.unshift({ type: 'add', newLine: j, newVal: newLines[j - 1] });
      additions++;
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      tempDiff.unshift({ type: 'delete', oldLine: i, oldVal: oldLines[i - 1] });
      deletions++;
      i--;
    }
  }

  let idx = 0;
  while (idx < tempDiff.length) {
    const item = tempDiff[idx];
    if (item.type === 'equal') {
      result.push({
        oldLineNo: item.oldLine,
        oldText: item.oldVal,
        oldType: 'normal',
        newLineNo: item.newLine,
        newText: item.newVal,
        newType: 'normal',
      });
      idx++;
    } else if (item.type === 'delete' && idx + 1 < tempDiff.length && tempDiff[idx + 1].type === 'add') {
      const delItem = tempDiff[idx];
      const addItem = tempDiff[idx + 1];
      result.push({
        oldLineNo: delItem.oldLine,
        oldText: delItem.oldVal,
        oldType: 'delete',
        newLineNo: addItem.newLine,
        newText: addItem.newVal,
        newType: 'add',
      });
      idx += 2;
    } else if (item.type === 'delete') {
      result.push({
        oldLineNo: item.oldLine,
        oldText: item.oldVal,
        oldType: 'delete',
        newType: 'empty',
      });
      idx++;
    } else {
      result.push({
        oldType: 'empty',
        newLineNo: item.newLine,
        newText: item.newVal,
        newType: 'add',
      });
      idx++;
    }
  }

  return {
    lines: result,
    stats: {
      additions,
      deletions,
      changes: additions + deletions,
      totalLines: result.length,
    },
  };
}

export interface ExtractedStep {
  id: string;
  text: string;
  completed: boolean;
  type: 'plan' | 'task';
  sectionTitle?: string;
}

export function parseArtifactsEngineSteps(
  art: CodeArtifact,
  allMessages?: ChatMessage[]
): ExtractedStep[] {
  if (!allMessages || !art) return [];
  
  // Try to find the specific assistant message that contains a list and is relevant to this artifact
  const matchingMsg = [...allMessages].reverse().find(
    (msg) =>
      msg.role === 'assistant' &&
      msg.content &&
      msg.content.includes(art.filename) &&
      (msg.content.includes('- ') || msg.content.includes('* ') || /\d+\.\s+/.test(msg.content))
  ) || [...allMessages].reverse().find(
    (msg) =>
      msg.role === 'assistant' &&
      msg.content &&
      (msg.content.includes('- ') || msg.content.includes('* ') || /\d+\.\s+/.test(msg.content))
  ) || [...allMessages].reverse().find(
    (msg) =>
      msg.role === 'assistant' &&
      msg.content &&
      (msg.content.includes(art.code.substring(0, Math.min(100, art.code.length))) || 
       msg.content.includes(art.filename))
  ) || [...allMessages].reverse().find(msg => msg.role === 'assistant' && msg.content);

  if (!matchingMsg || !matchingMsg.content) return [];

  const text = matchingMsg.content;
  const lines = text.split('\n');
  const steps: ExtractedStep[] = [];
  
  let currentSection: 'plan' | 'task' | null = null;
  let currentSectionTitle = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const lowerLine = line.toLowerCase();
    
    // Header section extraction
    if (line.startsWith('#')) {
      if (
        lowerLine.includes('plan') || 
        lowerLine.includes('rencana') || 
        lowerLine.includes('walkthrough') || 
        lowerLine.includes('langkah') || 
        lowerLine.includes('tahap')
      ) {
        currentSection = 'plan';
        currentSectionTitle = line.replace(/^#+\s*/, '').trim();
        continue;
      } else if (
        lowerLine.includes('task') || 
        lowerLine.includes('tugas') || 
        lowerLine.includes('todo') || 
        lowerLine.includes('daftar') || 
        lowerLine.includes('checklist')
      ) {
        currentSection = 'task';
        currentSectionTitle = line.replace(/^#+\s*/, '').trim();
        continue;
      } else {
        currentSection = null;
        currentSectionTitle = '';
      }
    }
    
    // List element match
    if (line.match(/^[-*•]\s+/) || line.match(/^\d+\.\s+/)) {
      const cleanText = line
        .replace(/^[-*•]\s+/, '')
        .replace(/^\d+\.\s+/, '')
        .replace(/^\[[ xX]\]\s*/, '')
        .replace(/\*\*|__/g, '')
        .trim();
        
      if (cleanText.length > 5 && !cleanText.includes('```') && cleanText.length < 250) {
        steps.push({
          id: `extracted_${art.id}_line_${i}`,
          text: cleanText,
          completed: line.includes('[x]') || line.includes('[X]'),
          type: currentSection || (lowerLine.includes('task') || lowerLine.includes('tugas') ? 'task' : 'plan'),
          sectionTitle: currentSectionTitle || (currentSection === 'task' ? 'Daftar Tugas (Task List)' : 'Rencana Implementasi (Plan)'),
        });
      }
    }
  }
  
  // General list fallback
  if (steps.length === 0) {
    let inCodeBlock = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('```')) {
        inCodeBlock = !inCodeBlock;
        continue;
      }
      if (inCodeBlock) continue;
      
      if (line.match(/^[-*•]\s+/) || line.match(/^\d+\.\s+/)) {
        const cleanText = line
          .replace(/^[-*•]\s+/, '')
          .replace(/^\d+\.\s+/, '')
          .replace(/^\[[ xX]\]\s*/, '')
          .replace(/\*\*|__/g, '')
          .trim();
          
        if (cleanText.length > 5 && !cleanText.includes('`') && cleanText.length < 200) {
          steps.push({
            id: `extracted_fallback_${art.id}_line_${i}`,
            text: cleanText,
            completed: false,
            type: 'plan',
            sectionTitle: 'Rencana Pengembangan (Implementation Plan)',
          });
        }
      }
    }
  }
  
  return steps;
}

export type ViewerTabMode = 'preview' | 'code' | 'sandbox' | 'edit' | 'diff' | 'timeline' | 'verify' | 'dependency_map' | 'branch_history' | 'deep_analysis';
export type NetworkThrottling = 'none' | 'fast3g' | 'slow3g' | 'offline';

const SIMULATED_BACKEND_SCRIPT = (throttling: NetworkThrottling = 'none') => `
<script>
  (function() {
    // Throttling Config
    const THROTTLING = {
      none: { min: 300, max: 800, drop: 0 },
      fast3g: { min: 1000, max: 2500, drop: 0 },
      slow3g: { min: 3000, max: 7000, drop: 0 },
      offline: { min: 0, max: 0, drop: 1 }
    };

    const config = THROTTLING['${throttling}'] || THROTTLING.none;

    // Isolated Storage
    const _storage = {
      local: {},
      session: {}
    };

    const mockStorage = (type) => ({
      getItem: (key) => _storage[type][key] || null,
      setItem: (key, value) => { _storage[type][key] = String(value); },
      removeItem: (key) => { delete _storage[type][key]; },
      clear: () => { _storage[type] = {}; },
      key: (i) => Object.keys(_storage[type])[i] || null,
      get length() { return Object.keys(_storage[type]).length; }
    });

    Object.defineProperty(window, 'localStorage', { value: mockStorage('local') });
    Object.defineProperty(window, 'sessionStorage', { value: mockStorage('session') });

    // Mock Backend Database (InMemory)
    const db = {
      users: [
        { id: 1, name: 'Guest User', email: 'guest@example.com', role: 'viewer' },
        { id: 2, name: 'Admin Sandbox', email: 'admin@sandbox.io', role: 'admin' }
      ],
      posts: [
        { id: 1, title: 'Selamat Datang di Sandbox!', content: 'Ini adalah lingkungan terisolasi.', authorId: 2 },
        { id: 2, title: 'Backend Simulasi Aktif', content: 'Fetch API dimock untuk melayani data statis.', authorId: 1 }
      ],
      settings: {
        theme: 'dark',
        notifications: true,
        sandbox_mode: true
      }
    };

    // Simulated Fetch API
    const originalFetch = window.fetch;
    window.fetch = async (url, options = {}) => {
      console.log('%c[Sandbox Backend] Request:', 'color: #818cf8; font-weight: bold;', url, options);
      
      if (config.drop) {
        console.error('%c[Sandbox Backend] Request Failed (Network Offline)', 'color: #ef4444; font-weight: bold;');
        throw new TypeError('Failed to fetch');
      }

      const path = String(url).split('?')[0];
      
      // Simulate network latency based on throttling
      const delay = config.min + Math.random() * (config.max - config.min);
      await new Promise(resolve => setTimeout(resolve, delay));

      // Route Handlers
      if (path.includes('/api/users')) {
        return new Response(JSON.stringify(db.users), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.includes('/api/posts')) {
        return new Response(JSON.stringify(db.posts), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.includes('/api/settings')) {
        return new Response(JSON.stringify(db.settings), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.includes('/api/me') || path.includes('/api/auth')) {
        return new Response(JSON.stringify(db.users[0]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      // Default fallback
      return new Response(JSON.stringify({ success: true, message: 'Sandbox Fallback Response', data: {} }), { 
        status: 200, 
        headers: { 'Content-Type': 'application/json' } 
      });
    };

    console.log('%c[Sandbox] Environment Initialized with Simulated Backend', 'color: #10b981; font-weight: bold;');
  })();
</script>
`;

export function computeArtifactsDependencyMap(artifacts: CodeArtifact[]): {
  dependencyMap: Record<string, string[]>;
  reverseMap: Record<string, string[]>;
  treeFiles: string[];
} {
  const dependencyMap: Record<string, string[]> = {};
  const reverseMap: Record<string, string[]> = {};
  const treeFiles = artifacts.map(a => a.filename);

  artifacts.forEach(art => {
    const filename = art.filename;
    if (!dependencyMap[filename]) dependencyMap[filename] = [];
    if (!reverseMap[filename]) reverseMap[filename] = [];

    const content = art.code || '';
    const importRegex = /(?:from|import|require)\s*['"]([^'"]+)['"]/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      let target = match[1];
      let resolvedTarget = target;
      if (target.startsWith('.')) {
        const parts = filename.split('/');
        parts.pop();
        const targetParts = target.split('/');
        for (const p of targetParts) {
          if (p === '..') parts.pop();
          else if (p !== '.') parts.push(p);
        }
        const resolvedPath = parts.join('/');
        const matchArt = artifacts.find(a => 
          a.filename === resolvedPath ||
          a.filename === resolvedPath + '.ts' ||
          a.filename === resolvedPath + '.tsx' ||
          a.filename === resolvedPath + '.js' ||
          a.filename === resolvedPath + '.jsx' ||
          a.filename === resolvedPath + '/index.ts' ||
          a.filename === resolvedPath + '/index.tsx'
        );
        if (matchArt) {
          resolvedTarget = matchArt.filename;
        }
      } else {
        const matchArt = artifacts.find(a => a.filename === target || a.filename.endsWith('/' + target));
        if (matchArt) {
          resolvedTarget = matchArt.filename;
        }
      }

      if (resolvedTarget !== filename && !dependencyMap[filename].includes(resolvedTarget)) {
        dependencyMap[filename].push(resolvedTarget);
      }
      if (!reverseMap[resolvedTarget]) {
        reverseMap[resolvedTarget] = [];
      }
      if (!reverseMap[resolvedTarget].includes(filename)) {
        reverseMap[resolvedTarget].push(filename);
      }
    }
  });

  return { dependencyMap, reverseMap, treeFiles };
}

export interface TimelineVersionEntry {
  id: string;
  code: string;
  timestamp: number;
  label: string;
  type: 'initial' | 'batch_refactor' | 'single_refactor' | 'manual_edit' | 'rollback' | 'snapshot';
  changesSummary?: string;
  linesCount: number;
  charCount: number;
  sizeKb: string;
  isCurrent: boolean;
  versionNumber: number;
  addedLines?: number;
  deletedLines?: number;
}

export function getArtifactTimelineEntries(
  art: CodeArtifact,
  allMessages?: ChatMessage[],
  currentEditedCode?: string
): TimelineVersionEntry[] {
  if (!art) return [];

  const rawVersions: ArtifactVersion[] = [];

  if (art.versions && art.versions.length > 0) {
    rawVersions.push(...art.versions);
  } else {
    // Fallback synthesize from previousCode / code
    const baseTime = (art.lastRefactorTimestamp || Date.now()) - 60000;
    if (art.previousCode && art.previousCode !== art.code) {
      rawVersions.push({
        id: `v_init_${art.id}`,
        code: art.previousCode,
        timestamp: baseTime,
        label: 'Versi Asal (Sebelum Refactor)',
        type: 'initial',
      });
      rawVersions.push({
        id: `v_refactor_${art.id}`,
        code: art.code,
        timestamp: art.lastRefactorTimestamp || Date.now(),
        label: art.refactorNote || 'Refactor Agent Applied',
        type: 'batch_refactor',
      });
    } else {
      rawVersions.push({
        id: `v_init_${art.id}`,
        code: art.code,
        timestamp: baseTime,
        label: 'Versi Awal (Initial Creation)',
        type: 'initial',
      });
    }

    // Also look for chat history matches if available
    if (allMessages && allMessages.length > 0) {
      const chatArtifacts: { art: CodeArtifact; timestamp: number }[] = [];
      allMessages.forEach((msg) => {
        if (msg.artifacts) {
          msg.artifacts.forEach((a) => {
            if (a.filename === art.filename && a.code && a.code !== art.code) {
              chatArtifacts.push({ art: a, timestamp: msg.timestamp });
            }
          });
        }
      });

      chatArtifacts.forEach((ca, idx) => {
        if (!rawVersions.some((rv) => rv.code === ca.art.code)) {
          rawVersions.unshift({
            id: `v_chat_${ca.art.id}_${idx}`,
            code: ca.art.code,
            timestamp: ca.timestamp || baseTime - (idx + 1) * 60000,
            label: `Snapshot Obrolan Sesi (${new Date(ca.timestamp || baseTime).toLocaleTimeString()})`,
            type: 'snapshot',
          });
        }
      });
    }
  }

  // Sort chronological (oldest to newest) to calculate sequential line diffs
  rawVersions.sort((a, b) => a.timestamp - b.timestamp);

  const activeCode = currentEditedCode ?? art.code;

  const entries: TimelineVersionEntry[] = rawVersions.map((v, index) => {
    const lines = (v.code || '').split('\n');
    const linesCount = lines.length;
    const charCount = (v.code || '').length;
    const sizeKb = (charCount / 1024).toFixed(1);

    // Compute delta compared to previous version
    let addedLines = 0;
    let deletedLines = 0;
    if (index > 0) {
      const prevCode = rawVersions[index - 1].code;
      const diff = computeUnifiedDiff(prevCode, v.code);
      addedLines = diff.stats.additions;
      deletedLines = diff.stats.deletions;
    }

    // Check if this version matches the current active code
    const isCurrent = v.code === activeCode || (index === rawVersions.length - 1 && !rawVersions.some((rv) => rv.code === activeCode));

    return {
      id: v.id,
      code: v.code,
      timestamp: v.timestamp,
      label: v.label || `Versi ${index + 1}`,
      type: v.type || 'snapshot',
      changesSummary: v.changesSummary,
      linesCount,
      charCount,
      sizeKb,
      isCurrent,
      versionNumber: index + 1,
      addedLines,
      deletedLines,
    };
  });

  return entries;
}

interface ArtifactViewerProps {
  artifacts: CodeArtifact[];
  activeArtifactId?: string;
  allSessionMessages?: ChatMessage[];
  onClose: () => void;
  isEnlarged?: boolean;
  onToggleEnlarge?: () => void;
  onLoadDefaultArtifact?: () => void;
  onUpdateArtifact?: (
    filename: string,
    code: string,
    explanation: string,
    isCommit?: boolean,
    versionType?: 'initial' | 'batch_refactor' | 'single_refactor' | 'manual_edit' | 'rollback' | 'snapshot'
  ) => void;
  throttling?: NetworkThrottling;
  onThrottlingChange?: (throttling: NetworkThrottling) => void;
  onBranchArtifact?: (artifactId: string, branchName: string) => void;
  onMergeBranch?: (branchId: string) => void;
}

export const ArtifactViewer: React.FC<ArtifactViewerProps> = ({
  artifacts,
  activeArtifactId,
  allSessionMessages,
  onClose,
  isEnlarged = false,
  onToggleEnlarge,
  onLoadDefaultArtifact,
  onUpdateArtifact,
  throttling = 'none',
  onThrottlingChange,
  onBranchArtifact,
  onMergeBranch,
}) => {
  const effectiveArtifacts = artifacts;

  const [selectedId, setSelectedId] = useState<string>(
    activeArtifactId || effectiveArtifacts[0]?.id || ''
  );
  const [secondaryId, setSecondaryId] = useState<string>(
    effectiveArtifacts[1]?.id || effectiveArtifacts[0]?.id || ''
  );

  const [activeTab, setActiveTab] = useState<ViewerTabMode>('preview');
  const [secondaryActiveTab, setSecondaryActiveTab] = useState<ViewerTabMode>('code');

  // Tracing ID & Sub-Agent Provenance Modal States
  const [isProvenanceModalOpen, setIsProvenanceModalOpen] = useState<boolean>(false);
  const [provenanceTracingId, setProvenanceTracingId] = useState<string | null>(null);
  const [provenanceFilename, setProvenanceFilename] = useState<string | null>(null);

  const handleOpenProvenanceTrace = (filename: string, tracingId?: string) => {
    setProvenanceFilename(filename);
    setProvenanceTracingId(tracingId || null);
    setIsProvenanceModalOpen(true);
  };

  interface VerificationStep {
    id: string;
    category: 'syntax' | 'interactive' | 'styling' | 'logic';
    title: string;
    description: string;
    checked: boolean;
    autoDetected: boolean;
  }

  const [verificationChecklists, setVerificationChecklists] = useState<Record<string, VerificationStep[]>>({});

  const generateChecklistForArtifact = (art: CodeArtifact): VerificationStep[] => {
    const code = art.code || '';
    const filename = art.filename || '';
    const ext = filename.split('.').pop()?.toLowerCase() || '';

    const steps: VerificationStep[] = [];

    // 1. Basic Static Analysis / Syntax checks (always present)
    steps.push({
      id: 'syntax_compile',
      category: 'syntax',
      title: 'AST Syntax & Compile Check',
      description: `Verify that ${filename} has no syntax errors and passes standard TypeScript/JavaScript compilation check.`,
      checked: false,
      autoDetected: true,
    });

    // 2. Dynamic heuristic parsing based on content
    const importMatches = code.match(/import\s+.*?from\s+['"].*?['"]/g) || [];
    if (importMatches.length > 0) {
      steps.push({
        id: 'imports_check',
        category: 'syntax',
        title: `Validate Module Dependencies (${importMatches.length} imports)`,
        description: 'Verify that all external and relative modules/packages are imported correctly and exist in the project.',
        checked: false,
        autoDetected: true,
      });
    }

    const isReact = code.includes('React') || code.includes('export const') || code.includes('return (') || ext === 'tsx' || ext === 'jsx';
    if (isReact) {
      const componentMatches = code.match(/(?:const|function)\s+([A-Z][a-zA-Z0-9_]*)/g);
      const componentName = componentMatches ? componentMatches[0].replace(/(const|function)\s+/, '') : 'Component';

      steps.push({
        id: 'react_lifecycle',
        category: 'logic',
        title: `Mount React Component <${componentName}>`,
        description: `Verify that component <${componentName}> compiles, mounts, and initializes its hooks (useState, useEffect) successfully.`,
        checked: false,
        autoDetected: true,
      });

      if (code.includes('useEffect')) {
        steps.push({
          id: 'react_hooks',
          category: 'logic',
          title: 'React Hooks dependency validation',
          description: 'Audit useEffect dependencies to prevent infinite loops or stale closure warnings during user sessions.',
          checked: false,
          autoDetected: true,
        });
      }
    }

    if (code.includes('className=') || code.includes('class=')) {
      steps.push({
        id: 'tailwind_classes',
        category: 'styling',
        title: 'Tailwind CSS linting & responsiveness',
        description: 'Verify that all responsive grid patterns (sm:, md:, lg:) align with mobile-first layout rules.',
        checked: false,
        autoDetected: true,
      });
    }

    const hasButtons = code.includes('<button') || code.includes('onClick=');
    const hasInputs = code.includes('<input') || code.includes('onChange=') || code.includes('<form');
    if (hasButtons || hasInputs) {
      steps.push({
        id: 'interactive_handlers',
        category: 'interactive',
        title: 'Event handlers & touch target compliance',
        description: 'Verify that click, change, and submit event handlers prevent defaults correctly and have touch targets ≥44px.',
        checked: false,
        autoDetected: true,
      });
    }

    if (code.includes('d3') || code.includes('recharts')) {
      steps.push({
        id: 'data_viz',
        category: 'logic',
        title: 'Data Visualization Canvas sizing rules',
        description: 'Verify d3 or Recharts container resizes automatically via ResizeObserver and does not use hardcoded window.innerWidth calculations.',
        checked: false,
        autoDetected: true,
      });
    }

    if (code.includes('motion') || code.includes('framer-motion')) {
      steps.push({
        id: 'animations',
        category: 'styling',
        title: 'Framer Motion exit & entry transition animations',
        description: 'Check exit/entry animation durations and ensure elements are properly hardware accelerated.',
        checked: false,
        autoDetected: true,
      });
    }

    steps.push({
      id: 'wcag_contrast',
      category: 'styling',
      title: 'WCAG AA contrast & accessibility compliance',
      description: 'Check foreground and background color combinations to ensure optimal visibility and contrast.',
      checked: false,
      autoDetected: true,
    });

    return steps;
  };

  const artifactIds = artifacts.map((a) => a.id).join(',');
  useEffect(() => {
    artifacts.forEach((art) => {
      setVerificationChecklists((prev) => {
        if (prev[art.id]) return prev;
        return {
          ...prev,
          [art.id]: generateChecklistForArtifact(art),
        };
      });
    });
  }, [artifactIds]);

  useEffect(() => {
    const handleGlobalShortcut = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail === 'commit-artifact') {
        const activeArt = artifacts.find(a => a.id === selectedId);
        if (activeArt) {
          handleCommitVerification(activeArt);
        }
      }
    };
    window.addEventListener('global-shortcut', handleGlobalShortcut);
    return () => window.removeEventListener('global-shortcut', handleGlobalShortcut);
  }, [artifacts, selectedId]);

  const [isSplitView, setIsSplitView] = useState<boolean>(false);
  const [isFileExplorerOpen, setIsFileExplorerOpen] = useState<boolean>(true);
  const [fileSearch, setFileSearch] = useState<string>('');

  const filteredArtifacts = useMemo(() => {
    if (!fileSearch.trim()) return effectiveArtifacts;
    return effectiveArtifacts.filter((art) =>
      (art.filename || 'Artifact').toLowerCase().includes(fileSearch.toLowerCase()) ||
      (art.language || '').toLowerCase().includes(fileSearch.toLowerCase())
    );
  }, [effectiveArtifacts, fileSearch]);

  const [copiedPrimary, setCopiedPrimary] = useState(false);
  const [copiedSecondary, setCopiedSecondary] = useState(false);

  const [refreshKeyPrimary, setRefreshKeyPrimary] = useState(0);
  const [refreshKeySecondary, setRefreshKeySecondary] = useState(0);

  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState<boolean>(false);
  const [editedCodes, setEditedCodes] = useState<Record<string, string>>({});
  
  const handleCodeChange = async (artId: string, filename: string, newCode: string) => {
    setEditedCodes(prev => ({ ...prev, [artId]: newCode }));
    
    // Dispatch global artifact-saved event for StdioBridge Build Watcher
    window.dispatchEvent(
      new CustomEvent('artifact-saved', {
        detail: { filename, timestamp: Date.now(), content: newCode },
      })
    );

    if (isAutoSyncEnabled) {
      try {
        const projectName = metadata.name ? metadata.name.toLowerCase().replace(/[^a-z0-9]/gi, '_') : 'project';
        await fetch('/api/project/write-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: projectName, filePath: filename, content: newCode })
        });
      } catch (err) {}
    }
  };


  // AI Refactor dialog and optimization states
  const [isRefactorDialogOpen, setIsRefactorDialogOpen] = useState<boolean>(false);
  const [quickFixIgnored, setQuickFixIgnored] = useState<boolean>(false);
  const [refactorArtifact, setRefactorArtifact] = useState<CodeArtifact | null>(null);

  // A11Y Health Badge & Reasoning Summary States
  const [isA11yDrawerOpen, setIsA11yDrawerOpen] = useState<boolean>(false);
  const [showRefactorReasoningPanel, setShowRefactorReasoningPanel] = useState<boolean>(false);

  // Real-time Accessibility Health Score Calculation
  const a11yHealthReport = useMemo(() => {
    const activeArt = effectiveArtifacts.find(a => a.id === selectedId) || effectiveArtifacts[0];
    const code = (activeArt?.code || '');
    
    const issues: { id: string; rule: string; message: string; severity: 'critical' | 'warning' | 'info'; line?: number }[] = [];
    
    // Check 1: Missing alt tags on img
    const imgMatches: string[] = (code.match(/<img[^>]*>/g) || []) as string[];
    imgMatches.forEach((tag: string, idx: number) => {
      if (!tag.includes('alt=') || tag.includes('alt=""') || tag.includes('alt=\'\'')) {
        issues.push({
          id: `img_alt_${idx}`,
          rule: 'WCAG 1.1.1 Non-text Content',
          message: 'Image element is missing a descriptive alt attribute',
          severity: 'critical',
        });
      }
    });

    // Check 2: Icon buttons without aria-label or accessible text
    const buttonMatches: string[] = (code.match(/<button[^>]*>[\s\S]*?<\/button>/g) || []) as string[];
    buttonMatches.forEach((btn: string, idx: number) => {
      const hasIconOnly = (btn.includes('<svg') || btn.includes('Lucide') || btn.includes('className="w-')) && !btn.includes('<span>') && !btn.includes('aria-label=') && !btn.includes('title=');
      if (hasIconOnly) {
        issues.push({
          id: `btn_aria_${idx}`,
          rule: 'WCAG 4.1.2 Name, Role, Value',
          message: 'Interactive button contains icon without aria-label or visible label',
          severity: 'critical',
        });
      }
    });

    // Check 3: Form inputs without labels
    const inputMatches: string[] = (code.match(/<input[^>]*>/g) || []) as string[];
    inputMatches.forEach((inp: string, idx: number) => {
      if (!inp.includes('aria-label=') && !inp.includes('placeholder=') && !inp.includes('id=')) {
        issues.push({
          id: `input_label_${idx}`,
          rule: 'WCAG 3.3.2 Labels or Instructions',
          message: 'Form input control is missing associated label or aria-label',
          severity: 'warning',
        });
      }
    });

    // Check 4: Positive tabindex anti-pattern
    if (/tabIndex=\{?[1-9]\d*\}?/.test(code)) {
      issues.push({
        id: 'tabindex_order',
        rule: 'WCAG 2.4.3 Focus Order',
        message: 'Positive tabIndex disrupts natural sequential keyboard navigation',
        severity: 'warning',
      });
    }

    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const warningCount = issues.filter(i => i.severity === 'warning').length;
    
    // Deduct 15 pts per critical, 8 pts per warning from 100
    const rawScore = Math.max(25, 100 - (criticalCount * 15) - (warningCount * 8));
    const score = issues.length === 0 ? 100 : rawScore;

    return {
      score,
      issues,
      criticalCount,
      warningCount,
      passed: score >= 90,
      standard: score >= 90 ? 'WCAG 2.1 AA Compliant' : 'A11Y Remediation Needed',
    };
  }, [effectiveArtifacts, selectedId, editedCodes]);
  const [isRefactoringLoading, setIsRefactoringLoading] = useState<boolean>(false);
  const [refactorSuggestions, setRefactorSuggestions] = useState<string>('');
  const [refactoredCode, setRefactoredCode] = useState<string>('');
  const [refactorError, setRefactorError] = useState<string>('');
  const [refactorTab, setRefactorTab] = useState<'code' | 'diff'>('code');
  const [copiedRefactored, setCopiedRefactored] = useState<boolean>(false);

  // Artifacts Engine states
  const [artifactsEngineSteps, setArtifactsEngineSteps] = useState<Record<string, ExtractedStep[]>>({});
  const [isEnginePanelExpanded, setIsEnginePanelExpanded] = useState<boolean>(true);
  const [newEngineStepText, setNewEngineStepText] = useState<string>('');

  // Automatically parse implementation plan / tasks when artifacts or session messages update
  useEffect(() => {
    artifacts.forEach((art) => {
      setArtifactsEngineSteps((prev) => {
        const parsed = parseArtifactsEngineSteps(art, allSessionMessages);
        const existing = prev[art.id] || [];
        
        // If there are no existing steps, just use the newly parsed ones
        if (existing.length === 0) {
          return {
            ...prev,
            [art.id]: parsed,
          };
        }

        // Otherwise, merge parsed steps with existing steps to preserve completion status
        const merged = parsed.map((parsedStep) => {
          // Find an existing step with the same text to carry over its completed status
          const match = existing.find(
            (e) => e.text.toLowerCase().trim() === parsedStep.text.toLowerCase().trim() || e.id === parsedStep.id
          );
          if (match) {
            return {
              ...parsedStep,
              completed: match.completed, // preserve user's completion choice
            };
          }
          return parsedStep;
        });

        // Also preserve any custom manual steps added by the user (manual_engine_...)
        const manualSteps = existing.filter((e) => e.id.startsWith('manual_engine_'));
        
        // Add manual steps that don't duplicate any text in the merged list
        const uniqueManualSteps = manualSteps.filter(
          (m) => !merged.some((me) => me.text.toLowerCase().trim() === m.text.toLowerCase().trim())
        );

        return {
          ...prev,
          [art.id]: [...merged, ...uniqueManualSteps],
        };
      });
    });
  }, [artifactIds, allSessionMessages]);

  const handleToggleEngineStep = (artId: string, stepId: string) => {
    setArtifactsEngineSteps((prev) => {
      const list = prev[artId] || [];
      return {
        ...prev,
        [artId]: list.map((step) =>
          step.id === stepId ? { ...step, completed: !step.completed } : step
        ),
      };
    });
  };

  const handleAddEngineStep = (artId: string) => {
    if (!newEngineStepText.trim()) return;
    const newStep: ExtractedStep = {
      id: `manual_engine_${Date.now()}`,
      text: newEngineStepText.trim(),
      completed: false,
      type: 'task',
      sectionTitle: 'Tinjauan Kustom Pengguna (Custom Items)',
    };
    setArtifactsEngineSteps((prev) => ({
      ...prev,
      [artId]: [...(prev[artId] || []), newStep],
    }));
    setNewEngineStepText('');
  };

  const handleCommitEngineReport = (art: CodeArtifact) => {
    if (!onUpdateArtifact) return;
    const steps = artifactsEngineSteps[art.id] || [];
    const total = steps.length;
    const completed = steps.filter((s) => s.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    let reportMarkdown = `### 🚀 Artifacts Engine: Implementation Progress Report
    
Saya telah memantau dan menyelesaikan implementasi rencana pengembangan untuk **${art.filename}** menggunakan Artifacts Engine.

#### 📊 Ringkasan Status Implementasi:
- **Nama File**: \`${art.filename}\`
- **Tingkat Penyelesaian**: \`${percent}%\` (${completed} dari ${total} langkah diselesaikan)
- **Status Akhir**: \`${percent === 100 ? 'LENGKAP & SIAP PRODUKSI' : 'SEDANG BERJALAN'}\`
- **Waktu Laporan**: ${new Date().toLocaleString()}

#### 📝 Alur Kerja & Langkah Detail:
`;

    steps.forEach((step) => {
      reportMarkdown += `- [${step.completed ? 'x' : ' '}] **[${step.type.toUpperCase()}] ${step.text}**\n`;
    });

    onUpdateArtifact(art.filename || 'Artifact.tsx', art.code, reportMarkdown, true);

    setIsCommitSuccess((prev) => ({
      ...prev,
      [art.id]: true,
    }));

    setTimeout(() => {
      setIsCommitSuccess((prev) => ({
        ...prev,
        [art.id]: false,
      }));
    }, 5000);
  };

  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [isCommitSuccess, setIsCommitSuccess] = useState<Record<string, boolean>>({});

  const handleToggleStep = (artId: string, stepId: string) => {
    setVerificationChecklists((prev) => {
      const list = prev[artId] || [];
      return {
        ...prev,
        [artId]: list.map((step) =>
          step.id === stepId ? { ...step, checked: !step.checked } : step
        ),
      };
    });
  };

  const handleAddCustomStep = (artId: string) => {
    if (!customTitle.trim()) return;
    const newStep: VerificationStep = {
      id: `custom_${Date.now()}`,
      category: 'logic',
      title: customTitle.trim(),
      description: customDesc.trim() || 'Langkah verifikasi manual yang ditambahkan oleh pengguna.',
      checked: false,
      autoDetected: false,
    };
    setVerificationChecklists((prev) => ({
      ...prev,
      [artId]: [...(prev[artId] || []), newStep],
    }));
    setCustomTitle('');
    setCustomDesc('');
  };

  const handleCommitVerification = (art: CodeArtifact) => {
    if (!onUpdateArtifact) return;
    const checklist = verificationChecklists[art.id] || [];
    const total = checklist.length;
    const verified = checklist.filter((s) => s.checked).length;
    const percent = total > 0 ? Math.round((verified / total) * 100) : 0;

    let reportMarkdown = `### ✅ Antigravity Verification Engine: Artifact Committed

Saya telah memverifikasi artefak kode **${art.filename}** menggunakan Antigravity Verification Engine.

#### 📊 Ringkasan Hasil Verifikasi:
- **Nama File**: \`${art.filename}\`
- **Tingkat Kelulusan**: \`${percent}%\` (${verified} dari ${total} langkah terverifikasi)
- **Status Sesi**: \`${percent === 100 ? 'SEMPURNA & AMAN' : 'DISETUJUI DENGAN CATATAN'}\`
- **Waktu Verifikasi**: ${new Date().toLocaleString()}

#### 📝 Detail Checklist Verifikasi:
`;

    checklist.forEach((step) => {
      reportMarkdown += `- [${step.checked ? 'x' : ' '}] **[${step.category.toUpperCase()}] ${step.title}** - *${step.description}*\n`;
    });

    if (percent < 100) {
      reportMarkdown += `\n> ⚠️ *Catatan: Beberapa pengujian manual belum sepenuhnya ditandai sebagai 'Verified'. Developer menyetujui komitmen ini dengan tinjauan lanjutan.*`;
    } else {
      reportMarkdown += `\n> ✨ *Selamat! Semua langkah pengujian otomatis dan manual telah terpenuhi dengan sukses. Kode siap digunakan di lingkungan produksi.*`;
    }

    onUpdateArtifact(art.filename || 'Artifact.tsx', art.code, reportMarkdown, true);

    setIsCommitSuccess((prev) => ({
      ...prev,
      [art.id]: true,
    }));

    setTimeout(() => {
      setIsCommitSuccess((prev) => ({
        ...prev,
        [art.id]: false,
      }));
    }, 5000);
  };

  const handleTriggerRefactor = async (art: CodeArtifact) => {
    setRefactorArtifact(art);
    setIsRefactorDialogOpen(true);
    setIsRefactoringLoading(true);
    setRefactorSuggestions('');
    setRefactoredCode('');
    setRefactorError('');
    setRefactorTab('code');

    try {
      const res = await fetch('/api/ai/refactor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: art.code,
          filename: art.filename || 'Artifact.tsx',
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Terjadi kesalahan saat menghubungi server refactor.');
      }

      const data = await res.json();
      if (data.success) {
        setRefactorSuggestions(data.suggestions);
        setRefactoredCode(data.refactoredCode);
      } else {
        throw new Error('Respons tidak berhasil dari server refactor.');
      }
    } catch (err: any) {
      console.error('Error during refactor request:', err);
      setRefactorError(err.message || 'Gagal merefaktor kode.');
    } finally {
      setIsRefactoringLoading(false);
    }
  };

  const handleApplyRefactor = () => {
    if (!refactorArtifact || !refactoredCode || !onUpdateArtifact) return;
    onUpdateArtifact(
      refactorArtifact.filename || 'Artifact.tsx',
      refactoredCode,
      refactorSuggestions || 'Peningkatan kode umum dan optimasi pola.'
    );
    setIsRefactorDialogOpen(false);
  };

  const refactorDiffLines = useMemo(() => {
    if (!refactorArtifact || !refactoredCode) return [];
    return computeSideBySideDiff(refactorArtifact.code, refactoredCode).lines;
  }, [refactorArtifact, refactoredCode]);

  // Diff Mode States per Artifact
  const [selectedDiffVersions, setSelectedDiffVersions] = useState<Record<string, string>>({});
  const [diffViewModes, setDiffViewModes] = useState<Record<string, 'split' | 'unified'>>({});
  const [diffHunkFilters, setDiffHunkFilters] = useState<Record<string, 'all' | 'changes'>>({});
  const [diffActionToast, setDiffActionToast] = useState<string | null>(null);
  const [expandedHunks, setExpandedHunks] = useState<Record<string, boolean>>({});

  // Timeline Mode States per Artifact
  const [timelineCategoryFilters, setTimelineCategoryFilters] = useState<Record<string, 'all' | 'refactor' | 'rollback' | 'snapshot'>>({});
  const [timelineSearchFilters, setTimelineSearchFilters] = useState<Record<string, string>>({});
  const [expandedTimelineCodes, setExpandedTimelineCodes] = useState<Record<string, boolean>>({});
  const [isSnapshotDialogOpen, setIsSnapshotDialogOpen] = useState<Record<string, boolean>>({});
  const [newSnapshotLabels, setNewSnapshotLabels] = useState<Record<string, string>>({});
  const [timelineCopiedVersionId, setTimelineCopiedVersionId] = useState<string | null>(null);
  const [rollbackConfirmId, setRollbackConfirmId] = useState<string | null>(null);

  const handleRollbackToVersion = (art: CodeArtifact, entry: TimelineVersionEntry) => {
    const targetCode = entry.code;
    handleCodeChange(art.id, art.filename, targetCode);
    
    if (onUpdateArtifact) {
      onUpdateArtifact(
        art.filename,
        targetCode,
        `Rollback ke versi #${entry.versionNumber}: "${entry.label}"`,
        false,
        'rollback'
      );
    }

    setRollbackConfirmId(null);
    setDiffActionToast(`⏪ Berhasil me-rollback ${art.filename} ke Versi #${entry.versionNumber} ("${entry.label}")!`);
    setTimeout(() => setDiffActionToast(null), 4000);
  };

  const handleSaveCustomSnapshot = (art: CodeArtifact) => {
    const label = (newSnapshotLabels[art.id] || '').trim();
    if (!label) return;
    const currentCode = editedCodes[art.id] ?? art.code;
    
    if (onUpdateArtifact) {
      onUpdateArtifact(
        art.filename,
        currentCode,
        `Manual Snapshot: ${label}`,
        false,
        'snapshot'
      );
    }

    setNewSnapshotLabels((prev) => ({ ...prev, [art.id]: '' }));
    setIsSnapshotDialogOpen((prev) => ({ ...prev, [art.id]: false }));
    setDiffActionToast(`🔖 Snapshot "${label}" berhasil dicatat di Timeline!`);
    setTimeout(() => setDiffActionToast(null), 3500);
  };

  const handleCopyVersionCode = (versionId: string, code: string) => {
    navigator.clipboard.writeText(code);
    setTimelineCopiedVersionId(versionId);
    setTimeout(() => setTimelineCopiedVersionId(null), 2500);
  };

  const handleCompareTimelineInDiff = (art: CodeArtifact, versionId: string, setMode: (m: ViewerTabMode) => void) => {
    setSelectedDiffVersions((prev) => ({ ...prev, [art.id]: versionId }));
    setMode('diff');
    setDiffActionToast(`🔍 Membuka Diff Mode membandingkan dengan versi arsip terpilih!`);
    setTimeout(() => setDiffActionToast(null), 3000);
  };

  // Sync selectedId if prop changes
  useEffect(() => {
    if (activeArtifactId) {
      setSelectedId(activeArtifactId);
    } else if (artifacts.length > 0) {
      setSelectedId(artifacts[0].id);
    }
  }, [activeArtifactId, artifacts]);

  // Keep secondaryId valid if artifacts list changes
  useEffect(() => {
    if (effectiveArtifacts.length > 1 && (!secondaryId || secondaryId === selectedId)) {
      const other = effectiveArtifacts.find((a) => a.id !== selectedId);
      if (other) setSecondaryId(other.id);
    }
  }, [effectiveArtifacts, selectedId, secondaryId]);

  interface TerminalLog {
    id: string;
    type: 'log' | 'error' | 'warn' | 'info';
    message: string;
    timestamp: string;
  }

  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const [showBranchMenu, setShowBranchMenu] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [newBranchName, setNewBranchName] = useState<string>('');
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [terminalFilter, setTerminalFilter] = useState<'all' | 'log' | 'error' | 'warn'>('all');
  const [sandboxThrottling, setSandboxThrottling] = useState<NetworkThrottling>(throttling);

  useEffect(() => {
    setSandboxThrottling(throttling);
  }, [throttling]);

  const terminalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'CONSOLE_LOG') {
        const newLog: TerminalLog = {
          id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          type: event.data.logType || 'log',
          message: event.data.message || '',
          timestamp: event.data.timestamp || new Date().toLocaleTimeString(),
        };
        setTerminalLogs((prev) => [...prev.slice(-300), newLog]);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (terminalScrollRef.current) {
      terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
    }
  }, [terminalLogs, isTerminalOpen]);

  const errorCount = useMemo(() => terminalLogs.filter((l) => l.type === 'error').length, [terminalLogs]);
  const warningCount = useMemo(() => terminalLogs.filter((l) => l.type === 'warn').length, [terminalLogs]);

  // Reset quick-fix ignore when errors clear or artifact changes
  useEffect(() => {
    if (errorCount === 0) setQuickFixIgnored(false);
  }, [errorCount, selectedId]);

  const filteredLogs = useMemo(() => {
    if (terminalFilter === 'all') return terminalLogs;
    return terminalLogs.filter((l) => l.type === terminalFilter);
  }, [terminalLogs, terminalFilter]);

  const primaryArtifact = effectiveArtifacts.find((a) => a.id === selectedId) || effectiveArtifacts[0];
  const secondaryArtifact = effectiveArtifacts.find((a) => a.id === secondaryId) || effectiveArtifacts[1] || primaryArtifact;

  const branches = useMemo(() => {
    if (!primaryArtifact) return [];
    return artifacts.filter(a => a.parentArtifactId === primaryArtifact.id || (a.isBranch && a.id === primaryArtifact.id));
  }, [artifacts, primaryArtifact]);

  const parentArtifact = useMemo(() => {
    if (primaryArtifact?.parentArtifactId) {
      return artifacts.find(a => a.id === primaryArtifact.parentArtifactId);
    }
    return null;
  }, [primaryArtifact, artifacts]);

  const handleBranch = () => {
    if (onBranchArtifact && primaryArtifact && newBranchName) {
      onBranchArtifact(primaryArtifact.id, newBranchName);
      setNewBranchName('');
      setShowBranchMenu(false);
    }
  };

  const handleMerge = () => {
    if (onMergeBranch && primaryArtifact?.isBranch) {
      if (parentArtifact && parentArtifact.code !== primaryArtifact.code) {
        const diffResult = computeSideBySideDiff(parentArtifact.code, primaryArtifact.code);
        if (diffResult.stats.additions > 0 || diffResult.stats.deletions > 0) {
          setMergeWarningModal({
            isOpen: true,
            diffLines: diffResult.lines,
            branchId: primaryArtifact.id,
            additions: diffResult.stats.additions,
            deletions: diffResult.stats.deletions
          });
          return;
        }
      }
      onMergeBranch(primaryArtifact.id);
    }
  };

  // Code Quality Linter analysis for current primary artifact
  const activePrimaryCode = (primaryArtifact && editedCodes[primaryArtifact.id]) || primaryArtifact?.code || '';
  const lintIssues = useCodeAnalysis(activePrimaryCode);

  const [quickFixToast, setQuickFixToast] = useState<string | null>(null);
  const [mergeWarningModal, setMergeWarningModal] = useState<{
    isOpen: boolean;
    diffLines: SideBySideDiffLine[];
    branchId: string;
    additions: number;
    deletions: number;
  } | null>(null);
  const [isLinterDetailsOpen, setIsLinterDetailsOpen] = useState<boolean>(false);

  const handleQuickFixAutoSyntax = () => {
    if (!primaryArtifact) return;
    const current = editedCodes[primaryArtifact.id] || primaryArtifact.code || '';
    const fixed = applyAutoFixSyntax(current);
    handleCodeChange(primaryArtifact.id, primaryArtifact.filename, fixed);
    if (onUpdateArtifact) {
      onUpdateArtifact(primaryArtifact.filename, fixed, 'Auto-Fix Syntax applied', false);
    }
    setQuickFixToast('⚡ Auto-Fix Syntax: Cleaned double semicolons, debug console.log & types!');
    setTimeout(() => setQuickFixToast(null), 3500);
  };

  const handleQuickFixMissingImport = () => {
    if (!primaryArtifact) return;
    const current = editedCodes[primaryArtifact.id] || primaryArtifact.code || '';
    const fixed = applyAddMissingImport(current);
    handleCodeChange(primaryArtifact.id, primaryArtifact.filename, fixed);
    if (onUpdateArtifact) {
      onUpdateArtifact(primaryArtifact.filename, fixed, 'Added missing imports', false);
    }
    setQuickFixToast('📦 Add Missing Import: Auto-inserted React hooks / motion / Lucide imports!');
    setTimeout(() => setQuickFixToast(null), 3500);
  };

  const handleQuickFixSuppressWarning = (lineNo?: number) => {
    if (!primaryArtifact) return;
    const current = editedCodes[primaryArtifact.id] || primaryArtifact.code || '';
    const fixed = applySuppressWarning(current, lineNo || lintIssues[0]?.line);
    handleCodeChange(primaryArtifact.id, primaryArtifact.filename, fixed);
    if (onUpdateArtifact) {
      onUpdateArtifact(primaryArtifact.filename, fixed, 'Suppressed linter warning', false);
    }
    setQuickFixToast('🛡️ Suppress Warning: Inserted // eslint-disable comment!');
    setTimeout(() => setQuickFixToast(null), 3500);
  };

  const previousArtifact = useMemo(() => {
    if (!allSessionMessages || allSessionMessages.length === 0 || !primaryArtifact) return null;
    const allArts: CodeArtifact[] = [];
    for (const msg of allSessionMessages) {
      if (msg.artifacts) allArts.push(...msg.artifacts);
      if (msg.variations) {
        for (const v of msg.variations) {
          if (v.artifacts) allArts.push(...v.artifacts);
        }
      }
    }
    const matching = allArts.filter((a) => a.filename === primaryArtifact.filename);
    if (matching.length < 2) return null;
    const currIdx = matching.findIndex((a) => a.id === primaryArtifact.id);
    if (currIdx > 0) return matching[currIdx - 1];
    if (matching.length >= 2) return matching[matching.length - 2];
    return null;
  }, [primaryArtifact, allSessionMessages]);

  const getArtifactComparisonBase = (art: CodeArtifact, selectedVerId?: string): { oldCode: string; label: string; versionId: string; type: string } => {
    if (!art) {
      return { oldCode: '', label: 'Versi Asal', versionId: 'empty', type: 'empty' };
    }

    // 1. If a specific version ID is requested
    if (selectedVerId && art.versions && art.versions.length > 0) {
      const found = art.versions.find((v) => v.id === selectedVerId);
      if (found) {
        return {
          oldCode: found.code,
          label: found.label || 'Versi Arsip',
          versionId: found.id,
          type: found.type || 'historical',
        };
      }
    }

    // 2. If 'chat_history' explicitly selected
    if (selectedVerId === 'chat_history') {
      const matchInChat = allSessionMessages?.flatMap((m) => [...(m.artifacts || []), ...(m.variations?.flatMap((v) => v.artifacts || []) || [])]).filter((a) => a.filename === art.filename && a.id !== art.id).pop();
      if (matchInChat) {
        return {
          oldCode: matchInChat.code,
          label: 'Versi Riwayat Chat Sesi',
          versionId: 'chat_history',
          type: 'chat',
        };
      }
    }

    // 3. Priority 1: previousCode (populated upon Batch Refactor or AI edit)
    if (art.previousCode !== undefined && art.previousCode !== null && art.previousCode !== '') {
      return {
        oldCode: art.previousCode,
        label: art.refactorNote ? `Sebelum Refactor: ${art.refactorNote}` : 'Versi Sebelum Batch Refactor',
        versionId: 'previous_refactor',
        type: 'batch_refactor',
      };
    }

    // 4. Priority 2: first snapshot version in versions[]
    if (art.versions && art.versions.length > 1) {
      const baseVer = art.versions[0];
      return {
        oldCode: baseVer.code,
        label: baseVer.label || 'Versi Asli (Original)',
        versionId: baseVer.id,
        type: baseVer.type || 'initial',
      };
    }

    // 5. Priority 3: chat session history
    const matchInChat = allSessionMessages?.flatMap((m) => [...(m.artifacts || []), ...(m.variations?.flatMap((v) => v.artifacts || []) || [])]).filter((a) => a.filename === art.filename && a.id !== art.id).pop();
    if (matchInChat) {
      return {
        oldCode: matchInChat.code,
        label: 'Versi Riwayat Chat Sesi',
        versionId: 'chat_history',
        type: 'chat',
      };
    }

    return {
      oldCode: art.code,
      label: 'Versi Terkini (Belum ada riwayat perubahan)',
      versionId: 'current',
      type: 'current',
    };
  };

  const handleRevertArtifactToPrevious = (art: CodeArtifact, targetCode: string, targetLabel?: string) => {
    if (!targetCode || !art) return;
    handleCodeChange(art.id, art.filename, targetCode);
    if (onUpdateArtifact) {
      onUpdateArtifact(
        art.filename,
        targetCode,
        `Mengembalikan berkas ${art.filename} ke ${targetLabel || 'versi sebelumnya'}.`,
        false
      );
    }
    setDiffActionToast(`🔄 Berkas ${art.filename} berhasil di-revert ke ${targetLabel || 'versi sebelumnya'}!`);
    setTimeout(() => setDiffActionToast(null), 3500);
  };

  const handleCopyDiffPatch = (art: CodeArtifact, oldCode: string, newCode: string) => {
    const { lines } = computeUnifiedDiff(oldCode, newCode);
    const fname = art.filename || 'Artifact.tsx';
    let patch = `--- a/${fname}\n+++ b/${fname}\n`;
    lines.forEach((l) => {
      if (l.type === 'add') patch += `+ ${l.text}\n`;
      else if (l.type === 'delete') patch += `- ${l.text}\n`;
      else patch += `  ${l.text}\n`;
    });
    navigator.clipboard.writeText(patch);
    setDiffActionToast(`📋 Patch Unified Diff untuk ${fname} disalin ke clipboard!`);
    setTimeout(() => setDiffActionToast(null), 3000);
  };

  const diffLines = useMemo(() => {
    if (!primaryArtifact) return [];
    const base = getArtifactComparisonBase(primaryArtifact, selectedDiffVersions[primaryArtifact.id]);
    const currentCode = editedCodes[primaryArtifact.id] ?? primaryArtifact.code;
    return computeSideBySideDiff(base.oldCode, currentCode).lines;
  }, [primaryArtifact, selectedDiffVersions, editedCodes]);

  const handleCopy = (art: CodeArtifact | undefined, isSecondary = false) => {
    if (!art) return;
    navigator.clipboard.writeText(art.code);
    if (isSecondary) {
      setCopiedSecondary(true);
      setTimeout(() => setCopiedSecondary(false), 2000);
    } else {
      setCopiedPrimary(true);
      setTimeout(() => setCopiedPrimary(false), 2000);
    }
  };

  const handleDownload = async (art: CodeArtifact | undefined) => {
    if (!art) return;
    const zip = new JSZip();
    
    // Add primary artifact and any other active artifacts
    const addedNames = new Set<string>();
    effectiveArtifacts.forEach((item, idx) => {
      let fname = item.filename || `component_${idx + 1}.tsx`;
      if (addedNames.has(fname)) {
        fname = `file_${idx + 1}_${fname}`;
      }
      addedNames.add(fname);
      zip.file(fname, item.code);
    });

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const projectName = (metadata.name || 'project').toLowerCase().replace(/[^a-z0-9]/gi, '_');
    a.download = `${projectName}_source_code.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSwapSplit = () => {
    const tempId = selectedId;
    setSelectedId(secondaryId);
    setSecondaryId(tempId);

    const tempTab = activeTab;
    setActiveTab(secondaryActiveTab);
    setSecondaryActiveTab(tempTab);
  };

  // If no artifacts exist, display a default interactive sandbox placeholder
  if (!primaryArtifact) {
    return (
      <div className="h-full flex flex-col bg-[var(--theme-artifact-bg)] border-l border-[var(--theme-border)] text-zinc-200 font-sans">
        <div className="flex items-center justify-between p-3.5 border-b border-[var(--theme-border)] bg-[var(--theme-artifact-header)]">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <Monitor className="w-4 h-4 text-indigo-400" />
            <span>Workspace Preview & Sandbox</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Close Panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-[#050505]">
          <button
            onClick={() => {
              setRefreshKeyPrimary((prev) => prev + 1);
              setRefreshKeySecondary((prev) => prev + 1);
            }}
            className="p-4 rounded-2xl bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 transition-all hover:scale-105 active:scale-95 group cursor-pointer shadow-lg shadow-indigo-500/10"
            title="Click to reload preview"
          >
            <Play className="w-8 h-8 mx-auto text-indigo-400 fill-indigo-400/20 group-hover:fill-indigo-400 transition-all" />
          </button>
          <h4 className="text-sm font-medium text-zinc-300">Live Code & Web Preview Panel</h4>
          <button
            onClick={() => {
              setRefreshKeyPrimary((prev) => prev + 1);
              setRefreshKeySecondary((prev) => prev + 1);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-medium transition-all shadow-md flex items-center gap-1.5"
            title="Click to reload"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Click to reload</span>
          </button>
          <p className="text-xs text-zinc-500 max-w-sm font-mono leading-relaxed pt-1">
            Generate web apps, HTML, JS, or code snippets in the chat to automatically see live execution and source code here.
          </p>
        </div>
      </div>
    );
  }

  const renderPreviewContent = (art: CodeArtifact, isSandbox = false, throttling: NetworkThrottling = 'none'): string => {
    if (!art) return '';

    const CONSOLE_CAPTURE_SCRIPT = `
    <script>
      (function() {
        const sendLog = (type, args) => {
          try {
            const message = args.map(arg => {
              if (arg === null) return 'null';
              if (arg === undefined) return 'undefined';
              if (typeof arg === 'object') {
                if (arg instanceof Error) {
                  return arg.message + '\\n' + arg.stack;
                }
                if (arg && arg.message && arg.stack) {
                  return arg.message + '\\n' + arg.stack;
                }
                try { return JSON.stringify(arg, null, 2); } catch(e) { return String(arg); }
              }
              return String(arg);
            }).join(' ');
            window.parent.postMessage({ type: 'CONSOLE_LOG', logType: type, message, timestamp: new Date().toLocaleTimeString() }, '*');
          } catch(e) {}
        };

        const origLog = console.log;
        const origError = console.error;
        const origWarn = console.warn;
        const origInfo = console.info;

        console.log = function(...args) { origLog.apply(console, args); sendLog('log', args); };
        console.error = function(...args) { origError.apply(console, args); sendLog('error', args); };
        console.warn = function(...args) { origWarn.apply(console, args); sendLog('warn', args); };
        console.info = function(...args) { origInfo.apply(console, args); sendLog('info', args); };

        window.onerror = function(msg, url, line, col, error) {
          sendLog('error', ['Uncaught Error: ' + msg + ' (' + (url || 'sandbox') + ':' + (line || 0) + ':' + (col || 0) + ')']);
        };
        window.addEventListener('unhandledrejection', function(event) {
          sendLog('error', ['Unhandled Promise Rejection: ' + (event.reason?.message || event.reason)]);
        });
      })();
    </script>
    `;

    const SCRIPTS_TO_INJECT = CONSOLE_CAPTURE_SCRIPT + (isSandbox ? SIMULATED_BACKEND_SCRIPT(throttling) : '');

    // Strip markdown code block wrappers if any
    let code = (art.code || '')
      .replace(/^```[a-zA-Z]*\n?/, '')
      .replace(/\n?```$/, '')
      .trim();

    const lang = (art.language || '').toLowerCase();

    // Check if code is a Directory Tree Structure (e.g., shipnext-clone/ ├── public/...)
    const isTree =
      code.includes('├──') ||
      code.includes('└──') ||
      lang === 'tree' ||
      lang === 'directory';

    if (isTree) {
      // Check if there is another renderable web artifact in the current artifact list
      const renderableArt = effectiveArtifacts.find((a) => {
        if (a.id === art.id) return false;
        const c = a.code || '';
        const t = c.includes('├──') || c.includes('└──');
        if (t) return false;
        return (
          c.toLowerCase().includes('<!doctype html') ||
          c.toLowerCase().includes('<html') ||
          c.includes('return (') ||
          a.filename.endsWith('.html') ||
          a.filename.endsWith('.tsx') ||
          a.filename.endsWith('.jsx')
        );
      });

      if (renderableArt) {
        // Render the actual web artifact instead of the tree block!
        return renderPreviewContent(renderableArt, isSandbox);
      }

      // If no web artifact exists, render a clean dark-mode directory tree view
      const escapeHtml = (str: string) =>
        str
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <script src="https://cdn.tailwindcss.com"></script>
    ${SCRIPTS_TO_INJECT}
    <style>
      body { background: #08080c; color: #f4f4f5; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; padding: 1.5rem; margin: 0; min-height: 100vh; }
    </style>
  </head>
  <body class="flex flex-col justify-center items-center">
    <div class="w-full max-w-3xl bg-[#0f0f15] border border-indigo-500/30 rounded-2xl p-6 shadow-2xl">
      <div class="flex items-center gap-3 pb-4 mb-4 border-b border-zinc-800 text-indigo-400 text-xs font-bold uppercase tracking-wider">
        <svg class="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 002-2h-6l-2-2H5a2 2 0 002 2z"></path></svg>
        <span>Struktur Proyek (Project Structure)</span>
      </div>
      <p class="text-xs text-zinc-400 mb-4 font-sans leading-relaxed">
        Ini adalah struktur direktori proyek yang dihasilkan. Untuk melihat tampilan aplikasi yang berjalan, silakan buat file HTML atau komponen React di chat.
      </p>
      <pre class="text-xs leading-relaxed text-indigo-200 bg-[#06060a] p-4 rounded-xl border border-zinc-800/80 overflow-x-auto">${escapeHtml(code)}</pre>
    </div>
  </body>
</html>`;
    }

    // 1. Full HTML document
    if (code.toLowerCase().includes('<!doctype html') || code.toLowerCase().includes('<html')) {
      if (!code.includes('cdn.tailwindcss.com')) {
        code = code.replace(
          '</head>',
          '  <script src="https://cdn.tailwindcss.com"></script>\n</head>'
        );
      }
      if (code.includes('</head>')) {
        code = code.replace('</head>', `${SCRIPTS_TO_INJECT}\n</head>`);
      } else {
        code = SCRIPTS_TO_INJECT + code;
      }
      return code;
    }

    // 2. SVG Image
    if (lang === 'svg' || code.trim().startsWith('<svg')) {
      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <script src="https://cdn.tailwindcss.com"></script>
    ${SCRIPTS_TO_INJECT}
    <style>body { background: #09090b; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 2rem; }</style>
  </head>
  <body>
    <div className="p-8 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl">${code}</div>
  </body>
</html>`;
    }

    // 3. React / JSX / TSX / JavaScript Component Preview
    const isReactOrJs =
      ['jsx', 'tsx', 'javascript', 'js', 'react'].includes(lang) ||
      code.includes('import ') ||
      code.includes('export default') ||
      code.includes('useState') ||
      code.includes('return (') ||
      code.includes('function ') ||
      code.includes('const App');

    if (isReactOrJs) {
      // Clean imports and exports for Babel standalone execution
      let processedCode = code
        .replace(/import\s+[\s\S]*?from\s+['"].*?['"];?/g, '')
        .replace(/import\s+['"].*?['"];?/g, '')
        .replace(/export\s+default\s+function\s+/g, 'function ')
        .replace(/export\s+default\s+/g, '// export default ')
        .replace(/export\s+const\s+/g, 'const ')
        .replace(/export\s+function\s+/g, 'function ')
        .trim();

      // Extract extra components and icons dynamically
      const extraGlobalComps: string[] = [];
      const iconImportRegex = /import\s+{([^}]+)}\s+from\s+['"]lucide-react['"]/g;
      let iMatch;
      while ((iMatch = iconImportRegex.exec(code)) !== null) {
        const items = iMatch[1].split(',').map(s => s.trim()).filter(Boolean);
        items.forEach(item => {
          if (item.includes(' as ')) {
            extraGlobalComps.push(item.split(' as ')[1].trim());
          } else {
            extraGlobalComps.push(item);
          }
        });
      }

      const rechartsImportRegex = /import\s+{([^}]+)}\s+from\s+['"]recharts['"]/g;
      let rMatch;
      while ((rMatch = rechartsImportRegex.exec(code)) !== null) {
        const items = rMatch[1].split(',').map(s => s.trim()).filter(Boolean);
        items.forEach(item => {
          if (item.includes(' as ')) {
            extraGlobalComps.push(item.split(' as ')[1].trim());
          } else {
            extraGlobalComps.push(item);
          }
        });
      }

      // If code is raw JSX without component function wrapper, wrap in App
      if (!processedCode.includes('function ') && !processedCode.includes('const ') && processedCode.startsWith('<')) {
        processedCode = `function App() { return (\n${processedCode}\n); }`;
      }

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script src="https://unpkg.com/d3@7/dist/d3.min.js"></script>
    ${SCRIPTS_TO_INJECT}
    <style>
      body { background-color: #09090b; color: #f4f4f5; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; margin: 0; padding: 1.25rem; min-height: 100vh; }
      #root { width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="text/babel">
      try {
        const { useState, useEffect, useRef, useMemo, useCallback } = React;

        // Universal SVG Icon Fallback
        const IconFallback = ({ name, className, size = 18, ...props }) => (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className || "lucide-icon inline-block"}
            {...props}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v8M8 12h8" />
          </svg>
        );

        const makeIcon = (iconName) => (props) => <IconFallback name={iconName} {...props} />;

        const MockChartComponent = (props) => {
          return (
            <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-400 flex flex-col justify-center items-center min-h-[150px]">
              <span className="font-bold mb-1">📈 Chart Element: {props.className || 'Data Chart'}</span>
              <span className="text-[10px] text-zinc-500">Interactive visual placeholder</span>
              {props.children}
            </div>
          );
        };

        const iconList = [
          'Sparkles', 'Plus', 'Check', 'Trash', 'Trash2', 'Edit', 'Edit2', 'Search', 'Copy',
          'X', 'ChevronDown', 'ChevronUp', 'ChevronRight', 'ChevronLeft', 'ArrowRight', 'ArrowLeft',
          'Code', 'Play', 'User', 'Send', 'RotateCw', 'Download', 'Moon', 'Sun', 'Settings',
          'Heart', 'Star', 'FileCode', 'Eye', 'EyeOff', 'Lock', 'Unlock', 'Mail', 'Phone',
          'Calendar', 'Clock', 'MapPin', 'Home', 'Menu', 'LogOut', 'LogIn', 'RefreshCw',
          'Filter', 'Share2', 'Globe', 'Database', 'Cpu', 'Layers', 'Bookmark', 'Bot', 'Brain', 'Zap'
        ];

        iconList.forEach(iconName => {
          if (typeof window[iconName] === 'undefined') {
            window[iconName] = makeIcon(iconName);
          }
        });

        // Register extra extracted globals (Lucide icons and Recharts components)
        const extraGlobals = ${JSON.stringify(extraGlobalComps)};
        extraGlobals.forEach(name => {
          if (typeof window[name] === 'undefined') {
            const isChart = name.toLowerCase().includes('chart') || name.toLowerCase().includes('grid') || name.toLowerCase().includes('axis') || name.toLowerCase().includes('tooltip') || name.toLowerCase().includes('legend') || name.toLowerCase().includes('container') || name.toLowerCase().includes('responsive');
            if (isChart) {
              window[name] = MockChartComponent;
            } else {
              window[name] = makeIcon(name);
            }
          }
        });

        // Framer motion / motion proxy fallback
        window.motion = new Proxy({}, {
          get: (target, prop) => {
            return prop; // e.g., motion.div returns 'div'
          }
        });

        ${processedCode}

        // Intelligent Component Resolution
        let TargetApp = null;
        if (typeof App !== 'undefined') TargetApp = App;
        else if (typeof Component !== 'undefined') TargetApp = Component;
        else if (typeof Main !== 'undefined') TargetApp = Main;
        else if (typeof Dashboard !== 'undefined') TargetApp = Dashboard;
        else if (typeof Page !== 'undefined') TargetApp = Page;

        if (!TargetApp) {
          const fnMatches = [\`${processedCode}\`.matchAll(/(?:function|const|class)\\s+([A-Z][a-zA-Z0-9_]*)/g)];
          for (const matchArray of fnMatches) {
            for (const m of matchArray) {
              const name = m[1];
              if (name && name !== 'React' && name !== 'ReactDOM' && name !== 'IconFallback') {
                try {
                  const candidate = eval(name);
                  if (typeof candidate === 'function') {
                    TargetApp = candidate;
                  }
                } catch (e) {}
              }
            }
          }
        }

        if (TargetApp) {
          const root = ReactDOM.createRoot(document.getElementById('root'));
          root.render(<TargetApp />);
        } else {
          document.getElementById('root').innerHTML = '<div style="padding: 1rem; color: #a1a1aa; font-family: monospace;">Kode berhasil dieksekusi.</div>';
        }
      } catch (err) {
        console.error("Preview Render Error:", err);
        document.getElementById('root').innerHTML = '<div style="color: #f87171; padding: 1rem; font-family: monospace; background: #18181b; border-radius: 0.5rem; border: 1px solid #27272a;"><strong>Preview Execution Error:</strong><br/><pre style="white-space: pre-wrap; margin-top: 0.5rem;">' + err.message + '</pre></div>';
      }
    </script>
  </body>
</html>`;
    }

    // 4. Fallback HTML Fragment Wrapper
    const escapedCode = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const codeLines = escapedCode.split('\n');
    const styledLines = codeLines.map((line, idx) => `
      <div class="flex items-start hover:bg-zinc-900/40 transition-colors" style="font-size: 8px; line-height: 1.2;">
        <span class="select-none text-zinc-600 text-right pr-2 mr-2 border-r border-zinc-800/80 shrink-0" style="width: 22px; min-width: 22px; display: inline-block; font-family: monospace;">${idx + 1}</span>
        <span class="flex-1 whitespace-pre-wrap break-all" style="font-family: monospace;">${line || ' '}</span>
      </div>
    `).join('');

    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.tailwindcss.com"></script>
    ${SCRIPTS_TO_INJECT}
    <style>
      body { background: #050505; color: #d4d4d8; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; padding: 1rem; margin: 0; min-height: 100vh; }
    </style>
  </head>
  <body>
    <pre class="whitespace-pre-wrap break-all p-3 bg-zinc-950/60 border border-zinc-900/50 rounded-xl" style="font-size: 8px; line-height: 1.2;"><code>${styledLines}</code></pre>
  </body>
</html>`;
  };

  const renderArtifactsEnginePanel = (art: CodeArtifact) => {
    const steps = artifactsEngineSteps[art.id] || [];
    const total = steps.length;
    const completed = steps.filter((s) => s.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    if (total === 0) return null;

    return (
      <div className="bg-[#0a0a10] border border-zinc-800/80 rounded-xl overflow-hidden shadow-xl font-sans mb-4">
        {/* Panel Header */}
        <div 
          onClick={() => setIsEnginePanelExpanded(!isEnginePanelExpanded)}
          className="flex items-center justify-between px-4 py-3 bg-zinc-950/80 border-b border-zinc-900 cursor-pointer select-none group transition-colors hover:bg-zinc-950"
        >
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-zinc-200 tracking-wide uppercase font-mono">Artifacts Engine</span>
                <span className="px-1.5 py-0.5 rounded bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 text-[9px] font-mono uppercase tracking-wider font-bold">
                  Walkthrough Planner
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                Mengurai respons AI menjadi langkah implementasi terstruktur & dapat diklik.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="text-[10px] text-zinc-400 font-mono hidden sm:inline-block">
                Penyelesaian: <span className="text-emerald-400 font-bold">{completed}/{total}</span> ({percent}%)
              </div>
              <div className="w-20 h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/40">
                <div 
                  className={`h-full transition-all duration-300 ${percent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
            <ChevronDown 
              className={`w-4 h-4 text-zinc-500 transition-transform duration-200 group-hover:text-zinc-300 ${
                isEnginePanelExpanded ? 'transform rotate-180' : ''
              }`} 
            />
          </div>
        </div>

        {/* Collapsible Panel Content */}
        {isEnginePanelExpanded && (
          <div className="p-4 space-y-4 bg-zinc-950/30">
            {/* Steps list grouped by section title */}
            <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
              {Object.entries(
                steps.reduce((acc, step) => {
                  const title = step.sectionTitle || 'Rencana Implementasi';
                  if (!acc[title]) acc[title] = [];
                  acc[title].push(step);
                  return acc;
                }, {} as Record<string, ExtractedStep[]>)
              ).map(([sectionTitle, sectionSteps]) => (
                <div key={sectionTitle} className="space-y-2">
                  <div className="text-[12px] font-mono uppercase tracking-wider text-indigo-400 font-bold border-b border-zinc-900/60 pb-1 flex items-center justify-between">
                    <span>{sectionTitle}</span>
                    <span className="text-zinc-500 text-[10px] font-normal font-mono">
                       {sectionSteps.filter(s => s.completed).length}/{sectionSteps.length} Selesai
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {sectionSteps.map((step) => (
                      <div
                        key={step.id}
                        onClick={() => handleToggleEngineStep(art.id, step.id)}
                        className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                          step.completed
                            ? 'bg-zinc-900/30 border-emerald-500/10 text-zinc-400 hover:text-zinc-300'
                            : 'bg-zinc-950/60 border-zinc-900/50 text-zinc-200 hover:bg-zinc-900/20 hover:border-zinc-800'
                        }`}
                      >
                        {/* Custom Checkbox */}
                        <div className={`mt-0.5 p-0.5 rounded border transition-all shrink-0 ${
                          step.completed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-transparent'
                        }`}>
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-[10px] ${step.completed ? 'line-through text-zinc-500 opacity-80' : 'text-zinc-300'} font-sans leading-relaxed`}>
                            {step.text}
                          </p>
                        </div>
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono uppercase font-bold shrink-0 ${
                          step.type === 'task' 
                            ? 'bg-indigo-950/50 text-indigo-400 border border-indigo-900/20' 
                            : 'bg-amber-950/50 text-amber-400 border border-amber-900/20'
                        }`}>
                          {step.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick add manual step */}
            <div className="flex items-center gap-2 pt-3 border-t border-zinc-900/80">
              <input
                type="text"
                placeholder="Tambahkan langkah pengerjaan atau checklist kustom..."
                value={newEngineStepText}
                onChange={(e) => setNewEngineStepText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddEngineStep(art.id);
                }}
                className="flex-1 bg-zinc-900/60 border border-zinc-800/80 rounded-lg px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500/50 font-sans"
              />
              <button
                onClick={() => handleAddEngineStep(art.id)}
                disabled={!newEngineStepText.trim()}
                className={`p-2 rounded-lg flex items-center justify-center transition-all border shrink-0 cursor-pointer ${
                  newEngineStepText.trim()
                    ? 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-200'
                    : 'bg-zinc-900/30 border-zinc-900/30 text-zinc-600 cursor-not-allowed'
                }`}
                title="Tambahkan tugas manual"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Commit Progress Report Trigger */}
            <div className="flex justify-end pt-1">
              <button
                onClick={() => handleCommitEngineReport(art)}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white font-semibold text-[11px] font-sans flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                title="Kirim laporan penyelesaian ke log obrolan"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>Commit Plan Progress Report</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderBranchHistory = (
    art: CodeArtifact,
    setMode: React.Dispatch<React.SetStateAction<ViewerTabMode>>,
    isSecondary: boolean
  ) => {
    const rootArtifact = art.parentArtifactId 
      ? effectiveArtifacts.find(a => a.id === art.parentArtifactId) || art
      : art;
      
    const childBranches = effectiveArtifacts.filter(a => a.parentArtifactId === rootArtifact.id);
    
    return (
      <div className="h-full overflow-auto bg-[#050505] p-6 sm:p-8 text-zinc-300 font-sans">
        <div className="max-w-3xl mx-auto space-y-8">
          <div>
            <h2 className="text-xl font-serif text-white flex items-center gap-2 mb-2">
              <GitBranch className="w-5 h-5 text-teal-400" />
              Branch Genealogy
            </h2>
            <p className="text-sm text-zinc-400">
              Visualisasi riwayat cabang artefak. Lacak evolusi komponen dari versi induknya, percabangan refactor, dan titik penggabungan.
            </p>
          </div>

          <div className="relative border-l-2 border-zinc-800 ml-4 pl-8 space-y-8">
            {/* Root Node */}
            <div className="relative">
              <div className="absolute -left-[41px] top-5 w-4 h-4 rounded-full bg-indigo-600 border-4 border-[#050505] z-10" />
              <div 
                className={`p-5 rounded-xl border transition-all ${
                  art.id === rootArtifact.id 
                    ? 'bg-indigo-900/20 border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.1)]' 
                    : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                }`}
                onClick={() => {
                  if (art.id !== rootArtifact.id) {
                    if (isSecondary) setSelectedId(rootArtifact.id);
                    else setSelectedId(rootArtifact.id);
                  }
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
                      Main / Root
                    </div>
                    <h3 className="text-sm font-mono font-bold text-zinc-200">{rootArtifact.filename}</h3>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800/50 px-2 py-0.5 rounded border border-zinc-700/50">{rootArtifact.versions?.length || 1} versions</span>
                </div>
                <p className="text-xs text-zinc-400 mb-4 line-clamp-2">
                  {rootArtifact.refactorNote || 'Versi awal artefak ini.'}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      if (isSecondary) { setSecondaryId(rootArtifact.id); setMode('code'); }
                      else { setSelectedId(rootArtifact.id); setMode('code'); }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    View Code
                  </button>
                </div>
              </div>
            </div>

            {/* Branches */}
            {childBranches.map((branch, idx) => (
              <div key={branch.id} className="relative">
                {/* Branching connecting line */}
                <div className="absolute -left-[33px] top-6 w-8 h-[2px] bg-zinc-800" />
                <div className="absolute -left-[41px] top-4 w-4 h-4 rounded-full bg-teal-600 border-4 border-[#050505] z-10" />
                
                <div 
                  className={`p-5 rounded-xl border transition-all ${
                    art.id === branch.id 
                      ? 'bg-teal-900/20 border-teal-500/50 shadow-[0_0_15px_rgba(20,184,166,0.1)]' 
                      : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                  }`}
                  onClick={() => {
                    if (art.id !== branch.id) {
                      if (isSecondary) setSecondaryId(branch.id);
                      else setSelectedId(branch.id);
                    }
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold uppercase tracking-wider">
                        Branch
                      </div>
                      <h3 className="text-sm font-mono font-bold text-zinc-200">{branch.branchName || branch.filename}</h3>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800/50 px-2 py-0.5 rounded border border-zinc-700/50">{branch.versions?.length || 1} versions</span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-4 line-clamp-2">
                    {branch.refactorNote || 'Auto-branched for architectural refactor'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        if (isSecondary) { setSecondaryId(branch.id); setMode('code'); }
                        else { setSelectedId(branch.id); setMode('code'); }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      View Code
                    </button>
                    <button 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        // To compare with parent, we open split view
                        if (!isSplitView) setIsSplitView(true);
                        setSelectedId(rootArtifact.id);
                        setSecondaryId(branch.id);
                        setActiveTab('code');
                        setSecondaryActiveTab('diff');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs transition-colors"
                    >
                      <FileDiff className="w-3.5 h-3.5" />
                      Compare to Parent
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {childBranches.length === 0 && (
             <div className="p-8 mt-4 text-center rounded-xl border border-zinc-800/50 bg-zinc-900/30">
               <GitBranch className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
               <h3 className="text-sm font-medium text-zinc-300 mb-1">Belum Ada Cabang (No Branches)</h3>
               <p className="text-xs text-zinc-500 max-w-md mx-auto">
                 Artefak ini tidak memiliki riwayat percabangan. Cabang baru akan otomatis disarankan jika *Predictive Branching* mendeteksi refactor arsitektur mayor.
               </p>
             </div>
          )}
        </div>
      </div>
    );
  };

  const renderTimelineView = (
    art: CodeArtifact,
    setMode: React.Dispatch<React.SetStateAction<ViewerTabMode>>
  ) => {
    const activeCode = editedCodes[art.id] ?? art.code;
    const timelineEntries = getArtifactTimelineEntries(art, allSessionMessages, activeCode);
    const categoryFilter = timelineCategoryFilters[art.id] || 'all';
    const searchQuery = (timelineSearchFilters[art.id] || '').toLowerCase().trim();
    const isSnapshotOpen = !!isSnapshotDialogOpen[art.id];
    const snapshotLabel = newSnapshotLabels[art.id] || '';

    // Counts for filter pills
    const totalCount = timelineEntries.length;
    const refactorCount = timelineEntries.filter((e) => e.type === 'batch_refactor' || e.type === 'single_refactor').length;
    const rollbackCount = timelineEntries.filter((e) => e.type === 'rollback').length;
    const snapshotCount = timelineEntries.filter((e) => e.type === 'snapshot' || e.type === 'manual_edit' || e.type === 'initial').length;

    // Filter list
    const filteredEntries = timelineEntries
      .filter((entry) => {
        if (categoryFilter === 'refactor') {
          return entry.type === 'batch_refactor' || entry.type === 'single_refactor';
        }
        if (categoryFilter === 'rollback') {
          return entry.type === 'rollback';
        }
        if (categoryFilter === 'snapshot') {
          return entry.type === 'snapshot' || entry.type === 'manual_edit' || entry.type === 'initial';
        }
        return true;
      })
      .filter((entry) => {
        if (!searchQuery) return true;
        return (
          entry.label.toLowerCase().includes(searchQuery) ||
          (entry.changesSummary && entry.changesSummary.toLowerCase().includes(searchQuery)) ||
          `v${entry.versionNumber}`.toLowerCase().includes(searchQuery)
        );
      })
      .slice()
      .reverse(); // Newest first

    return (
      <div className="h-full overflow-y-auto bg-[#050508] text-zinc-300 font-sans flex flex-col min-h-0 selection:bg-purple-500/20">
        {/* Timeline Header Banner */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d0a17] via-[#0b0b12] to-[#07070a] border-b border-zinc-800/80 shrink-0">
          <div className="flex items-start justify-between gap-4 flex-wrap sm:flex-nowrap">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 sm:p-3 rounded-2xl bg-purple-950/50 border border-purple-500/30 text-purple-400 shadow-lg shadow-purple-950/40 shrink-0">
                <History className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-bold text-zinc-100 font-sans tracking-tight">
                    Timeline &amp; Version History
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-900/50 text-purple-300 border border-purple-700/50">
                    {totalCount} {totalCount === 1 ? 'Versi' : 'Versi Tercatat'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                    {art.filename}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">
                  Pantau seluruh iterasi file yang dibuat oleh Refactor Agent, inspeksi delta baris &amp; kode snapshot, atau lakukan <strong className="text-purple-300">Rollback</strong> ke status versi mana pun.
                </p>
              </div>
            </div>

            {/* Top Right Action: Create Snapshot */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  setIsSnapshotDialogOpen((prev) => ({
                    ...prev,
                    [art.id]: !prev[art.id],
                  }))
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 text-purple-200 border border-purple-500/40 hover:border-purple-400 text-xs font-semibold font-sans transition-all shadow-sm cursor-pointer"
                title="Simpan checkpoint snapshot manual kode saat ini"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-purple-400" />
                <span>{isSnapshotOpen ? 'Tutup Form' : 'Buat Snapshot'}</span>
              </button>
            </div>
          </div>

          {/* Inline Create Snapshot Form */}
          {isSnapshotOpen && (
            <div className="mt-3.5 p-3 rounded-xl bg-[#130f24] border border-purple-500/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-purple-200 font-sans">
                <Bookmark className="w-3.5 h-3.5 text-purple-400" />
                <span>Simpan Checkpoint / Snapshot Manual Baru</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Misal: Sebelum refactor arsitektur state / integrasi API"
                  value={snapshotLabel}
                  onChange={(e) =>
                    setNewSnapshotLabels((prev) => ({
                      ...prev,
                      [art.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveCustomSnapshot(art);
                  }}
                  className="flex-1 bg-zinc-900 border border-zinc-700/80 rounded-lg px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-sans"
                />
                <button
                  onClick={() => handleSaveCustomSnapshot(art)}
                  disabled={!snapshotLabel.trim()}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-sans flex items-center gap-1.5 transition-all ${
                    snapshotLabel.trim()
                      ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer shadow-sm'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
                <button
                  onClick={() =>
                    setIsSnapshotDialogOpen((prev) => ({
                      ...prev,
                      [art.id]: false,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {/* Filter Toolbar: Categories + Search Bar */}
          <div className="mt-4 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
            {/* Category Filter Pills */}
            <div className="flex p-0.5 rounded-lg bg-[#07070c] border border-zinc-800/80 text-[11px] font-mono gap-0.5 overflow-x-auto">
              <button
                onClick={() =>
                  setTimelineCategoryFilters((prev) => ({
                    ...prev,
                    [art.id]: 'all',
                  }))
                }
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === 'all'
                    ? 'bg-purple-600 text-white shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Semua ({totalCount})
              </button>
              <button
                onClick={() =>
                  setTimelineCategoryFilters((prev) => ({
                    ...prev,
                    [art.id]: 'refactor',
                  }))
                }
                className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === 'refactor'
                    ? 'bg-purple-600 text-white shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Bot className="w-3 h-3 text-purple-300" />
                <span>Refactor Agent ({refactorCount})</span>
              </button>
              <button
                onClick={() =>
                  setTimelineCategoryFilters((prev) => ({
                    ...prev,
                    [art.id]: 'rollback',
                  }))
                }
                className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === 'rollback'
                    ? 'bg-rose-600 text-white shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <RotateCcw className="w-3 h-3 text-rose-300" />
                <span>Rollback ({rollbackCount})</span>
              </button>
              <button
                onClick={() =>
                  setTimelineCategoryFilters((prev) => ({
                    ...prev,
                    [art.id]: 'snapshot',
                  }))
                }
                className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === 'snapshot'
                    ? 'bg-sky-600 text-white shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Bookmark className="w-3 h-3 text-sky-300" />
                <span>Snapshot &amp; Awal ({snapshotCount})</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex items-center min-w-[200px] flex-1 sm:flex-initial">
              <Search className="w-3 h-3 text-zinc-500 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari versi / catatan..."
                value={timelineSearchFilters[art.id] || ''}
                onChange={(e) =>
                  setTimelineSearchFilters((prev) => ({
                    ...prev,
                    [art.id]: e.target.value,
                  }))
                }
                className="w-full bg-[#09090e] border border-zinc-800 rounded-lg px-2.5 py-1 pl-7 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-purple-500/60 font-sans"
              />
              {timelineSearchFilters[art.id] && (
                <button
                  onClick={() =>
                    setTimelineSearchFilters((prev) => ({
                      ...prev,
                      [art.id]: '',
                    }))
                  }
                  className="absolute right-2 text-zinc-500 hover:text-zinc-300 text-[10px]"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Timeline Stream */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {filteredEntries.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 bg-[#08080c] rounded-2xl border border-dashed border-zinc-800 max-w-lg mx-auto my-8">
              <History className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
              <h4 className="text-sm font-semibold text-zinc-300 mb-1">Tidak Ada Versi yang Sesuai Filter</h4>
              <p className="text-xs text-zinc-500">
                Ubah kriteria pencarian atau pilih tab "Semua" untuk melihat riwayat versi lengkap artefak ini.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8 space-y-6 max-w-3xl mx-auto">
              {/* Vertical Branch Line */}
              <div className="absolute left-2.5 sm:left-3.5 top-3 bottom-3 w-0.5 bg-gradient-to-b from-purple-500 via-indigo-600 to-zinc-800/40" />

              {filteredEntries.map((entry) => {
                const isExpanded = !!expandedTimelineCodes[entry.id];
                const isCopied = timelineCopiedVersionId === entry.id;
                const isConfirming = rollbackConfirmId === entry.id;

                // Color configuration per entry type
                let badgeBg = 'bg-zinc-800 text-zinc-300 border-zinc-700';
                let iconNodeBg = 'bg-zinc-800 border-zinc-600 text-zinc-300';
                let typeName = 'Snapshot';
                let TypeIcon = Bookmark;

                if (entry.type === 'batch_refactor') {
                  badgeBg = 'bg-purple-950/70 text-purple-300 border-purple-800/60';
                  iconNodeBg = 'bg-purple-950 border-purple-500 text-purple-300';
                  typeName = 'Batch Refactor Agent';
                  TypeIcon = Bot;
                } else if (entry.type === 'single_refactor') {
                  badgeBg = 'bg-amber-950/70 text-amber-300 border-amber-800/60';
                  iconNodeBg = 'bg-amber-950 border-amber-500 text-amber-300';
                  typeName = 'AI Single Refactor';
                  TypeIcon = Sparkles;
                } else if (entry.type === 'rollback') {
                  badgeBg = 'bg-rose-950/70 text-rose-300 border-rose-800/60';
                  iconNodeBg = 'bg-rose-950 border-rose-500 text-rose-300';
                  typeName = 'Rollback Event';
                  TypeIcon = RotateCcw;
                } else if (entry.type === 'initial') {
                  badgeBg = 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60';
                  iconNodeBg = 'bg-emerald-950 border-emerald-500 text-emerald-300';
                  typeName = 'Versi Asli (Awal)';
                  TypeIcon = Milestone;
                } else if (entry.type === 'manual_edit') {
                  badgeBg = 'bg-blue-950/70 text-blue-300 border-blue-800/60';
                  iconNodeBg = 'bg-blue-950 border-blue-500 text-blue-300';
                  typeName = 'Manual Code Edit';
                  TypeIcon = Edit2;
                }

                return (
                  <div key={entry.id} className="relative group">
                    {/* Timeline Node Icon Anchor */}
                    <div
                      className={`absolute -left-6 sm:-left-8 top-3 w-6 h-6 rounded-full border flex items-center justify-center shadow-md transition-all z-10 ${iconNodeBg} ${
                        entry.isCurrent ? 'ring-4 ring-purple-500/20 scale-110 shadow-purple-500/30' : ''
                      }`}
                    >
                      <TypeIcon className="w-3 h-3" />
                    </div>

                    {/* Version Card Container */}
                    <div
                      className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xl ${
                        entry.isCurrent
                          ? 'bg-[#0d0c18] border-purple-500/50 shadow-purple-950/20 ring-1 ring-purple-500/30'
                          : 'bg-[#09090e] hover:bg-[#0c0c13] border-zinc-800/80 hover:border-zinc-700'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3 flex-wrap sm:flex-nowrap mb-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700/80 text-zinc-200">
                              v{entry.versionNumber}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border flex items-center gap-1 ${badgeBg}`}>
                              <TypeIcon className="w-3 h-3" />
                              <span>{typeName}</span>
                            </span>
                            {entry.isCurrent && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800/80 flex items-center gap-1 shadow-sm">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span>STATUS AKTIF (HEAD)</span>
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs sm:text-sm font-semibold text-zinc-100 font-sans tracking-tight">
                            {entry.label}
                          </h4>
                        </div>

                        {/* Timestamp & Metrics */}
                        <div className="text-right shrink-0 space-y-1">
                          <div className="flex items-center justify-end gap-1.5 text-[11px] font-mono text-zinc-400">
                            <Clock className="w-3 h-3 text-zinc-500" />
                            <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                            <span className="text-zinc-600">•</span>
                            <span className="text-zinc-500 text-[10px]">
                              {new Date(entry.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-1.5 font-mono text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                              {entry.linesCount} baris
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-500">
                              {entry.sizeKb} KB
                            </span>
                            {entry.addedLines !== undefined && entry.addedLines > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50 text-emerald-400 font-bold">
                                +{entry.addedLines}
                              </span>
                            )}
                            {entry.deletedLines !== undefined && entry.deletedLines > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-800/50 text-rose-400 font-bold">
                                -{entry.deletedLines}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Changes Summary if available */}
                      {entry.changesSummary && (
                        <div className="my-2.5 p-2.5 rounded-xl bg-[#06060a] border border-zinc-900 text-xs text-zinc-300 font-sans leading-relaxed">
                          <span className="text-purple-400 font-semibold font-mono text-[10px] block mb-0.5 uppercase tracking-wider">
                            Rangkuman Perubahan:
                          </span>
                          <p>{entry.changesSummary}</p>
                        </div>
                      )}

                      {/* Code Preview Collapsible */}
                      <div className="mt-3">
                        <button
                          onClick={() =>
                            setExpandedTimelineCodes((prev) => ({
                              ...prev,
                              [entry.id]: !prev[entry.id],
                            }))
                          }
                          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 font-mono py-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-purple-400" />
                          <span>{isExpanded ? 'Sembunyikan Kode Snapshot' : `Tinjau Kode Snapshot (${entry.linesCount} baris)`}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 rounded-xl border border-zinc-800/80 bg-[#040406] overflow-hidden animate-in fade-in duration-150">
                            <div className="flex items-center justify-between px-3 py-1.5 bg-[#0a0a0f] border-b border-zinc-800/80 text-[10px] font-mono text-zinc-400">
                              <span>{art.filename} (v{entry.versionNumber})</span>
                              <button
                                onClick={() => handleCopyVersionCode(entry.id, entry.code)}
                                className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                              >
                                {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                              </button>
                            </div>
                            <div className="p-3 font-mono text-xs text-zinc-300 max-h-64 overflow-auto leading-relaxed select-text select-all">
                              <pre className="whitespace-pre break-all">
                                <code>{entry.code}</code>
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-4 pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          {/* Rollback Button */}
                          {entry.isCurrent ? (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 text-xs font-semibold font-sans cursor-default">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Versi Aktif Saat Ini</span>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                if (isConfirming) {
                                  handleRollbackToVersion(art, entry);
                                } else {
                                  setRollbackConfirmId(entry.id);
                                  setTimeout(() => {
                                    setRollbackConfirmId((current) => (current === entry.id ? null : current));
                                  }, 4000);
                                }
                              }}
                              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer border shadow-sm ${
                                isConfirming
                                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500 animate-pulse shadow-rose-600/20'
                                  : 'bg-purple-600/20 hover:bg-purple-600 border-purple-500/40 hover:border-purple-400 text-purple-200 hover:text-white shadow-purple-950/30'
                              }`}
                              title={`Kembalikan kode file ${art.filename} ke versi ${entry.versionNumber}`}
                            >
                              <RotateCcw className={`w-3.5 h-3.5 ${isConfirming ? 'animate-spin-slow' : ''}`} />
                              <span>{isConfirming ? '⚠️ Konfirmasi Rollback Sekarang' : 'Rollback ke Versi Ini'}</span>
                            </button>
                          )}

                          {/* Compare in Diff View */}
                          <button
                            onClick={() => handleCompareTimelineInDiff(art, entry.id, setMode)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700 text-xs font-medium font-sans transition-all cursor-pointer"
                            title="Bandingkan kode aktif saat ini dengan versi snapshot ini di Side-by-Side Diff"
                          >
                            <ArrowRightLeft className="w-3 h-3 text-amber-400" />
                            <span>Bandingkan di Diff</span>
                          </button>
                        </div>

                        {/* Copy Code Shortcut */}
                        <button
                          onClick={() => handleCopyVersionCode(entry.id, entry.code)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
                          title="Salin kode versi ini ke clipboard"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400 text-[11px]">Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[11px]">Salin Kode</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSinglePane = (
    art: CodeArtifact,
    mode: ViewerTabMode,
    setMode: React.Dispatch<React.SetStateAction<ViewerTabMode>>,
    copiedState: boolean,
    isSecondary = false,
    refreshKey = 0,
    setRefreshKey?: React.Dispatch<React.SetStateAction<number>>
  ) => {
    const fileTraces = tracingManager.getTracesForFile(art.filename || 'Artifact');
    const latestTrace = fileTraces[0];
    const displayTracingId = latestTrace ? latestTrace.tracingId : 'TRC-SWARM-LIVE';

    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#050505]">
        {/* Pane Toolbar Header */}
        <div className="flex items-center justify-between p-2.5 px-3.5 bg-[#0a0a0c] border-b border-zinc-800/80 text-xs font-mono gap-2 flex-wrap sm:flex-nowrap">
          {/* File Selector Dropdown or Label & Tracing ID */}
          <div className="flex items-center gap-2 overflow-hidden">
            <FileCode className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            {isSplitView ? (
              <div className="relative flex items-center">
                <select
                  value={art.id}
                  onChange={(e) => {
                    if (isSecondary) setSecondaryId(e.target.value);
                    else setSelectedId(e.target.value);
                  }}
                  className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded px-2 py-1 pr-6 focus:outline-none focus:border-indigo-500 font-mono appearance-none cursor-pointer max-w-[150px] truncate"
                >
                  {artifacts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.filename || 'Artifact'}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-zinc-400 absolute right-1.5 pointer-events-none" />
              </div>
            ) : (
              <span className="font-semibold text-zinc-200 truncate max-w-[180px]">
                {art.filename || 'Artifact'}
              </span>
            )}

            {/* Tracing-ID Badge Tag */}
            <button
              onClick={() => handleOpenProvenanceTrace(art.filename || 'Artifact', latestTrace?.tracingId)}
              className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-500/40 hover:border-purple-400 hover:bg-purple-900/60 text-purple-300 font-mono text-[10px] font-bold flex items-center gap-1 transition-all shadow-sm shadow-purple-500/10 cursor-pointer shrink-0"
              title={`Click to inspect Sub-Agent Provenance Trace (${displayTracingId})`}
            >
              <GitBranch className="w-3 h-3 text-purple-400 animate-pulse" />
              <span>{displayTracingId}</span>
            </button>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 ml-auto">
            {/* Code / Preview / Diff Mode Toggle */}
            <div className="flex p-[1px] rounded bg-zinc-900 border border-zinc-800 text-[8.5px] font-mono gap-[1px]">
              <button
                onClick={() => setMode('preview')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors ${
                  mode === 'preview' ? 'bg-indigo-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Preview"
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Preview</span>
              </button>
              <button
                onClick={() => setMode('sandbox')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors ${
                  mode === 'sandbox' ? 'bg-cyan-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Sandboxed Sandbox Environment (Isolated Backend)"
              >
                <Bot className="w-2.5 h-2.5" />
                <span>Sandbox</span>
              </button>
              <button
                onClick={() => setMode('code')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors ${
                  mode === 'code' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Code"
              >
                <Code2 className="w-2.5 h-2.5" />
                <span>Code</span>
              </button>
              <button
                onClick={() => setMode('edit')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors ${
                  mode === 'edit' ? 'bg-indigo-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Edit"
              >
                <Edit2 className="w-2.5 h-2.5" />
                <span>Edit</span>
              </button>
              <button
                onClick={() => setMode('diff')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors relative ${
                  mode === 'diff' ? 'bg-amber-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Visual Side-by-side & Unified Diff Mode"
              >
                <ArrowRightLeft className="w-2.5 h-2.5" />
                <span>Diff</span>
                {art.previousCode && (
                  <span className="flex h-1 w-1 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1 w-1 bg-amber-400"></span>
                  </span>
                )}
              </button>
              <button
                onClick={() => setMode('timeline')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors relative ${
                  mode === 'timeline' ? 'bg-purple-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Riwayat Versi & Timeline Rollback"
              >
                <History className="w-2.5 h-2.5 text-purple-300" />
                <span>Timeline</span>
                {art.versions && art.versions.length > 0 && (
                  <span className="px-1 py-0.2 rounded-full text-[7px] font-bold bg-purple-950 text-purple-200 border border-purple-800/40">
                    {art.versions.length + 1}
                  </span>
                )}
              </button>
              <button
                onClick={() => setMode('verify')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors ${
                  mode === 'verify' ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Verify code using Verification Engine"
              >
                <ListTodo className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                <span>Verify</span>
                {(() => {
                  const checklist = verificationChecklists[art.id] || [];
                  const total = checklist.length;
                  const verified = checklist.filter((s) => s.checked).length;
                  if (total === 0) return null;
                  return (
                    <span className={`ml-0.5 px-1 py-0.2 rounded-full text-[7px] font-bold ${
                      verified === total ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/40' : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {verified}/{total}
                    </span>
                  );
                })()}
              </button>
              <button
                onClick={() => setMode('dependency_map')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors relative ${
                  mode === 'dependency_map' ? 'bg-fuchsia-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Peta Ketergantungan Berkas (Dependency Map)"
              >
                <Network className="w-2.5 h-2.5 text-fuchsia-300" />
                <span>Map</span>
              </button>
              <button
                onClick={() => setMode('branch_history')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors relative ${
                  mode === 'branch_history' ? 'bg-teal-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Silsilah & Riwayat Cabang (Branch Genealogy)"
              >
                <GitBranch className="w-2.5 h-2.5 text-teal-300" />
                <span>Branches</span>
                {art.isBranch && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                  </span>
                )}
              </button>
              <button
                onClick={() => setMode('deep_analysis')}
                className={`flex items-center gap-0.5 px-1.5 py-[1px] rounded font-medium transition-colors relative ${
                  mode === 'deep_analysis' ? 'bg-indigo-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Deep Analysis & Code Quality Audit"
              >
                <Brain className="w-2.5 h-2.5 text-indigo-300" />
                <span>Deep Analysis</span>
              </button>
            </div>

            {/* AI Reasoning Summary Toggle */}
            <button
              onClick={() => setShowRefactorReasoningPanel((prev) => !prev)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono font-medium transition-all ${
                showRefactorReasoningPanel || !!art.refactorNote
                  ? 'bg-purple-950/70 border border-purple-500/50 text-purple-300 shadow-sm shadow-purple-500/10'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Toggle AI Refactor Reasoning & Applied Architectural Principles"
            >
              <Sparkles className="w-3 h-3 text-purple-400" />
              <span>Reasoning</span>
              {art.refactorNote && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
              )}
            </button>

            {/* Reload Preview Button */}
            {(mode === 'preview' || mode === 'sandbox') && setRefreshKey && (
              <button
                onClick={() => setRefreshKey((prev) => prev + 1)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-950/40 border border-indigo-800/60 hover:bg-indigo-900/60 text-indigo-300 hover:text-white transition-all text-xs font-medium shadow-sm"
                title="Reload Live Preview"
              >
                <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                <span>Reload</span>
              </button>
            )}

            {/* AI Refactor Button */}
            {onUpdateArtifact && (
              <button
                onClick={() => handleTriggerRefactor(art)}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-amber-400 hover:text-amber-200 font-semibold text-xs font-mono transition-all shadow-sm shadow-amber-500/5 cursor-pointer"
                title="Deep Analysis - Comprehensive Code Audit"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Deep Analysis</span>
              </button>
            )}

            {/* Copy */}
            <button
              onClick={() => handleCopy(art, isSecondary)}
              className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors"
              title="Copy Code"
            >
              {copiedState ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>

            {/* Download */}
            <button
              onClick={() => handleDownload(art)}
              className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors"
              title="Download File"
            >
              <Download className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* AI Batch Refactor Reasoning Summary Panel (Collapsible / Dynamic) */}
        {showRefactorReasoningPanel && (
          <div className="p-3 bg-[#08080c] border-b border-zinc-800/80 shrink-0 max-h-72 overflow-y-auto">
            <BatchRefactorReasoningSummaryPanel
              artifact={art}
              allArtifacts={effectiveArtifacts}
            />
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 relative overflow-hidden bg-[#050505] font-mono text-[8px] flex flex-col" style={{ fontSize: '8px' }}>
          <div className="flex-1 relative overflow-hidden">
            {mode === 'code' ? (
              <div className="h-full overflow-auto p-4 leading-relaxed text-zinc-300 selection:bg-indigo-500/30" style={{ fontSize: 'inherit', lineHeight: '1.2' }}>
                {renderArtifactsEnginePanel(art)}
                <AnnotatedCodeRenderer code={art.code} />
              </div>
            ) : mode === 'edit' ? (
              <div className="h-full overflow-hidden flex flex-col bg-[#050505]">
                <textarea
                  value={editedCodes[art.id] ?? art.code}
                  onChange={(e) => handleCodeChange(art.id, art.filename || 'Artifact', e.target.value)}
                  className="flex-1 w-full p-4 bg-transparent text-zinc-300 font-mono text-[8px] resize-none focus:outline-none custom-scrollbar whitespace-pre"
                  style={{ fontSize: '8px', lineHeight: '1.2' }}
                  spellCheck={false}
                />
              </div>
            ) : mode === 'diff' ? (
              (() => {
                const currentCode = editedCodes[art.id] ?? art.code ?? '';
                const comparison = getArtifactComparisonBase(art, selectedDiffVersions[art.id]);
                const viewType = diffViewModes[art.id] || 'split';
                const filterType = diffHunkFilters[art.id] || 'all';
                const sideBySide = computeSideBySideDiff(comparison.oldCode, currentCode);
                const unified = computeUnifiedDiff(comparison.oldCode, currentCode);

                const availableVersions: { id: string; label: string; date?: string; type: string }[] = [];
                if (art.previousCode) {
                  availableVersions.push({
                    id: 'previous_refactor',
                    label: art.refactorNote ? `Sebelum Refactor: ${art.refactorNote}` : 'Versi Sebelum Batch Refactor',
                    type: 'batch_refactor',
                  });
                }
                if (art.versions && art.versions.length > 0) {
                  art.versions.forEach((v, idx) => {
                    availableVersions.push({
                      id: v.id,
                      label: `${v.label || `Versi ${idx + 1}`} (${new Date(v.timestamp).toLocaleTimeString()})`,
                      type: v.type || 'snapshot',
                    });
                  });
                }
                const matchInChat = allSessionMessages?.flatMap((m) => [...(m.artifacts || []), ...(m.variations?.flatMap((v) => v.artifacts || []) || [])]).filter((a) => a.filename === art.filename && a.id !== art.id).pop();
                if (matchInChat) {
                  availableVersions.push({
                    id: 'chat_history',
                    label: 'Versi Riwayat Chat Sesi',
                    type: 'chat',
                  });
                }

                // Filter side-by-side lines if changes-only filter active
                const displaySideBySideLines = filterType === 'changes'
                  ? sideBySide.lines.filter((l, idx, arr) => {
                      const isChanged = l.oldType === 'delete' || l.newType === 'add';
                      if (isChanged) return true;
                      // Keep 2 lines of context around changes
                      const prev1 = arr[idx - 1];
                      const prev2 = arr[idx - 2];
                      const next1 = arr[idx + 1];
                      const next2 = arr[idx + 2];
                      return (
                        (prev1 && (prev1.oldType === 'delete' || prev1.newType === 'add')) ||
                        (prev2 && (prev2.oldType === 'delete' || prev2.newType === 'add')) ||
                        (next1 && (next1.oldType === 'delete' || next1.newType === 'add')) ||
                        (next2 && (next2.oldType === 'delete' || next2.newType === 'add'))
                      );
                    })
                  : sideBySide.lines;

                // Filter unified lines if changes-only filter active
                const displayUnifiedLines = filterType === 'changes'
                  ? unified.lines.filter((l, idx, arr) => {
                      if (l.type === 'add' || l.type === 'delete') return true;
                      const prev1 = arr[idx - 1];
                      const prev2 = arr[idx - 2];
                      const next1 = arr[idx + 1];
                      const next2 = arr[idx + 2];
                      return (
                        (prev1 && prev1.type !== 'context') ||
                        (prev2 && prev2.type !== 'context') ||
                        (next1 && next1.type !== 'context') ||
                        (next2 && next2.type !== 'context')
                      );
                    })
                  : unified.lines;

                return (
                  <div className="h-full overflow-auto flex flex-col bg-[#050505] text-xs font-mono select-text">
                    {/* Refactor Banner & Diff Summary Header */}
                    <div className="p-3.5 bg-gradient-to-r from-zinc-950 via-[#0a0a12] to-zinc-950 border-b border-zinc-800/80 space-y-2.5 shrink-0">
                      {/* Top status line */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-zinc-100 font-sans text-xs">
                                {art.previousCode ? 'Batch Refactor Applied' : 'Visual Diff Inspector'}
                              </span>
                              {art.lastRefactorTimestamp && (
                                <span className="text-[10px] text-zinc-400 flex items-center gap-1 font-mono">
                                  <Clock className="w-3 h-3 text-zinc-500" />
                                  {new Date(art.lastRefactorTimestamp).toLocaleTimeString()}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 font-sans truncate max-w-md">
                              {art.refactorNote || 'Membandingkan kode aktif dengan versi sebelumnya.'}
                            </p>
                          </div>
                        </div>

                        {/* Diff Statistics Chips */}
                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1 shadow-sm">
                            +{sideBySide.stats.additions} Ditambah
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-rose-950/60 border border-rose-500/40 text-rose-300 font-bold flex items-center gap-1 shadow-sm">
                            -{sideBySide.stats.deletions} Dihapus
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400">
                            {sideBySide.stats.changes} Modifikasi
                          </span>
                        </div>
                      </div>

                      {/* Diff Control Toolbar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-900 text-xs">
                        {/* Target Version Selector */}
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                            <History className="w-3 h-3 text-zinc-400" />
                            <span>Bandingkan dengan:</span>
                          </span>
                          <div className="relative">
                            <select
                              value={selectedDiffVersions[art.id] || (availableVersions[0]?.id ?? 'previous_refactor')}
                              onChange={(e) => setSelectedDiffVersions((prev) => ({ ...prev, [art.id]: e.target.value }))}
                              className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-[11px] rounded-lg px-2.5 py-1 pr-6 focus:outline-none focus:border-amber-500 font-mono appearance-none cursor-pointer max-w-[220px] truncate"
                            >
                              {availableVersions.length > 0 ? (
                                availableVersions.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.label}
                                  </option>
                                ))
                              ) : (
                                <option value="default">Versi Asal</option>
                              )}
                            </select>
                            <ChevronDown className="w-3 h-3 text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        {/* View Mode & Filter Toggles */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Layout Toggle: Split vs Unified */}
                          <div className="flex p-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px]">
                            <button
                              onClick={() => setDiffViewModes((prev) => ({ ...prev, [art.id]: 'split' }))}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors ${
                                viewType === 'split' ? 'bg-amber-600/90 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                              title="Side-by-Side (Split) View"
                            >
                              <Columns className="w-3 h-3" />
                              <span>Split</span>
                            </button>
                            <button
                              onClick={() => setDiffViewModes((prev) => ({ ...prev, [art.id]: 'unified' }))}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors ${
                                viewType === 'unified' ? 'bg-amber-600/90 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                              title="Unified (Inline) View"
                            >
                              <FileDiff className="w-3 h-3" />
                              <span>Unified</span>
                            </button>
                          </div>

                          {/* Filter: All Lines vs Changes Only */}
                          <div className="flex p-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px]">
                            <button
                              onClick={() => setDiffHunkFilters((prev) => ({ ...prev, [art.id]: 'all' }))}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors ${
                                filterType === 'all' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                              title="Tampilkan semua baris kode"
                            >
                              <Layers className="w-3 h-3" />
                              <span>Semua</span>
                            </button>
                            <button
                              onClick={() => setDiffHunkFilters((prev) => ({ ...prev, [art.id]: 'changes' }))}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors ${
                                filterType === 'changes' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                              title="Hanya tampilkan blok baris yang berubah"
                            >
                              <Filter className="w-3 h-3" />
                              <span>Perubahan</span>
                            </button>
                          </div>

                          {/* Action: Copy Patch */}
                          <button
                            onClick={() => handleCopyDiffPatch(art, comparison.oldCode, currentCode)}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-all text-[11px] font-sans"
                            title="Salin unified diff patch ke clipboard"
                          >
                            <Copy className="w-3 h-3 text-zinc-400" />
                            <span>Salin Patch</span>
                          </button>

                          {/* Action: Revert to Previous */}
                          {comparison.oldCode && comparison.oldCode !== currentCode && (
                            <button
                              onClick={() => handleRevertArtifactToPrevious(art, comparison.oldCode, comparison.label)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 hover:text-white transition-all text-[11px] font-sans font-bold shadow-sm cursor-pointer"
                              title="Kembalikan kode ke versi basis yang dipilih"
                            >
                              <Undo2 className="w-3 h-3 text-rose-400" />
                              <span>Kembalikan Versi (Revert)</span>
                            </button>
                          )}

                          {/* Action: Accept & Done */}
                          <button
                            onClick={() => setMode('preview')}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-500 text-white transition-all text-[11px] font-sans font-bold shadow-sm cursor-pointer"
                            title="Tutup Diff dan Tinjau Live Preview"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Tinjau Preview</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Diff Viewport */}
                    <div className="flex-1 overflow-auto">
                      {sideBySide.stats.changes === 0 ? (
                        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
                          <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-emerald-400">
                            <CheckCircle2 className="w-8 h-8" />
                          </div>
                          <div className="space-y-1 max-w-sm">
                            <h4 className="font-bold text-zinc-200 font-sans text-sm">Kode Identik (Tidak Ada Perbedaan)</h4>
                            <p className="text-zinc-500 text-xs font-sans">
                              Kode pada berkas <span className="text-zinc-300 font-mono">{art.filename}</span> sama persis dengan versi basis yang dipilih.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 pt-2">
                            <button
                              onClick={() => setMode('code')}
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white font-sans text-xs font-medium"
                            >
                              Buka Editor Kode
                            </button>
                            {onUpdateArtifact && (
                              <button
                                onClick={() => handleTriggerRefactor(art)}
                                className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-sans text-xs font-bold flex items-center gap-1"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                Run Deep Analysis
                              </button>
                            )}
                          </div>
                        </div>
                      ) : viewType === 'split' ? (
                        /* Side-by-Side Dual Pane */
                        <div className="flex flex-col min-w-full">
                          {/* Column Headers */}
                          <div className="grid grid-cols-2 bg-[#0a0a0f] border-b border-zinc-800 text-[11px] font-semibold text-zinc-400 px-3 py-1.5 sticky top-0 z-10 font-sans">
                            <div className="flex items-center gap-1.5 text-rose-400 truncate">
                              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                              <span className="truncate">Basis: {comparison.label}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-emerald-400 pl-4 border-l border-zinc-800 truncate">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                              <span className="truncate">Hasil Refactor: {art.filename}</span>
                            </div>
                          </div>

                          {/* Lines Grid */}
                          <div className="divide-y divide-zinc-900/40">
                            {displaySideBySideLines.map((line, lIdx) => (
                              <div key={lIdx} className="grid grid-cols-2 text-[11px] leading-5 font-mono select-text group hover:bg-zinc-900/30">
                                {/* Left (Old / Deletion) */}
                                <div
                                  className={`px-2 py-0.5 flex items-start overflow-x-auto ${
                                    line.oldType === 'delete'
                                      ? 'bg-rose-950/30 text-rose-300 border-l-2 border-rose-500 selection:bg-rose-900/50'
                                      : line.oldType === 'empty'
                                      ? 'bg-zinc-950/30 text-zinc-800'
                                      : 'bg-transparent text-zinc-400'
                                  }`}
                                >
                                  <span className="w-8 shrink-0 text-right pr-3 text-zinc-600 select-none font-mono text-[10px]">
                                    {line.oldLineNo || ''}
                                  </span>
                                  <span className="whitespace-pre flex-1 font-mono">{line.oldText ?? ''}</span>
                                </div>

                                {/* Right (New / Addition) */}
                                <div
                                  className={`px-2 py-0.5 flex items-start border-l border-zinc-800/80 overflow-x-auto ${
                                    line.newType === 'add'
                                      ? 'bg-emerald-950/30 text-emerald-300 border-l-2 border-emerald-500 selection:bg-emerald-900/50'
                                      : line.newType === 'empty'
                                      ? 'bg-zinc-950/30 text-zinc-800'
                                      : 'bg-transparent text-zinc-300'
                                  }`}
                                >
                                  <span className="w-8 shrink-0 text-right pr-3 text-zinc-600 select-none font-mono text-[10px]">
                                    {line.newLineNo || ''}
                                  </span>
                                  <span className="whitespace-pre flex-1 font-mono">{line.newText ?? ''}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        /* Unified Patch Pane */
                        <div className="flex flex-col min-w-full">
                          {/* Patch Header */}
                          <div className="bg-[#0a0a0f] border-b border-zinc-800 text-[11px] font-mono text-zinc-400 px-3 py-1.5 sticky top-0 z-10 flex items-center justify-between">
                            <span className="text-zinc-300 font-semibold font-sans">
                              Patch Unified: --- a/{comparison.label} +++ b/{art.filename}
                            </span>
                            <span className="text-zinc-500 text-[10px]">
                              {displayUnifiedLines.length} baris ditampilkan
                            </span>
                          </div>

                          {/* Unified Rows */}
                          <div className="divide-y divide-zinc-900/40">
                            {displayUnifiedLines.map((line, lIdx) => (
                              <div
                                key={lIdx}
                                className={`flex items-start text-[11px] leading-5 font-mono px-2 py-0.5 overflow-x-auto ${
                                  line.type === 'add'
                                    ? 'bg-emerald-950/30 text-emerald-300 border-l-2 border-emerald-500'
                                    : line.type === 'delete'
                                    ? 'bg-rose-950/30 text-rose-300 border-l-2 border-rose-500'
                                    : 'bg-transparent text-zinc-400'
                                }`}
                              >
                                <span className="w-8 shrink-0 text-right pr-2 text-zinc-600 select-none text-[10px]">
                                  {line.oldLineNo || ''}
                                </span>
                                <span className="w-8 shrink-0 text-right pr-2 text-zinc-600 select-none text-[10px]">
                                  {line.newLineNo || ''}
                                </span>
                                <span
                                  className={`w-5 shrink-0 text-center font-bold select-none ${
                                    line.type === 'add'
                                      ? 'text-emerald-400'
                                      : line.type === 'delete'
                                      ? 'text-rose-400'
                                      : 'text-zinc-700'
                                  }`}
                                >
                                  {line.type === 'add' ? '+' : line.type === 'delete' ? '-' : ' '}
                                </span>
                                <span className="whitespace-pre flex-1">{line.text}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : mode === 'verify' ? (
              <div className="h-full overflow-auto bg-[#050505] text-zinc-300 font-sans flex flex-col min-h-0 selection:bg-emerald-500/20">
                {/* Brand Header Banner */}
                <div className="p-5 bg-gradient-to-r from-zinc-950 to-zinc-900 border-b border-zinc-800/80 shrink-0">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-2xl border transition-all ${
                      (() => {
                        const checklist = verificationChecklists[art.id] || [];
                        const total = checklist.length;
                        const verified = checklist.filter((s) => s.checked).length;
                        return total > 0 && verified === total
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/10'
                          : 'bg-zinc-900/50 border-zinc-800 text-zinc-400';
                      })()
                    }`}>
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-zinc-100 tracking-wide">ANTIGRAVITY VERIFICATION ENGINE</h3>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-900/50 font-mono text-[9px] uppercase tracking-wider">
                          v1.4 Compliance
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                        Parses AST patterns, style rules, and interactive modules. Validate checklists before session log commits.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress bar and checklist area */}
                <div className="flex-1 p-5 space-y-6 overflow-auto">
                  {/* Progress Indicator Card */}
                  {(() => {
                    const checklist = verificationChecklists[art.id] || [];
                    const total = checklist.length;
                    const verified = checklist.filter((s) => s.checked).length;
                    const percent = total > 0 ? Math.round((verified / total) * 100) : 0;
                    return (
                      <div className="bg-[#0a0a0f] border border-zinc-800/60 rounded-xl p-4.5 space-y-3.5 shadow-sm">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-zinc-400 uppercase tracking-wider font-semibold">Verification Progress</span>
                          <span className="text-zinc-200 font-bold">{percent}% ({verified}/{total} Passed)</span>
                        </div>
                        {/* Progress Bar Track */}
                        <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/40">
                          <div
                            className={`h-full transition-all duration-500 ${
                              percent === 100 ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-indigo-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>

                        {/* Status Label */}
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono">Compliance Status:</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            percent === 100
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/30'
                              : percent > 0
                              ? 'bg-amber-950/60 text-amber-300 border border-amber-800/30'
                              : 'bg-zinc-900 text-zinc-500 border border-zinc-800/60'
                          }`}>
                            {percent === 100 ? 'PASSED & AUDITED' : percent > 0 ? 'IN PROGRESS' : 'AWAITING RUN'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Checklist Section */}
                  <div className="space-y-3.5">
                    {/* Code Analyzer Section */}
                    <div className="bg-[#0a0a0f] border border-zinc-800/60 rounded-xl p-4">
                      <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400 font-semibold mb-3">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span>Static Code Analysis</span>
                      </div>
                      <CodeAnalyzer code={art.code} />
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                      <ListTodo className="w-4 h-4 text-emerald-400" />
                      <span>Code Verification Checklist</span>
                    </div>

                    <div className="space-y-2.5">
                      {(verificationChecklists[art.id] || []).map((step) => {
                        let categoryBg = 'bg-zinc-900 border-zinc-800 text-zinc-400';
                        if (step.category === 'syntax') categoryBg = 'bg-blue-950/60 border-blue-900/30 text-blue-300';
                        else if (step.category === 'interactive') categoryBg = 'bg-purple-950/60 border-purple-900/30 text-purple-300';
                        else if (step.category === 'styling') categoryBg = 'bg-amber-950/60 border-amber-900/30 text-amber-300';
                        else if (step.category === 'logic') categoryBg = 'bg-rose-950/60 border-rose-900/30 text-rose-300';

                        return (
                          <div
                            key={step.id}
                            onClick={() => handleToggleStep(art.id, step.id)}
                            className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer select-none group ${
                              step.checked
                                ? 'bg-zinc-900/40 border-emerald-500/20 text-zinc-200'
                                : 'bg-zinc-950/80 border-zinc-900/80 hover:bg-zinc-900/20 text-zinc-400 hover:text-zinc-300'
                            }`}
                          >
                            {/* Checkbox Icon */}
                            <div className={`mt-0.5 p-0.5 rounded border transition-colors shrink-0 ${
                              step.checked
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : 'bg-zinc-900 border-zinc-800 group-hover:border-zinc-700 text-transparent'
                            }`}>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>

                            {/* Details */}
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[11px] font-bold ${step.checked ? 'text-zinc-200 line-through opacity-70' : 'text-zinc-200'}`}>
                                  {step.title}
                                </span>
                                <span className={`px-1.5 py-0.2 rounded font-mono text-[9px] uppercase tracking-wide border ${categoryBg}`}>
                                  {step.category}
                                </span>
                                {step.autoDetected && (
                                  <span className="text-[9px] text-indigo-400 font-mono italic">
                                    [Auto-detected]
                                  </span>
                                )}
                              </div>
                              <p className={`text-xs ${step.checked ? 'text-zinc-500 line-through opacity-60' : 'text-zinc-400'} leading-relaxed font-sans`}>
                                {step.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}

                      {(!verificationChecklists[art.id] || verificationChecklists[art.id].length === 0) && (
                        <div className="p-8 text-center text-zinc-500 bg-[#07070a] rounded-xl border border-dashed border-zinc-800">
                          No test steps generated for this asset type.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Manual Test Steps Form */}
                  <div className="bg-[#08080c]/50 border border-zinc-900 rounded-xl p-4.5 space-y-3.5">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider">
                      <Plus className="w-4 h-4 text-emerald-400" />
                      <span>Add Manual Verification Check</span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] uppercase font-semibold text-zinc-500 font-mono mb-1">
                          Test Case Title / Objective
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Test responsive container on mobile layout viewport"
                          value={customTitle}
                          onChange={(e) => setCustomTitle(e.target.value)}
                          className="w-full bg-zinc-900 border border-zinc-800/80 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500/60 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase font-semibold text-zinc-500 font-mono mb-1">
                          Objective / Detailed Instructions (Optional)
                        </label>
                        <textarea
                          placeholder="Describe manual verification requirements, key items, or specific criteria..."
                          value={customDesc}
                          onChange={(e) => setCustomDesc(e.target.value)}
                          rows={2}
                          className="w-full bg-zinc-900 border border-zinc-800/80 rounded-lg p-3 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500/60 font-sans resize-none"
                        />
                      </div>

                      <button
                        onClick={() => handleAddCustomStep(art.id)}
                        disabled={!customTitle.trim()}
                        className={`w-full py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold font-sans transition-all border cursor-pointer ${
                          customTitle.trim()
                            ? 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-200'
                            : 'bg-zinc-900/50 border-zinc-900/50 text-zinc-600 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Custom Checklist Item</span>
                      </button>
                    </div>
                  </div>

                  {/* Direct Commit to Session Log Block */}
                  <div className="bg-[#07070a] border border-zinc-800/60 rounded-xl p-5 space-y-4 shadow-sm relative overflow-hidden">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-zinc-200">Commit Verification to Session Log</h4>
                      <p className="text-[11px] text-zinc-400 font-mono leading-relaxed">
                        Finalize this test execution and append the verification results as a certified artifact audit entry inside the session log.
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleCommitVerification(art)}
                        disabled={!onUpdateArtifact || (verificationChecklists[art.id] || []).length === 0}
                        className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-bold font-sans transition-all border cursor-pointer ${
                          !onUpdateArtifact || (verificationChecklists[art.id] || []).length === 0
                            ? 'bg-zinc-800 border-zinc-800 text-zinc-500 cursor-not-allowed'
                            : (verificationChecklists[art.id] || []).every((s) => s.checked)
                            ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                            : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Commit Verified Artifact Status</span>
                      </button>
                    </div>

                    {isCommitSuccess[art.id] && (
                      <div className="flex items-center gap-2 p-2.5 px-3.5 bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs font-sans animate-in fade-in slide-in-from-bottom-2 duration-200">
                        <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                        <span className="font-medium">Artifact successfully verified and committed to the session log!</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : mode === 'deep_analysis' ? (
              <DeepAnalysisAuditView artifact={art} />
            ) : mode === 'branch_history' ? (
              renderBranchHistory(art, setMode, isSecondary)
            ) : mode === 'dependency_map' ? (
              <div className="h-full overflow-auto bg-[#050505] text-zinc-300 font-sans flex flex-col min-h-0 p-6 space-y-6">
                <DependencyRelationshipMap
                  artifacts={effectiveArtifacts}
                  onSelectRefactorGroup={(filenames, _preset) => {
                    // Navigate to first artifact in the suggested refactor group
                    const targetArt = effectiveArtifacts.find(a => filenames.includes(a.filename) || filenames.includes(a.id));
                    if (targetArt) {
                      if (isSecondary) setSecondaryId(targetArt.id);
                      else setSelectedId(targetArt.id);
                      setMode('code');
                    }
                  }}
                />
              </div>
            ) : mode === 'timeline' ? (
              renderTimelineView(art, setMode)
            ) : mode === 'sandbox' ? (
              <div className="h-full flex flex-col bg-[#050505]">
                {/* Sandbox Toolbar */}
                <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/60 bg-[#0a0a0c] shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyan-950/40 border border-cyan-800/40 text-cyan-400 font-mono text-[9px] uppercase tracking-wider font-bold">
                      <Bot className="w-3 h-3" />
                      <span>Isolated Sandbox Environment</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Throttling Selector */}
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900/80 border border-zinc-800 text-[9px] font-mono">
                      <span className="text-zinc-500 uppercase tracking-tighter">Network:</span>
                      <select
                        value={sandboxThrottling}
                        onChange={(e) => {
                          const val = e.target.value as NetworkThrottling;
                          setSandboxThrottling(val);
                          onThrottlingChange?.(val);
                        }}
                        className="bg-transparent text-zinc-300 focus:outline-none cursor-pointer hover:text-cyan-400 transition-colors"
                      >
                        <option value="none" className="bg-zinc-900">No Throttling</option>
                        <option value="fast3g" className="bg-zinc-900">Fast 3G</option>
                        <option value="slow3g" className="bg-zinc-900">Slow 3G</option>
                        <option value="offline" className="bg-zinc-900">Offline</option>
                      </select>
                    </div>

                    <div className="w-[1px] h-3 bg-zinc-800 mx-1"></div>

                    {/* Clear Console */}
                    <button
                      onClick={() => setTerminalLogs([])}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-all text-[9px] font-mono uppercase tracking-wider font-bold"
                      title="Clear Sandbox Console Logs"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Clear Console</span>
                    </button>

                    {/* Refresh */}
                    <button
                      onClick={() => setRefreshKey((prev) => prev + 1)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-cyan-400 transition-all text-[9px] font-mono uppercase tracking-wider font-bold"
                      title="Reset Sandbox Session"
                    >
                      <RotateCw className="w-2.5 h-2.5" />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Sandbox Frame */}
                <div className="flex-1 relative">
                  <iframe
                    key={`${refreshKey}-sandbox-${sandboxThrottling}`}
                    title={`Artifact Sandbox Environment ${art.filename}`}
                    srcDoc={renderPreviewContent(art, true, sandboxThrottling)}
                    className="w-full h-full border-0 bg-[#050505]"
                    sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-forms"
                  />
                </div>
              </div>
            ) : (
              <iframe
                key={refreshKey}
                title={`Artifact Sandbox ${art.filename}`}
                srcDoc={renderPreviewContent(art)}
                className="w-full h-full border-0 bg-[#050505]"
                sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-forms"
              />
            )}
          </div>

          {/* Embedded Terminal Panel */}
          {isTerminalOpen && (
            <div className="h-44 border-t border-zinc-800 bg-[#0a0a0e] flex flex-col font-mono text-xs select-none shrink-0">
              {/* Terminal Header */}
              <div className="px-3 py-1.5 bg-[#0e0e13] border-b border-zinc-800/80 flex items-center justify-between text-zinc-400">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="font-semibold text-zinc-200 text-[11px] uppercase tracking-wider">Console & Debug Logs</span>
                  <div className="flex items-center gap-1.5 ml-2">
                    <button
                      onClick={() => setTerminalFilter('all')}
                      className={`px-2 py-0.5 rounded text-[10px] ${terminalFilter === 'all' ? 'bg-indigo-600 text-white font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
                    >
                      All ({terminalLogs.length})
                    </button>
                    <button
                      onClick={() => setTerminalFilter('error')}
                      className={`px-2 py-0.5 rounded text-[10px] ${terminalFilter === 'error' ? 'bg-rose-600 text-white font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
                    >
                      Errors ({errorCount})
                    </button>
                    <button
                      onClick={() => setTerminalFilter('warn')}
                      className={`px-2 py-0.5 rounded text-[10px] ${terminalFilter === 'warn' ? 'bg-amber-600 text-white font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
                    >
                      Warnings ({warningCount})
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setTerminalLogs([])}
                    className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    title="Clear Logs"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => setIsTerminalOpen(false)}
                    className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    title="Close Terminal"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Terminal Logs Output */}
              <div ref={terminalScrollRef} className="flex-1 overflow-auto p-2.5 space-y-1 bg-[#060609] text-[11px]">
                {filteredLogs.map((log) => {
                  let textColor = 'text-zinc-300';
                  let bgBg = 'bg-transparent';
                  if (log.type === 'error') {
                    textColor = 'text-rose-400 font-medium';
                    bgBg = 'bg-rose-950/20 border border-rose-900/30 rounded p-1';
                  } else if (log.type === 'warn') {
                    textColor = 'text-amber-300';
                    bgBg = 'bg-amber-950/20 border border-amber-900/30 rounded p-1';
                  } else if (log.type === 'info') {
                    textColor = 'text-sky-300';
                  }

                  return (
                    <div key={log.id} className={`flex items-start gap-2 font-mono leading-relaxed ${bgBg}`}>
                      <span className="text-zinc-600 text-[10px] select-none shrink-0 pt-0.5">{log.timestamp}</span>
                      <span className={`px-1 rounded text-[9px] uppercase font-bold shrink-0 pt-0.5 ${
                        log.type === 'error' ? 'bg-rose-900/50 text-rose-300' :
                        log.type === 'warn' ? 'bg-amber-900/50 text-amber-300' :
                        log.type === 'info' ? 'bg-sky-900/50 text-sky-300' :
                        'bg-zinc-800 text-zinc-400'
                      }`}>
                        {log.type}
                      </span>
                      <span className={`break-all whitespace-pre-wrap ${textColor}`}>{log.message}</span>
                    </div>
                  );
                })}

                {filteredLogs.length === 0 && (
                  <div className="text-zinc-600 italic text-center py-4">
                    Belum ada log konsol. Jalankan atau interaksikan dengan pratinjau aplikasi untuk melihat output console.log / error.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pane Footer Info */}
        <div className="px-3 py-1.5 border-t border-zinc-800/60 bg-[#0a0a0c] text-[10px] text-zinc-500 flex justify-between items-center font-mono uppercase tracking-wider">
          <span>{art.language || 'text'}</span>
          <span>{art.code.length} bytes</span>
        </div>
      </div>
    );
  };

  if (artifacts.length === 0) {
    return (
      <div className="h-full flex flex-col bg-[#080808] border-l border-zinc-800/60 text-zinc-200 font-sans shadow-2xl relative">
        {/* Top Global Header Controls */}
        <div className="flex items-center justify-between p-3 border-b border-zinc-800/80 bg-[#0a0a0d] gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <Code2 className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-zinc-300">Live Code Workspace</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors"
            title="Tutup Panel Preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Empty State Body */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#050505]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-950/40 border border-indigo-800/40 flex items-center justify-center mb-4 shadow-lg shadow-indigo-950/30">
            <Code2 className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-base font-bold text-zinc-100 mb-2 font-sans">Belum Ada Kode di Sesi Ini</h3>
          <p className="text-xs text-zinc-400 max-w-sm leading-relaxed mb-6 font-sans">
            Sesi obrolan ini belum memiliki kode yang dihasilkan. Silakan ketik permintaan di chat untuk membuat aplikasi web, komponen React, atau file kode.
          </p>
          {onLoadDefaultArtifact && (
            <button
              onClick={onLoadDefaultArtifact}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md hover:shadow-indigo-500/20 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Muat Demo Starter SEMPATIN</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[var(--theme-artifact-bg)] border-l border-[var(--theme-border)] text-zinc-200 font-sans shadow-2xl relative">
      {/* Top Global Header Controls */}
      <div className="flex items-center justify-between p-3 border-b border-[var(--theme-border)] bg-[var(--theme-artifact-header)] gap-2 flex-wrap sm:flex-nowrap">
        {/* Single Mode File Tabs (if not in split view) */}
        {!isSplitView ? (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-[60%] sm:max-w-[55%]">
            {artifacts.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-all whitespace-nowrap border ${
                  selectedId === a.id
                    ? 'bg-zinc-800 text-white border-zinc-700 shadow-sm font-semibold'
                    : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                <FileCode className="w-3.5 h-3.5 text-indigo-400" />
                <span className="truncate max-w-[120px]">{a.filename || 'Artifact'}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-300 font-semibold">
            <Columns className="w-4 h-4 text-indigo-400" />
            <span>Side-by-Side Split View</span>
            <span className="text-[10px] text-zinc-500 font-normal hidden sm:inline">
              ({artifacts.length} artifacts active)
            </span>
          </div>
        )}

        {/* Global Toolbar Action Buttons */}
        <div className="flex items-center gap-1.5 ml-auto">
          {/* Artifact Branching Control */}
          <button
            onClick={() => setShowBranchMenu(!showBranchMenu)}
            className={`p-1.5 rounded-lg border transition-all ${
              showBranchMenu || primaryArtifact?.isBranch
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Artifact Branching"
          >
            <GitBranch className="w-4 h-4" />
          </button>

          {primaryArtifact?.isBranch && (
            <button
              onClick={handleMerge}
              className="p-1.5 rounded-lg border bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white transition-all shadow-lg"
              title="Merge to Main"
            >
              <GitMerge className="w-4 h-4" />
            </button>
          )}

          {primaryArtifact?.isBranch && (
            <button
              onClick={() => setCompareMode(!compareMode)}
              className={`p-1.5 rounded-lg border transition-all ${
                compareMode
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
              title="Compare Side-by-Side"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          )}

          {/* Real-Time Accessibility Health Score Badge */}
          <div className="relative">
            <button
              onClick={() => setIsA11yDrawerOpen(!isA11yDrawerOpen)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all cursor-pointer ${
                a11yHealthReport.passed
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50 hover:border-emerald-400'
                  : a11yHealthReport.criticalCount > 0
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/50 hover:border-rose-400'
                  : 'bg-amber-950/40 border-amber-500/40 text-amber-300 hover:bg-amber-900/50 hover:border-amber-400'
              }`}
              title="Real-Time Accessibility Health Score (WCAG 2.1 AA)"
            >
              <span className={`w-2 h-2 rounded-full ${
                a11yHealthReport.passed ? 'bg-emerald-400 animate-pulse' : a11yHealthReport.criticalCount > 0 ? 'bg-rose-400 animate-ping' : 'bg-amber-400'
              }`} />
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="font-bold">A11Y: {a11yHealthReport.score}%</span>
              <span className="text-[10px] opacity-80 hidden md:inline">
                {a11yHealthReport.passed ? '• WCAG AA' : `• ${a11yHealthReport.issues.length} Issues`}
              </span>
            </button>

            {/* Accessibility Diagnostics Dropdown Drawer */}
            {isA11yDrawerOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-[#0c0e14] border border-zinc-700/80 rounded-2xl shadow-2xl p-4 z-50 text-xs font-mono space-y-3 backdrop-blur-xl animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-zinc-100">Accessibility Health Audit</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    a11yHealthReport.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {a11yHealthReport.score}% Score
                  </span>
                </div>

                <p className="text-[11px] text-zinc-400">
                  Real-time WCAG 2.1 AA heuristics evaluating active artifact markup, keyboard focus order, color contrast, and assistive ARIA tags.
                </p>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {a11yHealthReport.issues.length === 0 ? (
                    <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-emerald-300 text-center flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>All WCAG 2.1 AA Accessibility Checks Passed!</span>
                    </div>
                  ) : (
                    a11yHealthReport.issues.map((issue) => (
                      <div
                        key={issue.id}
                        className={`p-2.5 rounded-xl border space-y-1 ${
                          issue.severity === 'critical'
                            ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                            : 'bg-amber-950/20 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[10px] uppercase">{issue.rule}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                            {issue.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-200">{issue.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500">Live Linter Heuristics</span>
                  <button
                    type="button"
                    onClick={() => setIsA11yDrawerOpen(false)}
                    className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Auto Sync Toggle */}
          <button
            onClick={() => setIsAutoSyncEnabled(!isAutoSyncEnabled)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all ${
              isAutoSyncEnabled
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 font-semibold shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title={isAutoSyncEnabled ? 'Auto-Sync is ON' : 'Auto-Sync is OFF'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isAutoSyncEnabled ? 'animate-spin-slow text-emerald-400' : 'text-zinc-500'}`} />
            <span className="hidden sm:inline">Auto-Sync</span>
          </button>
          
          {/* File Explorer Toggle */}
          <button
            onClick={() => setIsFileExplorerOpen(!isFileExplorerOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all ${
              isFileExplorerOpen
                ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 font-semibold shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Toggle File Explorer Sidebar"
          >
            <FolderTree className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Explorer</span>
          </button>

          {/* Terminal Toggle Button */}
          <button
            onClick={() => setIsTerminalOpen(!isTerminalOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all ${
              isTerminalOpen
                ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 font-semibold shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Toggle Embedded Debug Terminal"
          >
            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Terminal</span>
            {errorCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                {errorCount}
              </span>
            )}
          </button>

          {/* Global Reload Button */}
          <button
            onClick={() => {
              setRefreshKeyPrimary((prev) => prev + 1);
              setRefreshKeySecondary((prev) => prev + 1);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/40 text-indigo-200 transition-all text-xs font-mono font-medium"
            title="Reload Preview Frame"
          >
            <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
            <span>Reload</span>
          </button>

          {/* Side-by-Side Split View Toggle */}
          <button
            onClick={() => setIsSplitView(!isSplitView)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all ${
              isSplitView
                ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 font-semibold shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Toggle Side-by-Side Split View"
          >
            <Columns className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Split View</span>
          </button>

          {/* Swap Split Panes */}
          {isSplitView && (
            <button
              onClick={handleSwapSplit}
              className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
              title="Swap Left and Right Panes"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Enlarge / Fullscreen View Toggle */}
          {onToggleEnlarge && (
            <button
              onClick={onToggleEnlarge}
              className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors hidden sm:block"
              title={isEnlarged ? 'Restore Normal View' : 'Enlarge Preview View'}
            >
              {isEnlarged ? <Minimize2 className="w-3.5 h-3.5 text-indigo-400" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}

          {/* Close Panel Button */}
          <button
            onClick={onClose}
            className="p-1.5 rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Close Panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace Body Container with File Explorer */}
      <div className="flex-1 overflow-hidden relative flex">
        {/* File Explorer Sidebar */}
        {isFileExplorerOpen && (
          <div className="w-52 sm:w-60 bg-[#0a0a0e] border-r border-zinc-800/80 flex flex-col shrink-0 text-xs font-mono select-none z-10">
            {/* Explorer Header */}
            <div className="p-2.5 px-3 border-b border-zinc-800/80 flex items-center justify-between text-zinc-400">
              <div className="flex items-center gap-2 font-semibold text-zinc-200">
                <FolderTree className="w-3.5 h-3.5 text-indigo-400" />
                <span className="uppercase text-[11px] tracking-wider">File Explorer</span>
              </div>
              <span className="text-[10px] text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                {effectiveArtifacts.length} {effectiveArtifacts.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            {/* Filter Search Input */}
            <div className="p-2 border-b border-zinc-800/60">
              <div className="relative flex items-center">
                <Search className="w-3 h-3 text-zinc-500 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari file..."
                  value={fileSearch}
                  onChange={(e) => setFileSearch(e.target.value)}
                  className="w-full bg-zinc-900/90 border border-zinc-800/80 rounded px-2 py-1 pl-7 text-[11px] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/60 font-mono"
                />
                {fileSearch && (
                  <button
                    onClick={() => setFileSearch('')}
                    className="absolute right-2 text-zinc-500 hover:text-zinc-300 text-[10px]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* File List / Tree View */}
            <div className="flex-1 overflow-auto p-2 space-y-1">
              {/* Virtual Root Folder */}
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] px-1.5 py-1 font-semibold">
                <ChevronDown className="w-3 h-3 text-indigo-400" />
                <Folder className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/20" />
                <span className="text-zinc-300">project / src</span>
              </div>

              {/* Artifact Files */}
              <div className="pl-3 space-y-0.5 border-l border-zinc-800/60 ml-2">
                {filteredArtifacts.map((art) => {
                  const isSelected = selectedId === art.id;
                  const ext = art.filename?.split('.').pop() || art.language || 'tsx';
                  return (
                    <div
                      key={art.id}
                      onClick={() => setSelectedId(art.id)}
                      className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-indigo-600/20 border border-indigo-500/40 text-white font-medium shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/80 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                        <span className="truncate text-[11px]">{art.filename || 'Artifact.tsx'}</span>
                      </div>
                      <span className={`text-[9px] px-1 py-0.2 rounded uppercase font-mono border ${
                        ext === 'tsx' || ext === 'jsx' ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800/50' :
                        ext === 'css' ? 'bg-blue-950/60 text-blue-300 border-blue-800/50' :
                        ext === 'json' ? 'bg-amber-950/60 text-amber-300 border-amber-800/50' :
                        'bg-zinc-800/80 text-zinc-400 border-zinc-700/60'
                      }`}>
                        .{ext}
                      </span>
                    </div>
                  );
                })}

                {filteredArtifacts.length === 0 && (
                  <div className="p-3 text-center text-[11px] text-zinc-500 italic">
                    File tidak ditemukan
                  </div>
                )}
              </div>
            </div>

            {/* Footer status */}
            <div className="p-2 border-t border-zinc-800/60 bg-[#08080c] text-[10px] text-zinc-500 flex items-center justify-between font-mono">
              <span>Status: Ready</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Active
              </span>
            </div>
          </div>
        )}

        {/* Content Panes */}
        <div className="flex-1 overflow-hidden h-full">
          {isSplitView ? (
            <div className="grid grid-cols-1 md:grid-cols-2 h-full divide-y md:divide-y-0 md:divide-x divide-zinc-800/80">
              {/* Left Pane */}
              {renderSinglePane(
                primaryArtifact,
                activeTab,
                setActiveTab,
                copiedPrimary,
                false,
                refreshKeyPrimary,
                setRefreshKeyPrimary
              )}

              {/* Right Pane */}
              {renderSinglePane(
                secondaryArtifact,
                secondaryActiveTab,
                setSecondaryActiveTab,
                copiedSecondary,
                true,
                refreshKeySecondary,
                setRefreshKeySecondary
              )}
            </div>
          ) : (
            renderSinglePane(
              primaryArtifact,
              activeTab,
              setActiveTab,
              copiedPrimary,
              false,
              refreshKeyPrimary,
              setRefreshKeyPrimary
            )
          )}
        </div>
      </div>

      {/* Floating Quick-Fix Action Bar */}
      {(lintIssues.length > 0 || errorCount > 0) && !quickFixIgnored && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-40 animate-in slide-in-from-bottom-5 duration-300 max-w-4xl w-full px-4">
          {/* Popover Drawer for Detailed Linter Diagnostics */}
          {isLinterDetailsOpen && (
            <div className="mb-3 bg-zinc-950/95 border border-rose-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-xl space-y-3 font-mono text-xs animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="font-bold text-zinc-100">
                    Code Quality Linter Diagnostics ({lintIssues.length} {lintIssues.length === 1 ? 'issue' : 'issues'})
                  </span>
                </div>
                <button
                  onClick={() => setIsLinterDetailsOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
                {lintIssues.map((issue, idx) => (
                  <div
                    key={issue.id || idx}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      issue.type === 'error'
                        ? 'bg-rose-950/30 border-rose-900/50 text-rose-200'
                        : 'bg-amber-950/30 border-amber-900/50 text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate max-w-md">
                      <span className="font-bold text-indigo-400 shrink-0">Line {issue.line}:</span>
                      <span className="truncate">{issue.message}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {issue.category === 'missing_import' && (
                        <button
                          onClick={handleQuickFixMissingImport}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold uppercase transition-all shadow-sm flex items-center gap-1"
                        >
                          <PackagePlus className="w-3 h-3" />
                          Fix Import
                        </button>
                      )}
                      {issue.category === 'syntax' && (
                        <button
                          onClick={handleQuickFixAutoSyntax}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase transition-all shadow-sm flex items-center gap-1"
                        >
                          <Wand2 className="w-3 h-3" />
                          Fix Syntax
                        </button>
                      )}
                      <button
                        onClick={() => handleQuickFixSuppressWarning(issue.line)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold uppercase border border-zinc-700 transition-all"
                      >
                        Suppress
                      </button>
                    </div>
                  </div>
                ))}

                {lintIssues.length === 0 && errorCount > 0 && (
                  <div className="p-3 bg-rose-950/20 border border-rose-900/30 rounded-xl text-xs text-rose-300">
                    Terminal execution reported runtime errors. Use Auto-Fix Syntax or inspect terminal output.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Floating Action Pill Bar */}
          <div className="bg-zinc-950/95 border border-rose-500/40 backdrop-blur-xl rounded-2xl shadow-2xl shadow-rose-950/50 p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping absolute"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold font-mono text-zinc-100">Code Quality Linter Alert</span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 font-mono text-[9px] font-bold">
                    {lintIssues.length > 0 ? `${lintIssues.length} Issues` : `${errorCount} Errors`}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 font-mono truncate max-w-sm sm:max-w-md mt-0.5">
                  {lintIssues[0]?.message || 'Static code analysis highlighted errors in active artifact.'}
                </p>
              </div>
            </div>

            {/* Context-Aware One-Click Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleQuickFixAutoSyntax}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-950/50 flex items-center gap-1.5"
                title="Auto-fix syntax errors, double semicolons, and debug statements"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Fix Syntax</span>
              </button>

              <button
                onClick={handleQuickFixMissingImport}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-950/50 flex items-center gap-1.5"
                title="Auto-detect and insert missing React hook, motion, or Lucide imports"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                <span>Add Missing Import</span>
              </button>

              <button
                onClick={() => handleQuickFixSuppressWarning()}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                title="Suppress linter warning with eslint-disable-next-line comment"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Suppress Warning</span>
              </button>

              <button
                onClick={() => setIsLinterDetailsOpen(!isLinterDetailsOpen)}
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                title="View Linter Diagnostics List"
              >
                <ChevronUp className={`w-4 h-4 transition-transform ${isLinterDetailsOpen ? 'rotate-180' : ''}`} />
              </button>

              <button
                onClick={() => setQuickFixIgnored(true)}
                className="p-1.5 rounded-xl hover:bg-rose-900/30 text-rose-400 hover:text-rose-300 transition-colors"
                title="Dismiss Quick-Fix Bar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick-Fix Applied Toast Notification */}
      <AnimatePresence>
        {quickFixToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-50 bg-emerald-950/95 border border-emerald-500/40 text-emerald-200 px-4 py-2.5 rounded-2xl text-xs font-mono font-bold shadow-2xl backdrop-blur-xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 animate-bounce" />
            <span>{quickFixToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Refactor Dialog Modal */}
      {isRefactorDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-6xl h-[85vh] max-h-[800px] bg-[#0c0c10] border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-[#0e0e14]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-zinc-100 font-sans">AI Code Refactor & Optimization</h3>
                  <p className="text-xs text-zinc-400 font-mono">File: {refactorArtifact?.filename}</p>
                </div>
              </div>
              <button
                onClick={() => setIsRefactorDialogOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Tutup Dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-hidden min-h-0 relative bg-[#07070a] flex flex-col md:flex-row">
              {isRefactoringLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
                  <div className="relative">
                    <RotateCw className="w-10 h-10 text-amber-400 animate-spin" />
                    <Sparkles className="w-4 h-4 text-amber-300 absolute -top-1 -right-1 animate-pulse" />
                  </div>
                  <div className="text-center space-y-1.5 max-w-md">
                    <h4 className="text-sm font-bold text-zinc-200">Menganalisis Kode...</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                      Antigravity AI sedang mengevaluasi kompleksitas, mencari optimasi pola, meningkatkan performa, serta memformulasikan refaktorisasi terbaik sesuai standar industri.
                    </p>
                  </div>
                </div>
              ) : refactorError ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
                  <div className="p-3.5 rounded-2xl bg-rose-950/20 border border-rose-800/40 text-rose-400">
                    <X className="w-8 h-8" />
                  </div>
                  <div className="text-center space-y-1.5 max-w-md">
                    <h4 className="text-sm font-bold text-rose-400">Gagal Memproses Refactor</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                      {refactorError}
                    </p>
                  </div>
                  <button
                    onClick={() => refactorArtifact && handleTriggerRefactor(refactorArtifact)}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold font-sans transition-all cursor-pointer border border-zinc-700"
                  >
                    Coba Lagi (Retry)
                  </button>
                </div>
              ) : (
                <>
                  {/* Left Column: Suggestions */}
                  <div className="w-full md:w-[42%] border-b md:border-b-0 md:border-r border-zinc-800/80 p-4 flex flex-col h-full overflow-hidden">
                    <div className="flex items-center gap-1.5 pb-2 mb-2 border-b border-zinc-900 text-zinc-300 text-xs font-bold font-sans uppercase tracking-wider shrink-0">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Analisis & Rekomendasi AI</span>
                    </div>
                    <div className="flex-1 overflow-auto bg-[#0a0a0f] border border-zinc-900 rounded-xl p-4 text-xs select-text">
                      <div className="markdown-body text-zinc-300 space-y-3 leading-relaxed font-sans">
                        <ReactMarkdown>{refactorSuggestions}</ReactMarkdown>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Code and Diff */}
                  <div className="w-full md:w-[58%] p-4 flex flex-col h-full overflow-hidden">
                    {/* View Selector Tabs inside the Refactor Dialog */}
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-900 shrink-0">
                      <div className="flex p-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] font-mono">
                        <button
                          onClick={() => setRefactorTab('code')}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium transition-colors ${
                            refactorTab === 'code' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Refactored Code</span>
                        </button>
                        <button
                          onClick={() => setRefactorTab('diff')}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium transition-colors ${
                            refactorTab === 'diff' ? 'bg-[#ca8a04] text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>Side-by-Side Diff</span>
                        </button>
                      </div>

                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(refactoredCode);
                          setCopiedRefactored(true);
                          setTimeout(() => setCopiedRefactored(false), 2000);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all text-xs font-mono font-medium cursor-pointer"
                      >
                        {copiedRefactored ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedRefactored ? 'Disalin!' : 'Salin Kode'}</span>
                      </button>
                    </div>

                    <div className="flex-1 overflow-hidden rounded-xl border border-zinc-900 bg-[#040406] min-h-0 flex flex-col">
                      {refactorTab === 'code' ? (
                        <div className="flex-1 overflow-auto p-4 font-mono text-xs text-zinc-300 leading-relaxed select-text select-all">
                          <pre className="whitespace-pre-wrap break-all">
                            <code>{refactoredCode}</code>
                          </pre>
                        </div>
                      ) : (
                        <div className="flex-1 overflow-auto flex flex-col text-xs font-mono min-h-0">
                          <div className="grid grid-cols-2 bg-[#0a0a0f] border-b border-zinc-900 text-[10px] font-semibold text-zinc-500 px-3 py-1.5 sticky top-0 z-10 shrink-0">
                            <span className="text-rose-400 truncate">Kode Asli (Original)</span>
                            <span className="text-emerald-400 pl-4 border-l border-zinc-800 truncate">Hasil Refactor (AI)</span>
                          </div>
                          <div className="flex-1 overflow-auto">
                            {refactorDiffLines.length === 0 ? (
                              <div className="p-8 text-center text-zinc-500 italic">Tidak ada perbedaan terdeteksi. Kode identik.</div>
                            ) : (
                              <div className="divide-y divide-zinc-900/40">
                                {refactorDiffLines.map((line, lIdx) => (
                                  <div key={lIdx} className="grid grid-cols-2 text-[10px] leading-4.5 font-mono select-text">
                                    <div className={`px-2 py-0.5 flex items-start overflow-x-auto ${
                                      line.oldType === 'delete' ? 'bg-rose-950/20 text-rose-300 border-l border-rose-500' :
                                      line.oldType === 'empty' ? 'bg-zinc-950/20 text-zinc-700' : 'bg-transparent text-zinc-400'
                                    }`}>
                                      <span className="w-6 shrink-0 text-right pr-2 text-zinc-600 select-none">{line.oldLineNo || ''}</span>
                                      <span className="whitespace-pre flex-1">{line.oldText ?? ''}</span>
                                    </div>
                                    <div className={`px-2 py-0.5 flex items-start border-l border-zinc-800/50 overflow-x-auto ${
                                      line.newType === 'add' ? 'bg-emerald-950/20 text-emerald-300 border-l border-emerald-500' :
                                      line.newType === 'empty' ? 'bg-zinc-950/20 text-zinc-700' : 'bg-transparent text-zinc-300'
                                    }`}>
                                      <span className="w-6 shrink-0 text-right pr-2 text-zinc-600 select-none">{line.newLineNo || ''}</span>
                                      <span className="whitespace-pre flex-1">{line.newText ?? ''}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2.5 p-4 border-t border-zinc-800 bg-[#0e0e14] shrink-0">
              <button
                onClick={() => setIsRefactorDialogOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold font-sans transition-all cursor-pointer border border-zinc-800"
              >
                Batal (Cancel)
              </button>
              <button
                onClick={handleApplyRefactor}
                disabled={isRefactoringLoading || !!refactorError || !refactoredCode}
                className={`px-4 py-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold font-sans transition-all cursor-pointer border ${
                  isRefactoringLoading || !!refactorError || !refactoredCode
                    ? 'bg-zinc-800 border-zinc-800 text-zinc-500 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-500 text-white shadow-md shadow-indigo-600/10'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Terapkan Refactor (Apply)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Merge Conflict Warning Modal */}
      {mergeWarningModal && mergeWarningModal.isOpen && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6">
          <div className="bg-[#0a0a0f] border border-rose-900/50 shadow-2xl rounded-2xl w-full max-w-5xl flex flex-col overflow-hidden max-h-full animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-zinc-800/80 bg-rose-950/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-white leading-tight">Peringatan Bentrok Penggabungan (Merge Divergence)</h3>
                  <p className="text-xs text-rose-400/80 font-mono mt-0.5">Cabang ini memiliki perbedaan dengan versi induknya.</p>
                </div>
              </div>
              <button
                onClick={() => setMergeWarningModal(null)}
                className="p-2 text-zinc-500 hover:text-white bg-zinc-900 hover:bg-rose-500/20 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content body */}
            <div className="flex-1 overflow-auto flex flex-col bg-[#050505]">
              <div className="p-4 bg-rose-950/5 border-b border-zinc-800/80">
                 <p className="text-xs text-zinc-300 leading-relaxed max-w-3xl">
                   Anda akan menggabungkan cabang eksperimental ini kembali ke induknya. Harap tinjau perbedaan berikut secara hati-hati. 
                   Garis merah akan dihapus dari kode induk, dan garis hijau akan ditambahkan. 
                   Tindakan ini akan <strong>menimpa (overwrite)</strong> kode komponen yang ada di cabang utama.
                 </p>
                 <div className="flex gap-4 mt-3 text-[10px] font-mono">
                    <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">+{mergeWarningModal.additions} Additions</span>
                    <span className="text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">-{mergeWarningModal.deletions} Deletions</span>
                 </div>
              </div>
              <div className="flex-1 overflow-auto flex flex-col text-xs font-mono min-h-[300px]">
                <div className="grid grid-cols-2 bg-[#0a0a0f] border-b border-zinc-900 text-[10px] font-semibold text-zinc-500 px-3 py-1.5 sticky top-0 z-10 shrink-0">
                  <span className="text-rose-400 truncate">Kode Induk (Parent)</span>
                  <span className="text-emerald-400 pl-4 border-l border-zinc-800 truncate">Kode Cabang (Branch)</span>
                </div>
                <div className="flex-1 overflow-auto">
                  <div className="divide-y divide-zinc-900/40">
                    {mergeWarningModal.diffLines.map((line, lIdx) => (
                      <div key={lIdx} className="grid grid-cols-2 text-[10px] leading-4 font-mono select-text">
                        <div className={`px-2 py-0.5 flex items-start overflow-x-auto ${
                          line.oldType === 'delete' ? 'bg-rose-950/20 text-rose-300 border-l-2 border-rose-500' :
                          line.oldType === 'empty' ? 'bg-zinc-950/20 text-zinc-700' : 'bg-transparent text-zinc-400'
                        }`}>
                          <span className="w-8 shrink-0 text-right pr-2 text-zinc-600 select-none border-r border-zinc-800 mr-2">{line.oldLineNo || ''}</span>
                          <span className="whitespace-pre flex-1">{line.oldText ?? ''}</span>
                        </div>
                        <div className={`px-2 py-0.5 flex items-start overflow-x-auto ${
                          line.newType === 'add' ? 'bg-emerald-950/20 text-emerald-300 border-l-2 border-emerald-500' :
                          line.newType === 'empty' ? 'bg-zinc-950/20 text-zinc-700' : 'bg-transparent text-zinc-300'
                        }`}>
                          <span className="w-8 shrink-0 text-right pr-2 text-zinc-600 select-none border-r border-zinc-800 mr-2">{line.newLineNo || ''}</span>
                          <span className="whitespace-pre flex-1">{line.newText ?? ''}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-4 border-t border-zinc-800/80 bg-[#0e0e14]">
              <button
                onClick={() => setMergeWarningModal(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl transition-all"
              >
                Batalkan Penggabungan
              </button>
              <button
                onClick={() => {
                  if (onMergeBranch) onMergeBranch(mergeWarningModal.branchId);
                  setMergeWarningModal(null);
                }}
                className="px-5 py-2 flex items-center gap-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-900/20 rounded-xl transition-all"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Paksa Gabungkan (Force Merge)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diff Action Toast Feedback */}
      {diffActionToast && (
        <div className="absolute bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700/80 shadow-2xl text-xs font-sans text-zinc-100 backdrop-blur-md">
            <span>{diffActionToast}</span>
          </div>
        </div>
      )}

      {/* Sub-Agent Provenance Trace Modal */}
      <SubAgentProvenanceModal
        isOpen={isProvenanceModalOpen}
        tracingId={provenanceTracingId}
        filename={provenanceFilename}
        onClose={() => setIsProvenanceModalOpen(false)}
      />
    </div>
  );
};


