import React, { useState, useEffect } from 'react';
import { TracingRecord, SubAgentStep } from '../types';
import { tracingManager } from '../lib/TracingManager';
import { SUB_AGENT_DEFINITIONS, getSubAgentDefinition } from '../lib/agents/definitions';
import {
  GitBranch,
  X,
  Copy,
  Check,
  Cpu,
  ShieldCheck,
  Code2,
  FileCode,
  Clock,
  Zap,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Play,
  Search,
  Layers,
  Terminal,
  ExternalLink,
  Sparkles,
  Info,
  Filter
} from 'lucide-react';

interface SubAgentProvenanceModalProps {
  tracingId?: string | null;
  filename?: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SubAgentProvenanceModal: React.FC<SubAgentProvenanceModalProps> = ({
  tracingId,
  filename,
  isOpen,
  onClose,
}) => {
  const [allTraces, setAllTraces] = useState<TracingRecord[]>([]);
  const [selectedTrace, setSelectedTrace] = useState<TracingRecord | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('all');

  // Load traces on open or storage event
  useEffect(() => {
    const updateTraces = () => {
      const records = tracingManager.getAllTraces();
      setAllTraces(records);

      if (tracingId) {
        const found = records.find((r) => r.tracingId.toLowerCase() === tracingId.toLowerCase());
        if (found) {
          setSelectedTrace(found);
          setActiveStepIndex(0);
          return;
        }
      }

      if (filename) {
        const fileTraces = tracingManager.getTracesForFile(filename);
        if (fileTraces.length > 0) {
          setSelectedTrace(fileTraces[0]);
          setActiveStepIndex(0);
          return;
        }
      }

      if (records.length > 0) {
        setSelectedTrace(records[0]);
        setActiveStepIndex(0);
      }
    };

    updateTraces();

    const handleUpdateEvent = () => updateTraces();
    window.addEventListener('tracing-updated', handleUpdateEvent);
    return () => window.removeEventListener('tracing-updated', handleUpdateEvent);
  }, [tracingId, filename, isOpen]);

  if (!isOpen) return null;

  const filteredTraces = allTraces.filter((trace) => {
    const matchesQuery =
      trace.tracingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trace.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trace.summary.toLowerCase().includes(searchQuery.toLowerCase());

    if (selectedAgentFilter === 'all') return matchesQuery;
    return matchesQuery && trace.agentChain.some((a) => a.agentId === selectedAgentFilter);
  });

  const handleCopyTracingId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const calculateTotalDuration = (steps: SubAgentStep[]) => {
    return steps.reduce((acc, step) => acc + step.durationMs, 0);
  };

  const getAgentColor = (agentId: string) => {
    switch (agentId) {
      case 'architect':
        return {
          bg: 'bg-blue-950/40',
          border: 'border-blue-500/40',
          text: 'text-blue-400',
          badge: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
          icon: <Layers className="w-3.5 h-3.5 text-blue-400" />,
        };
      case 'coder':
        return {
          bg: 'bg-purple-950/40',
          border: 'border-purple-500/40',
          text: 'text-purple-400',
          badge: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
          icon: <Code2 className="w-3.5 h-3.5 text-purple-400" />,
        };
      case 'security':
        return {
          bg: 'bg-rose-950/40',
          border: 'border-rose-500/40',
          text: 'text-rose-400',
          badge: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
          icon: <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />,
        };
      case 'ast':
        return {
          bg: 'bg-emerald-950/40',
          border: 'border-emerald-500/40',
          text: 'text-emerald-400',
          badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
          icon: <Cpu className="w-3.5 h-3.5 text-emerald-400" />,
        };
      case 'cdp':
        return {
          bg: 'bg-amber-950/40',
          border: 'border-amber-500/40',
          text: 'text-amber-400',
          badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
          icon: <Terminal className="w-3.5 h-3.5 text-amber-400" />,
        };
      default:
        return {
          bg: 'bg-zinc-900',
          border: 'border-zinc-800',
          text: 'text-zinc-300',
          badge: 'bg-zinc-800 text-zinc-300 border-zinc-700',
          icon: <Zap className="w-3.5 h-3.5 text-zinc-400" />,
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[88vh] bg-[#09090e] border border-purple-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100 font-sans">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0d0d14] border-b border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <GitBranch className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-mono font-black uppercase tracking-wider text-zinc-100">
                  Sub-Agent Provenance Trace Inspector
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold">
                  TRACING-ID ENABLED
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Track every sub-agent action, step transformation, and syntax verification for code modifications.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar: Tracing Records List */}
          <div className="w-80 border-r border-zinc-850 bg-[#06060a] flex flex-col">
            <div className="p-3 border-b border-zinc-850 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Tracing-ID or file..."
                  className="w-full bg-[#0d0d14] border border-zinc-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                <span>Filter by Agent:</span>
                <select
                  value={selectedAgentFilter}
                  onChange={(e) => setSelectedAgentFilter(e.target.value)}
                  className="bg-[#0d0d14] border border-zinc-800 rounded px-1.5 py-0.5 text-[10px] text-zinc-300 focus:outline-none focus:border-purple-500"
                >
                  <option value="all">All Agents</option>
                  <option value="architect">ArchitectAgent</option>
                  <option value="coder">CoderAgent</option>
                  <option value="security">ShieldGuardian</option>
                  <option value="ast">ASTCompiler</option>
                  <option value="cdp">CDPPlayback</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
              {filteredTraces.length === 0 ? (
                <div className="p-6 text-center text-zinc-500 text-xs">
                  No matching Tracing-IDs found.
                </div>
              ) : (
                filteredTraces.map((trace) => {
                  const isSelected = selectedTrace?.tracingId === trace.tracingId;
                  return (
                    <button
                      key={trace.tracingId}
                      onClick={() => {
                        setSelectedTrace(trace);
                        setActiveStepIndex(0);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs relative overflow-hidden ${
                        isSelected
                          ? 'bg-purple-950/30 border-purple-500/50 shadow-md shadow-purple-500/10 text-white'
                          : 'bg-[#0b0b12]/60 border-zinc-850 hover:border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-[11px] text-purple-400 flex items-center gap-1">
                          <GitBranch className="w-3 h-3" />
                          {trace.tracingId}
                        </span>
                        <span className="text-[9px] font-mono text-zinc-500">{trace.timeString}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-200 mb-1 truncate">
                        <FileCode className="w-3 h-3 text-blue-400 shrink-0" />
                        <span className="truncate font-semibold">{trace.filename}</span>
                      </div>

                      <p className="text-[10px] text-zinc-400 line-clamp-2 leading-snug mb-2">
                        {trace.summary}
                      </p>

                      <div className="flex items-center justify-between text-[9px] font-mono pt-1.5 border-t border-zinc-800/40 text-zinc-500">
                        <span>Sub-Agents: {trace.agentChain.length}</span>
                        <span>{calculateTotalDuration(trace.agentChain)}ms total</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Area: Selected Trace Detail & Interactive Provenance Graph */}
          {selectedTrace ? (
            <div className="flex-1 flex flex-col overflow-y-auto bg-[#08080d] p-5 space-y-5 custom-scrollbar">
              {/* Trace Header Banner */}
              <div className="bg-[#0e0e18] border border-purple-500/30 rounded-xl p-4 space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono font-bold text-xs flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5" />
                      {selectedTrace.tracingId}
                    </div>

                    <button
                      onClick={() => handleCopyTracingId(selectedTrace.tracingId)}
                      className="p-1 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 text-[10px] font-mono flex items-center gap-1 transition-colors"
                      title="Copy Tracing-ID"
                    >
                      {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedId ? 'Copied!' : 'Copy ID'}
                    </button>

                    <div className="px-2 py-0.5 rounded bg-blue-950/60 border border-blue-500/30 text-blue-300 font-mono text-[10px] flex items-center gap-1">
                      <FileCode className="w-3 h-3 text-blue-400" />
                      {selectedTrace.filename}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                    <Clock className="w-3 h-3 text-zinc-500" />
                    <span>Logged at {selectedTrace.timeString}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold uppercase">
                      {selectedTrace.status || 'VERIFIED'}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-mono font-extrabold text-zinc-300 uppercase tracking-wide mb-1">
                    Modification Summary
                  </h3>
                  <p className="text-xs text-zinc-200 leading-relaxed font-sans">
                    {selectedTrace.summary}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-800/60 text-[10px] font-mono">
                  <div className="bg-zinc-900/60 p-2 rounded-lg border border-zinc-800/80">
                    <span className="text-zinc-500 block text-[9px]">INITIATOR ROLE</span>
                    <span className="text-zinc-200 font-semibold">{selectedTrace.initiatorRole}</span>
                  </div>
                  <div className="bg-zinc-900/60 p-2 rounded-lg border border-zinc-800/80">
                    <span className="text-zinc-500 block text-[9px]">CHAIN LENGTH</span>
                    <span className="text-purple-300 font-bold">{selectedTrace.agentChain.length} Sub-Agents</span>
                  </div>
                  <div className="bg-zinc-900/60 p-2 rounded-lg border border-zinc-800/80">
                    <span className="text-zinc-500 block text-[9px]">TOTAL EXECUTION LATENCY</span>
                    <span className="text-emerald-400 font-bold">{calculateTotalDuration(selectedTrace.agentChain)}ms</span>
                  </div>
                </div>
              </div>

              {/* Sub-Agent Chain Visual Node Graph */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    Sub-Agent Sequential Provenance Chain
                  </div>
                  <span className="text-[10px] text-zinc-500 font-normal">
                    Click any node to inspect execution details
                  </span>
                </div>

                <div className="bg-[#0d0d14] border border-zinc-800 rounded-xl p-4 overflow-x-auto custom-scrollbar">
                  <div className="flex items-center gap-3 min-w-max py-2">
                    {selectedTrace.agentChain.map((step, idx) => {
                      const color = getAgentColor(step.agentId);
                      const isSelectedStep = activeStepIndex === idx;

                      return (
                        <React.Fragment key={idx}>
                          <button
                            onClick={() => setActiveStepIndex(idx)}
                            className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all w-52 relative group ${
                              color.bg
                            } ${
                              isSelectedStep
                                ? `${color.border} ring-2 ring-purple-500/40 shadow-lg scale-105`
                                : 'border-zinc-800/80 hover:border-zinc-700 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full mb-1.5">
                              <span className="text-[9px] font-mono text-zinc-500">
                                STEP {idx + 1} OF {selectedTrace.agentChain.length}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold ${color.badge}`}>
                                {step.durationMs}ms
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mb-1">
                              {color.icon}
                              <span className={`text-xs font-mono font-bold ${color.text}`}>
                                {step.agentName}
                              </span>
                            </div>

                            <div className="text-[10px] text-zinc-300 font-sans font-medium line-clamp-1 mb-2">
                              {step.role}
                            </div>

                            <div className="text-[9px] font-mono text-zinc-400 line-clamp-2 bg-black/40 p-1.5 rounded border border-white/5 w-full">
                              {step.action}
                            </div>
                          </button>

                          {idx < selectedTrace.agentChain.length - 1 && (
                            <div className="flex items-center text-purple-400/60">
                              <ArrowRight className="w-5 h-5 animate-pulse" />
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Step Detail Inspector Card */}
              {selectedTrace.agentChain[activeStepIndex] && (
                <div className="bg-[#0b0b12] border border-purple-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400">
                        {getAgentColor(selectedTrace.agentChain[activeStepIndex].agentId).icon}
                      </div>
                      <div>
                        <h4 className="text-xs font-mono font-bold text-zinc-100">
                          {selectedTrace.agentChain[activeStepIndex].agentName} — Detail Inspection
                        </h4>
                        <span className="text-[10px] font-mono text-zinc-400">
                          Role: {selectedTrace.agentChain[activeStepIndex].role}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="text-zinc-500">Latency:</span>
                      <span className="text-emerald-400 font-bold">
                        {selectedTrace.agentChain[activeStepIndex].durationMs}ms
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">
                      Action Performed
                    </span>
                    <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-850 text-xs font-mono text-zinc-200">
                      {selectedTrace.agentChain[activeStepIndex].action}
                    </div>
                  </div>

                  {selectedTrace.agentChain[activeStepIndex].details && (
                    <div>
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">
                        Execution Notes & Verification
                      </span>
                      <p className="text-xs text-zinc-300 font-sans bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-850">
                        {selectedTrace.agentChain[activeStepIndex].details}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {selectedTrace.agentChain[activeStepIndex].inputSnippet && (
                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">
                          Input Context / Prompt Snippet
                        </span>
                        <pre className="p-2.5 rounded-lg bg-[#050508] border border-zinc-850 text-[10px] font-mono text-purple-300 overflow-x-auto custom-scrollbar">
                          {selectedTrace.agentChain[activeStepIndex].inputSnippet}
                        </pre>
                      </div>
                    )}

                    {selectedTrace.agentChain[activeStepIndex].outputSnippet && (
                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">
                          Output Transformation / Patch
                        </span>
                        <pre className="p-2.5 rounded-lg bg-[#050508] border border-zinc-850 text-[10px] font-mono text-emerald-300 overflow-x-auto custom-scrollbar">
                          {selectedTrace.agentChain[activeStepIndex].outputSnippet}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Code Modification Preview */}
              {selectedTrace.diffPreview && (
                <div className="space-y-1.5">
                  <span className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-blue-400" />
                    Code Modification Delta / Preview
                  </span>
                  <pre className="p-3 bg-[#040407] border border-zinc-850 rounded-xl font-mono text-[11px] text-zinc-300 leading-relaxed overflow-x-auto custom-scrollbar">
                    {selectedTrace.diffPreview}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-zinc-500 text-xs font-mono">
              Select a Tracing-ID from the sidebar to inspect its sub-agent provenance chain.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
