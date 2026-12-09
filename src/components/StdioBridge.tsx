import React, { useState, useEffect, useRef } from 'react';
import {
  Terminal,
  Play,
  Square,
  Send,
  Activity,
  Cpu,
  Code,
  Layers,
  Folder,
  Boxes,
  Zap,
  TerminalSquare,
  HardDrive,
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Clock,
  Sparkles,
  ListFilter,
  FileCode2,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StdioProcess {
  id: string;
  command: string;
  status: 'running' | 'exited';
  exitCode?: number | null;
  isWatcherRun?: boolean;
}

export interface BuildWatcherHistoryItem {
  id: string;
  filename: string;
  time: string;
  command: string;
  status: 'building' | 'passed' | 'failed';
  exitCode?: number;
  durationMs?: number;
  processId?: string;
}

const QUICK_COMMANDS = [
  { label: 'NPM Install', cmd: 'npm install', icon: <Boxes className="w-3 h-3" /> },
  { label: 'NPM Build', cmd: 'npm run build', icon: <Zap className="w-3 h-3 text-amber-400" /> },
  { label: 'NPM Dev', cmd: 'npm run dev', icon: <Activity className="w-3 h-3 text-emerald-400" /> },
  { label: 'Go Build', cmd: 'go build ./...', icon: <TerminalSquare className="w-3 h-3 text-blue-400" /> },
  { label: 'Python Run', cmd: 'python3 main.py', icon: <Code className="w-3 h-3 text-indigo-400" /> },
];

const WATCHER_PRESETS = [
  { label: 'NPM Lint', cmd: 'npm run lint' },
  { label: 'NPM Build', cmd: 'npm run build' },
  { label: 'NPM Test', cmd: 'npm test' },
  { label: 'Go Test', cmd: 'go test ./...' },
  { label: 'Python Test', cmd: 'python3 -m unittest' },
  { label: 'TypeScript Check', cmd: 'tsc --noEmit' },
];

export const StdioBridge: React.FC = () => {
  const [processes, setProcesses] = useState<StdioProcess[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [selectedCwd, setSelectedCwd] = useState<string>('');
  const [activeProcessId, setActiveProcessId] = useState<string | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [stdInput, setStdInput] = useState('');
  const [output, setOutput] = useState<string[]>([]);
  const [procStatus, setProcStatus] = useState<'running' | 'exited' | 'idle'>('idle');

  // Build Watcher State
  const [isWatcherActive, setIsWatcherActive] = useState<boolean>(true);
  const [watchCommand, setWatchCommand] = useState<string>('npm run lint');
  const [watcherStatus, setWatcherStatus] = useState<'watching' | 'triggered' | 'building' | 'passed' | 'failed'>('watching');
  const [lastSavedFile, setLastSavedFile] = useState<{ filename: string; timestamp: string } | null>(null);
  const [buildHistory, setBuildHistory] = useState<BuildWatcherHistoryItem[]>([]);
  const [watcherMetrics, setWatcherMetrics] = useState({
    totalTriggers: 0,
    passedCount: 0,
    failedCount: 0,
  });

  const outputEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProcesses();
    fetchProjects();
  }, []);

  useEffect(() => {
    if (outputEndRef.current) {
      outputEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [output]);

  // Terminal Output Stream Listener
  useEffect(() => {
    if (!activeProcessId) {
      setOutput([]);
      setProcStatus('idle');
      return;
    }

    const eventSource = new EventSource(`/api/stdio/stream/${activeProcessId}`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const lines: string[] = data.output || [];
      setOutput(lines);
      setProcStatus(data.status);

      // Check if this active process belongs to a Build Watcher run
      if (watcherStatus === 'building' || watcherStatus === 'triggered') {
        const hasError = lines.some((l) => l.toLowerCase().includes('error') || l.toLowerCase().includes('failed') || l.startsWith('[ERR]'));
        if (data.status === 'exited') {
          if (data.exitCode === 0 && !hasError) {
            setWatcherStatus('passed');
            setWatcherMetrics((prev) => ({ ...prev, passedCount: prev.passedCount + 1 }));
          } else {
            setWatcherStatus('failed');
            setWatcherMetrics((prev) => ({ ...prev, failedCount: prev.failedCount + 1 }));
          }
        }
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [activeProcessId, watcherStatus]);

  // Global Disk Artifact Save Listener (Build Watcher Auto-Trigger)
  useEffect(() => {
    const handleArtifactSaved = (e: Event) => {
      const customEvent = e as CustomEvent<{ filename?: string; path?: string }>;
      const filename = customEvent.detail?.filename || customEvent.detail?.path || 'Component.tsx';
      const timeStr = new Date().toLocaleTimeString();

      setLastSavedFile({ filename, timestamp: timeStr });

      if (!isWatcherActive) return;

      // Trigger Build Watcher Auto-Run
      triggerBuildWatcherRun(filename, watchCommand);
    };

    window.addEventListener('artifact-saved', handleArtifactSaved);
    window.addEventListener('file-saved', handleArtifactSaved);

    return () => {
      window.removeEventListener('artifact-saved', handleArtifactSaved);
      window.removeEventListener('file-saved', handleArtifactSaved);
    };
  }, [isWatcherActive, watchCommand]);

  const fetchProcesses = async () => {
    try {
      const res = await fetch('/api/stdio/processes');
      const data = await res.json();
      if (data.success) {
        setProcesses(data.processes);
      }
    } catch (err) {
      console.error('Failed to fetch processes:', err);
    }
  };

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

  const spawnProcess = async (customCmd?: string, isWatcherRun = false) => {
    const finalCmd = customCmd || commandInput;
    if (!finalCmd.trim()) return null;

    try {
      const [command, ...args] = finalCmd.split(' ');
      const res = await fetch('/api/stdio/spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, args, cwd: selectedCwd }),
      });
      const data = await res.json();
      if (data.success) {
        setActiveProcessId(data.processId);
        if (!customCmd) setCommandInput('');
        fetchProcesses();
        return data.processId;
      }
    } catch (err) {
      console.error('Failed to spawn process:', err);
    }
    return null;
  };

  // Helper to trigger Build Watcher re-run
  const triggerBuildWatcherRun = async (filename: string, cmdToRun: string) => {
    setWatcherStatus('triggered');
    setWatcherMetrics((prev) => ({ ...prev, totalTriggers: prev.totalTriggers + 1 }));

    const historyId = `build_watch_${Date.now()}`;
    const startTime = new Date().toLocaleTimeString();

    const newHistoryItem: BuildWatcherHistoryItem = {
      id: historyId,
      filename,
      time: startTime,
      command: cmdToRun,
      status: 'building',
    };

    setBuildHistory((prev) => [newHistoryItem, ...prev.slice(0, 19)]);

    setTimeout(async () => {
      setWatcherStatus('building');
      const procId = await spawnProcess(cmdToRun, true);
      if (procId) {
        setBuildHistory((prev) => prev.map((item) => (item.id === historyId ? { ...item, processId: procId } : item)));
      }
    }, 400);
  };

  const sendInput = async () => {
    if (!stdInput.trim() || !activeProcessId) return;

    try {
      await fetch('/api/stdio/input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ processId: activeProcessId, input: stdInput }),
      });
      setStdInput('');
    } catch (err) {
      console.error('Failed to send input:', err);
    }
  };

  const killProcess = async (id: string) => {
    try {
      await fetch('/api/stdio/kill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ processId: id }),
      });
      fetchProcesses();
    } catch (err) {
      console.error('Failed to kill process:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#030303] text-zinc-300 font-mono text-[11px] select-none">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2 border-b border-zinc-800 bg-[#080808] gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-400" />
          <span className="font-bold tracking-tight text-zinc-100 uppercase">Antigravity Stdio Bridge v1.3</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${procStatus === 'running' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
            <span className="text-[10px] text-zinc-500 uppercase">Stream: {procStatus}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Cpu className="w-3 h-3 text-zinc-600" />
            <span className="text-[10px] text-zinc-500">I/O Pipe Active</span>
          </div>
        </div>
      </div>

      {/* Build Watcher Status Indicator Banner */}
      <div className="px-4 py-2 bg-gradient-to-r from-zinc-950 via-purple-950/20 to-zinc-950 border-b border-purple-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Watcher Status Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Eye className={`w-4 h-4 ${isWatcherActive ? 'text-emerald-400 animate-pulse' : 'text-zinc-600'}`} />
            <span className="font-bold text-zinc-100 uppercase tracking-wider text-[11px]">Build Watcher</span>
          </div>

          <div className="flex items-center gap-2">
            {watcherStatus === 'watching' && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                WATCHING DISK SAVES
              </span>
            )}
            {watcherStatus === 'triggered' && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin" />
                SAVED ARTIFACT DETECTED
              </span>
            )}
            {watcherStatus === 'building' && (
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-bold flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin text-indigo-400" />
                BUILD RE-RUN IN PROGRESS...
              </span>
            )}
            {watcherStatus === 'passed' && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                BUILD PASSED (0 ERRORS)
              </span>
            )}
            {watcherStatus === 'failed' && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1.5">
                <XCircle className="w-3 h-3 text-rose-400" />
                BUILD FAILED (CHECK LOGS)
              </span>
            )}
          </div>

          {/* Last Saved File Tracker */}
          {lastSavedFile && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 bg-zinc-900 border border-zinc-800 rounded-full text-[10px] text-zinc-300 truncate max-w-xs">
              <FileCode2 className="w-3 h-3 text-purple-400 shrink-0" />
              <span className="truncate">{lastSavedFile.filename}</span>
              <span className="text-zinc-500">({lastSavedFile.timestamp})</span>
            </div>
          )}
        </div>

        {/* Watcher Controls & Command Config */}
        <div className="flex items-center gap-3">
          {/* Defined Command Preset Selector */}
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-lg">
            <SlidersHorizontal className="w-3 h-3 text-zinc-500" />
            <select
              value={watchCommand}
              onChange={(e) => setWatchCommand(e.target.value)}
              className="bg-transparent text-[10px] text-purple-300 font-bold focus:outline-none appearance-none cursor-pointer pr-1"
            >
              {WATCHER_PRESETS.map((p) => (
                <option key={p.cmd} value={p.cmd} className="bg-zinc-950 text-zinc-200">
                  {p.label}: {p.cmd}
                </option>
              ))}
            </select>
          </div>

          {/* Manual Run Watcher Button */}
          <button
            onClick={() => triggerBuildWatcherRun(lastSavedFile?.filename || 'manual_trigger', watchCommand)}
            className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 transition-all flex items-center gap-1 text-[10px] font-bold"
            title="Manually trigger build watcher command"
          >
            <RefreshCw className="w-3 h-3 text-indigo-400" />
            <span className="hidden sm:inline">Run Now</span>
          </button>

          {/* Toggle Auto-Trigger Switch */}
          <button
            onClick={() => setIsWatcherActive(!isWatcherActive)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1.5 ${
              isWatcherActive
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${isWatcherActive ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
            <span>Auto-Run: {isWatcherActive ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar: Controls, Presets & Build History */}
        <div className="w-72 border-r border-zinc-800 flex flex-col bg-[#050505] overflow-y-auto custom-scrollbar">
          {/* Build Watcher Stats Overview */}
          <div className="p-3 border-b border-zinc-800 space-y-2.5 bg-zinc-950/60">
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-purple-400" /> Watcher Statistics
              </span>
              <span className="text-[9px] text-zinc-500 font-mono">{watcherMetrics.totalTriggers} triggers</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
              <div className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg">
                <div className="text-zinc-500 text-[9px]">TOTAL</div>
                <div className="font-bold text-zinc-100">{watcherMetrics.totalTriggers}</div>
              </div>
              <div className="p-1.5 bg-emerald-950/30 border border-emerald-900/40 rounded-lg">
                <div className="text-emerald-500 text-[9px]">PASSED</div>
                <div className="font-bold text-emerald-300">{watcherMetrics.passedCount}</div>
              </div>
              <div className="p-1.5 bg-rose-950/30 border border-rose-900/40 rounded-lg">
                <div className="text-rose-500 text-[9px]">FAILED</div>
                <div className="font-bold text-rose-300">{watcherMetrics.failedCount}</div>
              </div>
            </div>
          </div>

          {/* Recent Build Watcher History List */}
          {buildHistory.length > 0 && (
            <div className="p-3 border-b border-zinc-800 space-y-2 bg-zinc-950/30">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-indigo-400" /> Watcher History
                </span>
                <span className="text-[9px] text-zinc-600">{buildHistory.length} logs</span>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                {buildHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => item.processId && setActiveProcessId(item.processId)}
                    className="p-2 bg-zinc-900/60 border border-zinc-800/80 rounded-lg flex items-center justify-between gap-2 hover:border-zinc-700 cursor-pointer transition-all"
                  >
                    <div className="truncate">
                      <div className="font-bold text-zinc-200 truncate text-[10px]">{item.filename}</div>
                      <div className="text-[9px] text-zinc-500 font-mono truncate">{item.command}</div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5">
                      <span className="text-[9px] text-zinc-500">{item.time}</span>
                      {item.status === 'building' && <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />}
                      {item.status === 'passed' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                      {item.status === 'failed' && <XCircle className="w-3 h-3 text-rose-400" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Execution Section */}
          <div className="p-3 border-b border-zinc-800 space-y-2.5">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
              <Zap className="w-3 h-3 text-amber-400" /> Quick Commands
            </div>
            <div className="grid grid-cols-1 gap-1">
              {QUICK_COMMANDS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => spawnProcess(q.cmd)}
                  className="flex items-center gap-2 px-2 py-1.5 bg-zinc-900 border border-zinc-800 rounded text-[10px] text-zinc-400 hover:text-zinc-100 hover:border-zinc-600 hover:bg-zinc-800 transition-all text-left"
                >
                  {q.icon}
                  <span className="flex-1">{q.label}</span>
                  <Play className="w-2.5 h-2.5 opacity-30" />
                </button>
              ))}
            </div>
          </div>

          {/* Spawn Interface with CWD */}
          <div className="p-3 border-b border-zinc-800 space-y-3">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
              <Folder className="w-3 h-3" /> Environment Config
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <span className="text-[9px] text-zinc-600 uppercase ml-1">Working Directory (CWD)</span>
                <select
                  value={selectedCwd}
                  onChange={(e) => setSelectedCwd(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[10px] focus:border-indigo-500/50 outline-none transition-colors appearance-none text-zinc-300"
                >
                  <option value="">ROOT (/projects)</option>
                  {projects.map((p) => (
                    <option key={p} value={p}>
                      {p.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] text-zinc-600 uppercase ml-1">Custom CLI Command</span>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && spawnProcess()}
                    placeholder="e.g. ls -la or npm test"
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[10px] focus:border-indigo-500/50 outline-none transition-colors"
                  />
                  <button
                    onClick={() => spawnProcess()}
                    className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded transition-all"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Process List */}
          <div className="flex-1 p-2 space-y-2">
            <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2 px-1">Active Terminal Streams</div>
            {processes.length === 0 ? (
              <div className="text-center py-4 text-zinc-700 italic text-[10px]">No active processes</div>
            ) : (
              processes.map((proc) => (
                <div
                  key={proc.id}
                  onClick={() => setActiveProcessId(proc.id)}
                  className={`group p-2 rounded-lg border transition-all cursor-pointer ${
                    activeProcessId === proc.id ? 'bg-indigo-500/10 border-indigo-500/40' : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      <div className={`w-1.5 h-1.5 rounded-full ${proc.status === 'running' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
                      <span className="font-bold truncate text-zinc-200">{proc.command}</span>
                    </div>

                    {proc.status === 'running' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          killProcess(proc.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-500/20 text-rose-400 rounded transition-all"
                      >
                        <Square className="w-3 h-3 fill-current" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[9px] text-zinc-500 font-mono">
                    <span className="bg-zinc-800 px-1 rounded uppercase tracking-tighter">{proc.id.split('_')[1]}</span>
                    {proc.status === 'exited' && <span className="text-rose-500/70">EXIT: {proc.exitCode}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Main Terminal Stream View */}
        <div className="flex-1 flex flex-col bg-[#020202]">
          <div className="flex-1 overflow-y-auto p-4 font-mono text-[12px] leading-relaxed custom-scrollbar selection:bg-indigo-500/30">
            {activeProcessId ? (
              <div className="space-y-0.5">
                <div className="text-zinc-500 mb-4 border-b border-zinc-900 pb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                    <span>SESSION_{activeProcessId.toUpperCase()}</span>
                  </div>

                  <div className="flex gap-3 text-[10px]">
                    <div className="flex items-center gap-1 text-zinc-400">
                      <Code className="w-3 h-3" />
                      <span>UTF-8</span>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-400/80">
                      <Activity className="w-3 h-3 animate-pulse" />
                      <span>LIVE_STREAM</span>
                    </div>
                  </div>
                </div>

                {output.length === 0 && <div className="text-zinc-800 animate-pulse">Waiting for process stdout/stderr output...</div>}

                {output.map((line, i) => (
                  <div
                    key={i}
                    className={`whitespace-pre-wrap ${
                      line.startsWith('[ERR]') || line.toLowerCase().includes('error')
                        ? 'text-rose-400'
                        : line.toLowerCase().includes('pass') || line.toLowerCase().includes('success')
                        ? 'text-emerald-300'
                        : 'text-zinc-300'
                    }`}
                  >
                    {line.startsWith('[ERR]') ? line.substring(5) : line}
                  </div>
                ))}
                <div ref={outputEndRef} className="h-4" />
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-700 opacity-60 space-y-4">
                <div className="p-4 rounded-full bg-zinc-900/50 border border-zinc-800 shadow-inner">
                  <Terminal className="w-12 h-12 text-indigo-400" />
                </div>
                <div className="text-center">
                  <h3 className="font-bold uppercase tracking-widest text-zinc-400 mb-1">Standard I/O Bridge & Build Watcher</h3>
                  <p className="text-[11px] max-w-sm mx-auto text-zinc-500">
                    Saves to local disk automatically trigger configured build watcher commands ({watchCommand}) with real-time stream execution.
                  </p>
                </div>
                <div className="flex gap-2">
                  <div className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-[9px] uppercase tracking-tighter flex items-center gap-1.5 text-emerald-400">
                    <Zap className="w-3 h-3 text-emerald-400" />
                    Auto-Run On Disk Save Enabled
                  </div>
                  <div className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-[9px] uppercase tracking-tighter flex items-center gap-1.5 text-indigo-400">
                    <HardDrive className="w-3 h-3 text-indigo-400" />
                    Direct CLI Piping
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Terminal Stdin Bar */}
          <div className="p-3 border-t border-zinc-800 bg-[#080808] flex items-center gap-3">
            <div className="flex-1 flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 focus-within:border-indigo-500/50 transition-all shadow-inner">
              <span className="text-indigo-500 font-bold">$</span>
              <input
                type="text"
                value={stdInput}
                onChange={(e) => setStdInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendInput()}
                disabled={!activeProcessId || procStatus === 'exited'}
                placeholder={activeProcessId ? 'Send stdin input to active process...' : 'Attach or trigger a process to enable input...'}
                className="flex-1 bg-transparent border-none outline-none text-[12px] text-zinc-100 placeholder:text-zinc-700 font-mono"
              />
            </div>
            <button
              onClick={sendInput}
              disabled={!activeProcessId || procStatus === 'exited'}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white font-bold uppercase rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20 active:scale-95 text-xs"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
