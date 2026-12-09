import React, { useState, useRef, useEffect } from 'react';
import { Terminal, ShieldCheck, AlertCircle, Loader2, ChevronRight, History, Trash2, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TerminalLog {
  type: 'command' | 'stdout' | 'stderr' | 'error' | 'info';
  content: string;
  timestamp: string;
}

interface RuntimeTerminalProps {
  projectRoot: string;
  isScanning?: boolean;
}

const QUICK_ACTIONS = [
  { label: 'install', cmd: 'npm install' },
  { label: 'dev', cmd: 'npm run dev' },
  { label: 'build', cmd: 'npm run build' },
  { label: 'test', cmd: 'npm run test' },
  { label: 'deploy', cmd: 'npm run deploy' },
  { label: 'status', cmd: 'git status' },
];

export const RuntimeTerminal: React.FC<RuntimeTerminalProps> = ({ projectRoot, isScanning }) => {
  const [logs, setLogs] = useState<TerminalLog[]>([
    { type: 'info', content: `SECURE RUNTIME INITIALIZED: /projects/${projectRoot}`, timestamp: new Date().toLocaleTimeString() },
    { type: 'info', content: 'Sandbox active. Host system access restricted.', timestamp: new Date().toLocaleTimeString() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const executeCommandDirect = async (cmd: string) => {
    if (!cmd.trim() || loading) return;
    setInput('');
    setLogs(prev => [...prev, { type: 'command', content: cmd, timestamp: new Date().toLocaleTimeString() }]);
    setLoading(true);

    try {
      const res = await fetch('/api/runtime/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectRoot, command: cmd })
      });
      
      const data = await res.json();
      
      if (data.success) {
        if (data.stdout) setLogs(prev => [...prev, { type: 'stdout', content: data.stdout, timestamp: new Date().toLocaleTimeString() }]);
        if (data.stderr) setLogs(prev => [...prev, { type: 'stderr', content: data.stderr, timestamp: new Date().toLocaleTimeString() }]);
      } else {
        setLogs(prev => [...prev, { 
          type: 'error', 
          content: data.error + (data.message ? `: ${data.message}` : '') + (data.stderr ? `\n${data.stderr}` : ''), 
          timestamp: new Date().toLocaleTimeString() 
        }]);
      }
    } catch (err: any) {
      setLogs(prev => [...prev, { type: 'error', content: `Network error: ${err.message}`, timestamp: new Date().toLocaleTimeString() }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const executeCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeCommandDirect(input);
  };

  const clearLogs = () => {
    setLogs([{ type: 'info', content: 'Terminal cleared.', timestamp: new Date().toLocaleTimeString() }]);
  };

  return (
    <motion.div 
      className="flex flex-col h-full bg-[var(--theme-terminal-bg)] border border-[var(--theme-border)] rounded-xl overflow-hidden shadow-2xl font-mono relative"
      style={{ color: 'var(--theme-terminal-fg)' }}
      animate={isScanning ? {
        boxShadow: [
          "0 0 0px 0px rgba(245, 158, 11, 0)",
          "0 0 20px 2px rgba(245, 158, 11, 0.3)",
          "0 0 0px 0px rgba(245, 158, 11, 0)"
        ],
        borderColor: [
          "var(--theme-border)",
          "rgba(245, 158, 11, 0.5)",
          "var(--theme-border)"
        ]
      } : {}}
      transition={isScanning ? {
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      } : {}}
    >
      {isScanning && (
        <div className="absolute inset-0 pointer-events-none border-2 border-amber-500/20 rounded-xl animate-pulse z-50" />
      )}
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/40 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Sandboxed Runtime</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-tighter">Isolated Subprocess</span>
          </div>
          <button 
            onClick={clearLogs}
            className="p-1 text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Clear Terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Logs View */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-800"
      >
        <AnimatePresence initial={false}>
          {logs.map((log, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex gap-3 text-[11px] leading-relaxed group"
            >
              <span className="text-zinc-700 select-none opacity-40 group-hover:opacity-100 transition-opacity">[{log.timestamp}]</span>
              <div className="flex-1 whitespace-pre-wrap break-all">
                {log.type === 'command' && (
                  <div className="flex items-start gap-1.5">
                    <span className="text-indigo-400 font-bold">$</span>
                    <span className="text-indigo-300 font-bold">{log.content}</span>
                  </div>
                )}
                {log.type === 'stdout' && <span className="text-zinc-300">{log.content}</span>}
                {log.type === 'stderr' && <span className="text-amber-400/80">{log.content}</span>}
                {log.type === 'error' && (
                  <div className="flex items-start gap-2 p-2 bg-red-500/5 border border-red-500/20 rounded-lg my-1">
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                    <span className="text-red-400 font-bold">{log.content}</span>
                  </div>
                )}
                {log.type === 'info' && <span className="text-emerald-500/60 italic">{log.content}</span>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <div className="flex items-center gap-2 text-indigo-400 animate-pulse text-[11px] px-8">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Executing...</span>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-2 px-4 py-2 border-t border-[var(--theme-border)] bg-zinc-900/40 overflow-x-auto scrollbar-hide">
        <Zap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mr-2 shrink-0">Quick Actions</span>
        {QUICK_ACTIONS.map(action => (
          <button
            key={action.cmd}
            type="button"
            disabled={loading}
            onClick={() => executeCommandDirect(action.cmd)}
            className="shrink-0 px-2.5 py-1 text-[10px] font-mono text-zinc-300 bg-zinc-800/50 hover:bg-zinc-700 hover:text-zinc-100 rounded border border-zinc-700/50 hover:border-zinc-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <div className="p-3 bg-zinc-900/20 border-t border-[var(--theme-border)]">
        <form onSubmit={executeCommand} className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-zinc-500 shrink-0">
            <ChevronRight className="w-4 h-4" />
            <span className="text-[10px] font-bold opacity-50 uppercase tracking-tighter">PROJECT_{projectRoot.slice(0, 4)}</span>
          </div>
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none text-[11px] focus:outline-none placeholder-zinc-700"
            style={{ color: 'var(--theme-terminal-fg)', caretColor: 'var(--theme-terminal-cursor)' }}
            placeholder="Enter command (e.g., ls -la, cat README.md)..."
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={loading}
            autoComplete="off"
          />
          <div className="flex items-center gap-2">
            <span className="text-[8px] text-zinc-700 uppercase tracking-widest font-bold">ENTER TO RUN</span>
            <div className="w-4 h-4 border border-zinc-800 rounded bg-zinc-900 flex items-center justify-center">
              <History className="w-2.5 h-2.5 text-zinc-600" />
            </div>
          </div>
        </form>
      </div>

      <div className="px-4 py-1.5 bg-[#080808] border-t border-[var(--theme-border)] text-[9px] font-mono flex justify-between">
        <div className="flex items-center gap-4">
          <span className="text-zinc-500">ENV: POSIX_ISOLATED</span>
          <span className="text-zinc-500">USER: ANTIGRAVITY_AGENT</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500/40" />
          <span className="text-emerald-500/60 uppercase tracking-widest">Sandbox Active</span>
        </div>
      </div>
    </motion.div>
  );
};
