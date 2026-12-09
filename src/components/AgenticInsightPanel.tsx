import React, { useState } from 'react';
import { Terminal, Shield, FileCode, CheckCircle2, ChevronRight, Activity, Zap, BarChart3, Brain, Cpu, Percent, Sparkles, AlertTriangle, SlidersHorizontal, Gauge } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ReasoningEfficiencySparkline } from './ReasoningEfficiencySparkline';

interface InsightLog {
  id: string;
  timestamp: number;
  tool: string;
  reason: string;
  status: 'running' | 'completed' | 'warning';
}

interface ReasoningAuditData {
  avgThinkingTokens: number;
  totalThinkingTokens: number;
  outputTokens: number;
  promptTokens: number;
  reasoningEfficiencyScore: number; // 0 - 100
  thinkingToOutputRatio: number; // e.g. 0.62
  predictedThinkingTokens?: number;
}

interface AgenticInsightPanelProps {
  logs: InsightLog[];
  isExpanded: boolean;
  onToggle: () => void;
  auditData?: ReasoningAuditData;
  onThrottlingPresetChange?: (preset: 'aggressive' | 'balanced' | 'silent') => void;
}

const DEFAULT_AUDIT: ReasoningAuditData = {
  avgThinkingTokens: 380,
  totalThinkingTokens: 1900,
  outputTokens: 2450,
  promptTokens: 1200,
  reasoningEfficiencyScore: 94,
  thinkingToOutputRatio: 0.77,
  predictedThinkingTokens: 1850,
};

