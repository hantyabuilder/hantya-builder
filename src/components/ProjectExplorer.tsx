import React, { useState, useEffect, useCallback } from 'react';
import { 
  Folder, 
  File, 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  FolderPlus, 
  Trash2, 
  Pencil, 
  RefreshCw,
  MoreVertical,
  X,
  Check,
  FileCode,
  FileJson,
  FileText,
  AlertCircle,
  Activity,
  PieChart,
  Network,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Sparkles,
  RotateCcw,
  Scan,
  FileWarning
} from 'lucide-react';
import { FileSystemOrchestrator } from '../lib/FileSystemOrchestrator';
import { motion, AnimatePresence } from 'motion/react';
import { DependencyGraph } from './DependencyGraph';
import { ProjectLinterReport } from '../lib/ProjectLinterEngine';

interface FileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileNode[];
}

interface ProjectExplorerProps {
  projectRoot: string;
  onFileSelect?: (path: string) => void;
  dirtyFiles?: Set<string>;
  autoSync?: boolean;
  onToggleAutoSync?: (enabled: boolean) => void;
}

export const ProjectExplorer: React.FC<ProjectExplorerProps> = ({ 
  projectRoot, 
  onFileSelect, 
  dirtyFiles = new Set(),
  autoSync = false,
  onToggleAutoSync
}) => {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set(['']));
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isCreating, setIsCreating] = useState<{ parentPath: string; type: 'file' | 'folder' } | null>(null);
  const [newName, setNewName] = useState('');
  const [externallyChangedFiles, setExternallyChangedFiles] = useState<Set<string>>(new Set());
  const [showHealth, setShowHealth] = useState(false);
  const [healthStats, setHealthStats] = useState<any>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [reverseMap, setReverseMap] = useState<Record<string, string[]>>({});
  const [dependencyMap, setDependencyMap] = useState<Record<string, string[]>>({});
  const [showDependencies, setShowDependencies] = useState(false);

  // Project Linter States
  const [showLinter, setShowLinter] = useState(false);
  const [linterReport, setLinterReport] = useState<ProjectLinterReport | null>(null);
  const [isLinterScanning, setIsLinterScanning] = useState(false);
  const [activeLinterTab, setActiveLinterTab] = useState<'all' | 'syntax' | 'unused' | 'circular'>('all');
  const [fixingSymbol, setFixingSymbol] = useState<string | null>(null);

  const runProjectLinter = useCallback(async () => {
    setIsLinterScanning(true);
    try {
      const res = await fetch(`/api/project/linter-scan?project=${encodeURIComponent(projectRoot || '')}`);
      const data = await res.json();
      if (data.success) {
        setLinterReport(data.report);
      }
    } catch (err) {
      console.error('Project Linter scan failed:', err);
    } finally {
      setIsLinterScanning(false);
    }
  }, [projectRoot]);

  const handleFixUnusedImport = async (filePath: string, symbol: string) => {
    setFixingSymbol(`${filePath}:${symbol}`);
    try {
      const res = await fetch('/api/project/linter-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectRoot, filePath, symbol })
      });
      const data = await res.json();
      if (data.success) {
        runProjectLinter();
      }
    } catch (err) {
      console.error('Fix import failed:', err);
    } finally {
      setFixingSymbol(null);
    }
  };

  const fetchDependencyMap = useCallback(async () => {
    if (!projectRoot) return;
    const orchestrator = new FileSystemOrchestrator(projectRoot);
    const result = await orchestrator.getDependencyMap();
    if (result) {
      setReverseMap(result.reverseMap);
      setDependencyMap(result.dependencyMap);
    }
  }, [projectRoot]);

  const fetchHealth = useCallback(async () => {
    if (!projectRoot) return;
    setHealthLoading(true);
    try {
      const res = await fetch(`/api/project/health?project=${encodeURIComponent(projectRoot)}`);
      const data = await res.json();
      if (data.success) {
        setHealthStats(data.stats);
      }
    } catch (err) {
      console.error('Health fetch failed:', err);
    } finally {
      setHealthLoading(false);
    }
  }, [projectRoot]);

  useEffect(() => {
    if (showHealth) fetchHealth();
  }, [showHealth, fetchHealth]);

  const fetchTree = useCallback(async () => {
    if (!projectRoot) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/project/list-files-tree?project=${encodeURIComponent(projectRoot)}`);
      const data = await res.json();
      if (data.success) {
        setTree(data.tree);
        setError(null);
      } else {
        setError(data.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    fetchDependencyMap();
    runProjectLinter();
  }, [projectRoot, fetchDependencyMap, runProjectLinter]);

  useEffect(() => {
    if (!projectRoot) return;

    const orchestrator = new FileSystemOrchestrator(projectRoot);
    const stopWatching = orchestrator.watchProject((data) => {
      // Refresh tree on any change for now, but also track changed paths
      if (data.event === 'change' || data.event === 'add' || data.event === 'unlink') {
        fetchTree();
        
        if (data.event === 'change') {
          setExternallyChangedFiles(prev => {
            const next = new Set(prev);
            next.add(data.path);
            // Clear highlight after 5 seconds
            setTimeout(() => {
              setExternallyChangedFiles(current => {
                const updated = new Set(current);
                updated.delete(data.path);
                return updated;
              });
            }, 5000);
            return next;
          });
        }
      }
    });

    return () => {
      stopWatching();
    };
  }, [projectRoot, fetchTree]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  const toggleExpand = (path: string) => {
    setExpandedPaths(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const handleDelete = async (filePath: string) => {
    if (!confirm(`Are you sure you want to delete ${filePath}?`)) return;
    try {
      const res = await fetch('/api/project/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectRoot, filePath })
      });
      const data = await res.json();
      if (data.success) {
        fetchTree();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRename = async (oldPath: string) => {
    if (!editingName.trim()) return;
    const parent = oldPath.split('/').slice(0, -1).join('/');
    const newPath = parent ? `${parent}/${editingName.trim()}` : editingName.trim();
    
    try {
      const res = await fetch('/api/project/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectRoot, oldPath, newPath })
      });
      const data = await res.json();
      if (data.success) {
        setEditingPath(null);
        fetchTree();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreate = async () => {
    if (!isCreating || !newName.trim()) return;
    const filePath = isCreating.parentPath 
      ? `${isCreating.parentPath}/${newName.trim()}` 
      : newName.trim();
    
    try {
      const endpoint = isCreating.type === 'folder' ? '/api/project/mkdir' : '/api/project/write-file';
      const body = isCreating.type === 'folder' 
        ? { project: projectRoot, dirPath: filePath }
        : { project: projectRoot, filePath, content: '' };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        setIsCreating(null);
        setNewName('');
        fetchTree();
        setExpandedPaths(prev => new Set([...prev, isCreating.parentPath]));
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getFileIcon = (name: string) => {
    if (name.endsWith('.ts') || name.endsWith('.tsx') || name.endsWith('.js') || name.endsWith('.jsx')) {
      return <FileCode className="w-3.5 h-3.5 text-blue-400" />;
    }
    if (name.endsWith('.json')) {
      return <FileJson className="w-3.5 h-3.5 text-amber-400" />;
    }
    if (name.endsWith('.md')) {
      return <FileText className="w-3.5 h-3.5 text-zinc-400" />;
    }
    return <File className="w-3.5 h-3.5 text-zinc-500" />;
  };

  const renderNode = (node: FileNode, depth = 0) => {
    const isExpanded = expandedPaths.has(node.path);
    const isEditing = editingPath === node.path;
    const creatingHere = isCreating?.parentPath === node.path;

    return (
      <div key={node.path} className="select-none">
        <div 
          className={`group flex items-center gap-1 py-1 px-2 rounded-md hover:bg-white/5 transition-colors cursor-pointer ${isEditing ? 'bg-indigo-500/10' : ''}`}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => node.isDirectory ? toggleExpand(node.path) : null}
        >
          <div className="flex items-center gap-1.5 flex-1 min-w-0" onClick={() => !node.isDirectory && onFileSelect?.(node.path)}>
            {node.isDirectory ? (
              <span className="text-zinc-500">
                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </span>
            ) : (
              <span className="w-3.5" />
            )}
            
            {node.isDirectory ? (
              <Folder className={`w-3.5 h-3.5 ${isExpanded ? 'text-indigo-400 fill-indigo-400/10' : 'text-zinc-400'}`} />
            ) : (
              getFileIcon(node.name)
            )}
 
            {isEditing ? (
              <input
                autoFocus
                className="bg-zinc-950 border border-indigo-500 rounded px-1 text-[10px] text-white focus:outline-none flex-1"
                value={editingName}
                onChange={e => setEditingName(e.target.value)}
                onClick={e => e.stopPropagation()}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleRename(node.path);
                  if (e.key === 'Escape') setEditingPath(null);
                }}
                onBlur={() => handleRename(node.path)}
              />
            ) : (
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className={`text-[11px] font-mono truncate ${dirtyFiles.has(node.path) ? 'text-indigo-300 font-bold' : externallyChangedFiles.has(node.path) ? 'text-amber-300 font-bold' : 'text-zinc-300'}`}>
                  {node.name}
                </span>
                {dirtyFiles.has(node.path) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)] shrink-0" title="Unsaved changes in browser" />
                )}
                {externallyChangedFiles.has(node.path) && (
                  <span className="flex items-center gap-1 shrink-0 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
                    <span className="text-[8px] text-amber-500 uppercase font-bold tracking-tighter">Ext</span>
                  </span>
                )}
                {((dirtyFiles.has(node.path) || externallyChangedFiles.has(node.path)) && (reverseMap[node.path]?.length > 0)) && (
                  <div className="flex items-center gap-1 shrink-0 text-red-400 bg-red-400/10 px-1 rounded border border-red-500/20" title={`Dependency Alert: Changes here impact ${reverseMap[node.path].length} dependent files: ${reverseMap[node.path].join(', ')}`}>
                    <Network className="w-2.5 h-2.5" />
                    <span className="text-[7px] font-bold uppercase tracking-tighter">Impact</span>
                  </div>
                )}
                {/* Linter File Health Indicator Badge */}
                {linterReport?.fileIssueMap?.[node.path] && (
                  (() => {
                    const issues = linterReport.fileIssueMap[node.path];
                    if (issues.syntax > 0) {
                      return (
                        <span className="px-1 py-0.5 bg-red-500/20 text-red-400 font-mono text-[8px] font-bold rounded border border-red-500/30 shrink-0" title={`Linter Alert: ${issues.syntax} Syntax Error(s)`}>
                          ERR
                        </span>
                      );
                    }
                    if (issues.circular > 0) {
                      return (
                        <span className="px-1 py-0.5 bg-purple-500/20 text-purple-300 font-mono text-[8px] font-bold rounded border border-purple-500/30 shrink-0" title="Linter Alert: Circular import loop detected">
                          LOOP
                        </span>
                      );
                    }
                    if (issues.unused > 0) {
                      return (
                        <span className="px-1 py-0.5 bg-amber-500/20 text-amber-300 font-mono text-[8px] font-bold rounded border border-amber-500/30 shrink-0" title={`Linter Alert: ${issues.unused} Unused import(s)`}>
                          {issues.unused} unused
                        </span>
                      );
                    }
                    return null;
                  })()
                )}
              </div>
            )}
          </div>

          <div className="hidden group-hover:flex items-center gap-1 opacity-60 hover:opacity-100">
            {node.isDirectory && (
              <>
                <button 
                  className="p-1 hover:text-indigo-400 transition-colors"
                  onClick={e => {
                    e.stopPropagation();
                    setIsCreating({ parentPath: node.path, type: 'file' });
                    setNewName('');
                  }}
                  title="New File"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button 
                  className="p-1 hover:text-indigo-400 transition-colors"
                  onClick={e => {
                    e.stopPropagation();
                    setIsCreating({ parentPath: node.path, type: 'folder' });
                    setNewName('');
                  }}
                  title="New Folder"
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
              </>
            )}
            <button 
              className="p-1 hover:text-amber-400 transition-colors"
              onClick={e => {
                e.stopPropagation();
                setEditingPath(node.path);
                setEditingName(node.name);
              }}
              title="Rename"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button 
              className="p-1 hover:text-red-400 transition-colors"
              onClick={e => {
                e.stopPropagation();
                handleDelete(node.path);
              }}
              title="Delete"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {isExpanded && node.children && (
          <div className="border-l border-zinc-800/50 ml-[15px]">
            {creatingHere && (
              <div 
                className="flex items-center gap-2 py-1 px-2 bg-zinc-900/50 rounded-md mx-2 mb-1"
                style={{ marginLeft: `${depth * 12 + 20}px` }}
              >
                {isCreating.type === 'folder' ? <Folder className="w-3.5 h-3.5 text-zinc-500" /> : <File className="w-3.5 h-3.5 text-zinc-500" />}
                <input
                  autoFocus
                  className="bg-zinc-950 border border-indigo-500 rounded px-1 text-[10px] text-white focus:outline-none flex-1"
                  placeholder={`New ${isCreating.type}...`}
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleCreate();
                    if (e.key === 'Escape') setIsCreating(null);
                  }}
                  onBlur={() => handleCreate()}
                />
              </div>
            )}
            {node.children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/30 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Folder className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-widest">Project Explorer</h3>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => {
              setIsCreating({ parentPath: '', type: 'file' });
              setNewName('');
            }}
            className="p-1.5 text-zinc-500 hover:text-white transition-colors"
            title="New root file"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              setIsCreating({ parentPath: '', type: 'folder' });
              setNewName('');
            }}
            className="p-1.5 text-zinc-500 hover:text-white transition-colors"
            title="New root folder"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button 
            onClick={fetchTree}
            className={`p-1.5 text-zinc-500 hover:text-white transition-colors ${loading ? 'animate-spin' : ''}`}
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          
          <button 
            onClick={() => setShowHealth(!showHealth)}
            className={`p-1.5 transition-colors ${showHealth ? 'text-indigo-400' : 'text-zinc-500 hover:text-white'}`}
            title="Project Health"
          >
            <Activity className="w-4 h-4" />
          </button>
          
          <button 
            onClick={() => setShowDependencies(!showDependencies)}
            className={`p-1.5 transition-colors ${showDependencies ? 'text-red-400' : 'text-zinc-500 hover:text-white'}`}
            title="Dependency Map"
          >
            <Network className="w-4 h-4" />
          </button>

          {/* Project Linter Scanner Button */}
          <button 
            onClick={() => {
              const next = !showLinter;
              setShowLinter(next);
              if (next) runProjectLinter();
            }}
            className={`p-1.5 transition-all rounded flex items-center gap-1 ${
              showLinter ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'text-zinc-500 hover:text-white'
            }`}
            title="Project Linter Health Scan"
          >
            <ShieldCheck className={`w-4 h-4 ${isLinterScanning ? 'animate-spin text-purple-400' : linterReport && linterReport.issuesCount.total > 0 ? 'text-amber-400' : 'text-emerald-400'}`} />
            {linterReport && (
              <span className={`text-[8px] font-mono font-extrabold px-1 py-0.2 rounded ${
                linterReport.issuesCount.total === 0 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                  : linterReport.issuesCount.syntaxErrors > 0 
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse' 
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {linterReport.healthScore}%
              </span>
            )}
          </button>
          
          <div className="h-4 w-[1px] bg-zinc-800 mx-1" />
          
          <button
            onClick={() => onToggleAutoSync?.(!autoSync)}
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-bold transition-all ${
              autoSync 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' 
                : 'bg-zinc-800/50 text-zinc-500 border border-zinc-700/50'
            }`}
            title={autoSync ? 'Auto-Sync is ON: Changes save to disk instantly' : 'Auto-Sync is OFF'}
          >
            <RefreshCw className={`w-2.5 h-2.5 ${autoSync ? 'animate-spin-slow' : ''}`} />
            <span className="uppercase tracking-tighter">{autoSync ? 'Auto-Sync ON' : 'Auto-Sync'}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-zinc-800">
        <AnimatePresence>
          {showLinter && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mx-2 mb-3 p-3 bg-[#08070d] border border-purple-500/30 rounded-xl space-y-3 shadow-lg shadow-purple-950/20">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <span className="text-[10px] font-mono font-extrabold text-purple-300 uppercase tracking-widest">
                      Project Linter Health Report
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={runProjectLinter}
                      disabled={isLinterScanning}
                      className="p-1 text-purple-400 hover:text-white hover:bg-purple-900/50 rounded transition-colors"
                      title="Re-scan Project"
                    >
                      <RotateCcw className={`w-3 h-3 ${isLinterScanning ? 'animate-spin' : ''}`} />
                    </button>
                    <button 
                      onClick={() => setShowLinter(false)}
                      className="p-1 text-zinc-500 hover:text-zinc-300 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {isLinterScanning && !linterReport ? (
                  <div className="flex flex-col items-center justify-center py-6 gap-2 text-purple-400">
                    <Scan className="w-6 h-6 animate-spin" />
                    <span className="text-[10px] font-mono animate-pulse uppercase tracking-wider">
                      Scanning project AST & dependencies...
                    </span>
                  </div>
                ) : linterReport ? (
                  <div className="space-y-3">
                    {/* Health Score Banner */}
                    <div className="flex items-center justify-between bg-[#0e0c18] p-2.5 rounded-lg border border-purple-500/20">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-base font-mono font-black ${
                            linterReport.healthScore >= 90 ? 'text-emerald-400' : linterReport.healthScore >= 70 ? 'text-amber-400' : 'text-red-400'
                          }`}>
                            {linterReport.healthScore}/100
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                            linterReport.grade.startsWith('A') ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : linterReport.grade === 'B' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'
                          }`}>
                            GRADE {linterReport.grade}
                          </span>
                        </div>
                        <p className="text-[9px] text-zinc-400 mt-1 font-sans line-clamp-2">
                          {linterReport.summary}
                        </p>
                      </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className={`p-1.5 rounded bg-zinc-900/80 border ${linterReport.issuesCount.syntaxErrors > 0 ? 'border-red-500/40 text-red-400' : 'border-zinc-800 text-zinc-400'}`}>
                        <div className="text-[7px] uppercase font-mono text-zinc-500">Syntax</div>
                        <div className="text-xs font-mono font-bold mt-0.5">{linterReport.issuesCount.syntaxErrors}</div>
                      </div>
                      <div className={`p-1.5 rounded bg-zinc-900/80 border ${linterReport.issuesCount.unusedImports > 0 ? 'border-amber-500/40 text-amber-300' : 'border-zinc-800 text-zinc-400'}`}>
                        <div className="text-[7px] uppercase font-mono text-zinc-500">Unused</div>
                        <div className="text-xs font-mono font-bold mt-0.5">{linterReport.issuesCount.unusedImports}</div>
                      </div>
                      <div className={`p-1.5 rounded bg-zinc-900/80 border ${linterReport.issuesCount.circularDependencies > 0 ? 'border-purple-500/40 text-purple-300' : 'border-zinc-800 text-zinc-400'}`}>
                        <div className="text-[7px] uppercase font-mono text-zinc-500">Loops</div>
                        <div className="text-xs font-mono font-bold mt-0.5">{linterReport.issuesCount.circularDependencies}</div>
                      </div>
                      <div className="p-1.5 rounded bg-zinc-900/80 border border-emerald-500/20 text-emerald-400">
                        <div className="text-[7px] uppercase font-mono text-zinc-500">Clean</div>
                        <div className="text-xs font-mono font-bold mt-0.5">{linterReport.cleanFilesCount}/{linterReport.scannedFilesCount}</div>
                      </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center gap-1 border-b border-zinc-800 pb-1.5">
                      {[
                        { key: 'all', label: `All (${linterReport.issuesCount.total})` },
                        { key: 'syntax', label: `Syntax (${linterReport.issuesCount.syntaxErrors})` },
                        { key: 'unused', label: `Unused (${linterReport.issuesCount.unusedImports})` },
                        { key: 'circular', label: `Loops (${linterReport.issuesCount.circularDependencies})` }
                      ].map(tab => (
                        <button
                          key={tab.key}
                          onClick={() => setActiveLinterTab(tab.key as any)}
                          className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold transition-all ${
                            activeLinterTab === tab.key
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Detailed Issues List */}
                    <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin pr-1 text-[9px] font-mono">
                      {/* Syntax Errors */}
                      {(activeLinterTab === 'all' || activeLinterTab === 'syntax') &&
                        linterReport.syntaxErrors.map((err, idx) => (
                          <div key={`syn-${idx}`} className="p-2 bg-red-950/30 border border-red-500/30 rounded-lg space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-red-400 font-bold flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3 text-red-400" />
                                Line {err.line}
                              </span>
                              <button
                                onClick={() => onFileSelect?.(err.file)}
                                className="text-zinc-400 hover:text-white underline text-[8px]"
                              >
                                {err.file.split('/').pop()}
                              </button>
                            </div>
                            <p className="text-zinc-300 font-sans text-[9px]">{err.message}</p>
                            {err.codeSnippet && (
                              <div className="p-1 bg-black/60 rounded text-[8px] font-mono text-red-300 truncate">
                                {err.codeSnippet}
                              </div>
                            )}
                          </div>
                        ))}

                      {/* Unused Imports */}
                      {(activeLinterTab === 'all' || activeLinterTab === 'unused') &&
                        linterReport.unusedImports.map((imp, idx) => (
                          <div key={`imp-${idx}`} className="p-2 bg-amber-950/30 border border-amber-500/30 rounded-lg space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-amber-300 font-bold flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-amber-400" />
                                Line {imp.line}: '{imp.symbol}'
                              </span>
                              <button
                                onClick={() => handleFixUnusedImport(imp.file, imp.symbol)}
                                disabled={fixingSymbol === `${imp.file}:${imp.symbol}`}
                                className="px-1.5 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded text-[8px] font-bold flex items-center gap-1 transition-all"
                                title="Auto-remove unused import"
                              >
                                <Wrench className="w-2.5 h-2.5" />
                                {fixingSymbol === `${imp.file}:${imp.symbol}` ? 'Fixing...' : 'Clean Import'}
                              </button>
                            </div>
                            <div className="flex items-center justify-between text-[8px] text-zinc-400">
                              <span className="truncate">From '{imp.source}'</span>
                              <button
                                onClick={() => onFileSelect?.(imp.file)}
                                className="text-indigo-400 hover:underline shrink-0"
                              >
                                {imp.file.split('/').pop()}
                              </button>
                            </div>
                          </div>
                        ))}

                      {/* Circular Dependencies */}
                      {(activeLinterTab === 'all' || activeLinterTab === 'circular') &&
                        linterReport.circularDependencies.map((circ, idx) => (
                          <div key={`circ-${idx}`} className="p-2 bg-purple-950/30 border border-purple-500/30 rounded-lg space-y-1.5">
                            <div className="flex items-center justify-between text-purple-300 font-bold">
                              <span className="flex items-center gap-1">
                                <Network className="w-3 h-3 text-purple-400" />
                                Circular Import Loop #{idx + 1}
                              </span>
                              <span className="text-[8px] bg-purple-500/20 px-1 rounded border border-purple-500/30">
                                {circ.cycle.length - 1} Nodes
                              </span>
                            </div>
                            <div className="p-1.5 bg-black/60 rounded text-[8px] font-mono text-purple-200">
                              {circ.formattedChain}
                            </div>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {circ.cycle.slice(0, -1).map((nodePath, nIdx) => (
                                <button
                                  key={nIdx}
                                  onClick={() => onFileSelect?.(nodePath)}
                                  className="px-1 py-0.5 bg-purple-900/40 hover:bg-purple-800/60 text-purple-300 rounded text-[7px] border border-purple-500/20"
                                >
                                  {nodePath.split('/').pop()}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}

                      {linterReport.issuesCount.total === 0 && (
                        <div className="p-4 text-center space-y-2 bg-emerald-950/10 border border-emerald-500/20 rounded-lg">
                          <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                          <p className="text-[10px] text-emerald-300 font-sans font-medium">
                            Zero linter issues found! Project code is clean, modular, and syntax-error free.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
          )}

          {showHealth && healthStats && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mx-2 mb-3 p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl space-y-3">
                <div className="flex items-center justify-between border-b border-indigo-500/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Project Health Insights</span>
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500">SCORE: {healthStats.complexity.score}</div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-zinc-900/50 p-2 rounded-lg border border-zinc-800/50">
                    <div className="text-[8px] text-zinc-500 uppercase mb-1">Total Lines</div>
                    <div className="text-xs font-mono font-bold text-zinc-200">{healthStats.totalLines}</div>
                  </div>
                  <div className="bg-zinc-900/50 p-2 rounded-lg border border-zinc-800/50">
                    <div className="text-[8px] text-zinc-500 uppercase mb-1">Function Count</div>
                    <div className="text-xs font-mono font-bold text-zinc-200">{healthStats.complexity.functions}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(healthStats.fileTypes).map(([ext, count]) => (
                    <div key={ext} className="px-1.5 py-0.5 bg-zinc-800 rounded text-[8px] text-zinc-400 font-mono">
                      {ext}: {count as number}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {showDependencies && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mx-2 mb-3 p-3 bg-red-500/5 border border-red-500/20 rounded-xl space-y-3">
                <div className="flex items-center gap-2 border-b border-red-500/10 pb-2">
                  <Network className="w-3.5 h-3.5 text-red-400" />
                  <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Global Dependency Map</span>
                </div>
                
                <DependencyGraph 
                  dependencyMap={dependencyMap} 
                  reverseMap={reverseMap} 
                  treeFiles={(function getFiles(nodes: FileNode[]): string[] {
                    let files: string[] = [];
                    for (const n of nodes) {
                      if (!n.isDirectory) files.push(n.path);
                      else if (n.children) files = files.concat(getFiles(n.children));
                    }
                    return files;
                  })(tree)}
                />

                <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin pr-1 mt-3 border-t border-red-500/10 pt-2">
                  {Object.entries(reverseMap).map(([file, dependents]) => (
                    <div key={file} className="p-1.5 bg-zinc-900/40 rounded border border-zinc-800/50 space-y-1">
                      <div className="text-[9px] font-mono text-zinc-300 truncate" title={file}>{file}</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[8px] text-zinc-600 font-bold uppercase tracking-tighter">Dependents:</span>
                        {dependents.map(dep => (
                          <span key={dep} className="px-1 py-0.5 bg-red-500/10 text-red-400 text-[8px] font-mono rounded border border-red-500/10">
                            {dep.split('/').pop()}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {Object.keys(reverseMap).length === 0 && (
                    <div className="text-[10px] text-zinc-600 italic py-6 text-center">No cross-file dependencies detected in this project.</div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && tree.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 opacity-30">
            <RefreshCw className="w-8 h-8 animate-spin" />
            <span className="text-[10px] font-mono uppercase tracking-widest">Indexing vectors...</span>
          </div>
        ) : error ? (
          <div className="p-4 text-red-400 text-[10px] font-mono bg-red-950/20 border border-red-900/30 rounded-lg">
            Error: {error}
          </div>
        ) : tree.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-20 py-20">
            <FolderPlus className="w-12 h-12 mb-4" />
            <p className="text-xs text-center px-6">Project is empty or not selected.</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {isCreating?.parentPath === '' && (
              <div 
                className="flex items-center gap-2 py-1 px-2 bg-zinc-900/50 rounded-md mb-1 mx-2"
              >
                {isCreating.type === 'folder' ? <Folder className="w-3.5 h-3.5 text-zinc-500" /> : <File className="w-3.5 h-3.5 text-zinc-500" />}
                <input
                  autoFocus
                  className="bg-zinc-950 border border-indigo-500 rounded px-1 text-[10px] text-white focus:outline-none flex-1"
                  placeholder={`New root ${isCreating.type}...`}
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleCreate();
                    if (e.key === 'Escape') setIsCreating(null);
                  }}
                  onBlur={() => handleCreate()}
                />
              </div>
            )}
            {tree.map(node => renderNode(node))}
          </div>
        )}
      </div>

      <div className="px-4 py-1.5 bg-[#080808] border-t border-zinc-800 text-[9px] font-mono text-zinc-500 flex justify-between">
        <span>ROOT: /projects/{projectRoot}</span>
        <span>FILES: {tree.length}</span>
      </div>
    </div>
  );
};