export const AgenticInsightPanel: React.FC<AgenticInsightPanelProps> = ({
  logs,
  isExpanded,
  onToggle,
  auditData = DEFAULT_AUDIT,
  onThrottlingPresetChange,
}) => {
  const [activeView, setActiveView] = useState<'logs' | 'audit'>('logs');
  const [throttlingPreset, setThrottlingPreset] = useState<'aggressive' | 'balanced' | 'silent'>('balanced');

  const handlePresetSelect = (preset: 'aggressive' | 'balanced' | 'silent') => {
    setThrottlingPreset(preset);
    if (onThrottlingPresetChange) {
      onThrottlingPresetChange(preset);
    }
  };

  return (
    <div
      className={`border-t border-zinc-800 bg-[#0a0a0f] transition-all duration-300 ${
        isExpanded ? 'h-72' : 'h-10'
      } flex flex-col shrink-0`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 hover:bg-zinc-900/50 select-none shrink-0 border-b border-zinc-800/60">
        <div className="flex items-center gap-3 cursor-pointer" onClick={onToggle}>
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider">
            Agentic Insight Panel
          </span>
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
            <span className="text-[9px] font-mono text-emerald-400">LIVE ORCHESTRATION</span>
          </div>
        </div>

        {/* Throttling Presets & View Toggle Tabs */}
        {isExpanded && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Agentic Throttling Preset Selector */}
            <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-0.5 rounded-lg text-[10px] font-mono">
              <span className="px-1.5 text-zinc-500 flex items-center gap-1">
                <Gauge className="w-3 h-3 text-cyan-400" />
                Throttling:
              </span>
              <button
                onClick={() => handlePresetSelect('aggressive')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  throttlingPreset === 'aggressive'
                    ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Aggressive: Instant background checks (0ms delay)"
              >
                Aggressive
              </button>
              <button
                onClick={() => handlePresetSelect('balanced')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  throttlingPreset === 'balanced'
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Balanced: Adaptive throttling based on typing speed (300ms delay)"
              >
                Balanced
              </button>
              <button
                onClick={() => handlePresetSelect('silent')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  throttlingPreset === 'silent'
                    ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Silent: Yields to UI thread during active typing (1000ms delay)"
              >
                Silent
              </button>
            </div>

            {/* View Toggle Tabs */}
            <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-0.5 rounded-lg">
              <button
                onClick={() => setActiveView('logs')}
                className={`px-2.5 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 transition-all ${
                  activeView === 'logs'
                    ? 'bg-zinc-800 text-zinc-200 font-bold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Terminal className="w-3 h-3" />
                <span>Activity Logs ({logs.length})</span>
              </button>

              <button
                onClick={() => setActiveView('audit')}
                className={`px-2.5 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 transition-all ${
                  activeView === 'audit'
                    ? 'bg-indigo-600/90 text-white font-bold shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <BarChart3 className="w-3 h-3 text-indigo-300" />
                <span>Reasoning Depth Audit</span>
              </button>
            </div>
          </div>
        )}

        <ChevronRight
          className={`w-4 h-4 text-zinc-500 transition-transform duration-300 cursor-pointer ${
            isExpanded ? 'rotate-90' : ''
          }`}
          onClick={onToggle}
        />
      </div>

      {/* Content Area */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-zinc-800"
          >
            {activeView === 'logs' ? (
              /* Logs View */
              <div className="space-y-2">
                {logs.length === 0 ? (
                  <div className="h-40 flex flex-col items-center justify-center text-zinc-500 font-mono text-xs gap-2">
                    <Zap className="w-6 h-6 opacity-50" />
                    <span>Menunggu aktivitas agentic...</span>
                  </div>
                ) : (
                  logs.map((log) => (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={log.id}
                      className="flex items-start gap-3 p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80 font-mono text-xs"
                    >
                      <div className="shrink-0 mt-0.5">
                        {log.tool.includes('Security') ? (
                          <Shield className="w-3.5 h-3.5 text-amber-400" />
                        ) : log.tool.includes('Context') ? (
                          <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                        ) : (
                          <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-zinc-200">{log.tool}</span>
                          <span className="text-[10px] text-zinc-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-zinc-400 leading-relaxed">{log.reason}</p>
                      </div>
                      <div className="shrink-0">
                        {log.status === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : log.status === 'running' ? (
                          <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Activity className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            ) : (
              /* Reasoning Depth Audit View */
              <div className="space-y-4 font-mono text-xs">
                {/* Predictive Efficiency Alert Banner */}
                {auditData.predictedThinkingTokens && auditData.predictedThinkingTokens > 1500 && (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-amber-950/70 via-indigo-950/40 to-zinc-950 border border-amber-500/40 flex items-center justify-between gap-3 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
                        <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-amber-300 text-xs">Predictive Efficiency Alert</span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            ~{auditData.predictedThinkingTokens} tok predicted
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-300 font-sans mt-0.5">
                          High prompt complexity detected. Current reasoning effort is predicted to lead to high token consumption relative to expected output length.
                          <span className="text-amber-200 font-semibold ml-1">Suggestion: Simplify prompt or split task into smaller sub-tasks before generation begins.</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {/* Low Efficiency Warning Badge Banner (Triggers if thinking tokens > output tokens or efficiency < 65) */}
                {(auditData.totalThinkingTokens > auditData.outputTokens || auditData.reasoningEfficiencyScore < 65) && (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-rose-950/60 via-amber-950/30 to-zinc-950 border border-rose-500/40 flex items-center justify-between gap-3 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 shrink-0">
                        <AlertTriangle className="w-4 h-4 animate-bounce" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-rose-300 text-xs">Low Efficiency Badge Active</span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            High Overhead
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-300 font-sans mt-0.5">
                          Model consumed significantly more tokens in reasoning nodes ({auditData.totalThinkingTokens} tok) than output in the final response ({auditData.outputTokens} tok).
                          <span className="text-amber-300 font-semibold ml-1">Suggestion: Simplify prompt scope or constrain context window.</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Score Metric Hero Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Reasoning Efficiency Score Card */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-950/40 via-zinc-950 to-zinc-950 border border-indigo-500/30 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-400 tracking-wider">
                        Reasoning Efficiency Score
                      </span>
                      <div className="text-2xl font-bold text-indigo-300 mt-1 flex items-center gap-1.5">
                        <span>{auditData.reasoningEfficiencyScore}%</span>
                        <Sparkles className="w-4 h-4 text-amber-400" />
                      </div>
                      <span className="text-[10px] text-emerald-400 font-sans">
                        Optimal Token Usage Ratio
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-500/30 border-t-indigo-400 flex items-center justify-between justify-center text-xs font-bold text-indigo-200">
                      <Percent className="w-5 h-5 text-indigo-400" />
                    </div>
                  </div>

                  {/* Avg Thinking Tokens Card */}
                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-400 tracking-wider">
                        Avg Thinking Tokens / Node
                      </span>
                      <div className="text-xl font-bold text-amber-300 mt-1">
                        ~{auditData.avgThinkingTokens} <span className="text-xs text-zinc-500 font-normal">tok</span>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-sans">
                        Total Thinking: {auditData.totalThinkingTokens} tok
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                      <Brain className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Output Tokens Card */}
                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-400 tracking-wider">
                        Actual Output Generation
                      </span>
                      <div className="text-xl font-bold text-emerald-300 mt-1">
                        {auditData.outputTokens} <span className="text-xs text-zinc-500 font-normal">tok</span>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-sans">
                        Ratio: {(auditData.thinkingToOutputRatio * 100).toFixed(0)}% thinking / output
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <Cpu className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* 10-Turn Sparkline Visualization */}
                <ReasoningEfficiencySparkline />

                {/* Agentic Latency Analyzer (Time Elapsed vs Token Count per Node) */}
                <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-2.5 font-mono text-xs">
                  <div className="flex items-center justify-between text-zinc-200">
                    <span className="font-semibold flex items-center gap-1.5 text-indigo-300">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      Agentic Latency Analyzer (ms vs tokens)
                    </span>
                    <span className="text-[10px] text-zinc-500">Latency Bottleneck Detection</span>
                  </div>

                  <div className="space-y-2">
                    {[
                      { name: 'AST Parser', timeMs: 1420, tokens: 1850, isBottleneck: true },
                      { name: 'DOM Hydration', timeMs: 980, tokens: 1200, isBottleneck: true },
                      { name: 'Security Check', timeMs: 220, tokens: 450, isBottleneck: false },
                      { name: 'RAG Contextizer', timeMs: 180, tokens: 320, isBottleneck: false },
                    ].map((step, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-zinc-300 font-semibold flex items-center gap-1">
                            {step.name}
                            {step.isBottleneck && (
                              <span className="px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[8px]">
                                Bottleneck
                              </span>
                            )}
                          </span>
                          <span className="text-zinc-400">
                            {step.timeMs}ms / {step.tokens} tok
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden flex">
                          <div
                            style={{ width: `${Math.min((step.timeMs / 1500) * 100, 100)}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              step.isBottleneck
                                ? 'bg-gradient-to-r from-rose-500 to-amber-500 shadow-sm shadow-rose-500/50'
                                : 'bg-gradient-to-r from-indigo-500 to-emerald-400'
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-300">
                    <span className="font-semibold text-zinc-200">Session Token Allocation Breakdown</span>
                    <span className="text-zinc-500">
                      Total Tokens: {auditData.promptTokens + auditData.totalThinkingTokens + auditData.outputTokens}
                    </span>
                  </div>

                  <div className="w-full h-3 bg-zinc-900 rounded-full overflow-hidden flex">
                    <div
                      style={{
                        width: `${
                          (auditData.promptTokens /
                            (auditData.promptTokens + auditData.totalThinkingTokens + auditData.outputTokens)) *
                          100
                        }%`,
                      }}
                      className="bg-blue-500/80 h-full"
                      title="Prompt Context"
                    />
                    <div
                      style={{
                        width: `${
                          (auditData.totalThinkingTokens /
                            (auditData.promptTokens + auditData.totalThinkingTokens + auditData.outputTokens)) *
                          100
                        }%`,
                      }}
                      className="bg-amber-500/80 h-full"
                      title="Thinking Tokens"
                    />
                    <div
                      style={{
                        width: `${
                          (auditData.outputTokens /
                            (auditData.promptTokens + auditData.totalThinkingTokens + auditData.outputTokens)) *
                          100
                        }%`,
                      }}
                      className="bg-emerald-500/80 h-full"
                      title="Code Output"
                    />
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-zinc-400 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                      <span>Prompt ({auditData.promptTokens} tok)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                      <span>Thinking ({auditData.totalThinkingTokens} tok)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      <span>Output ({auditData.outputTokens} tok)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
