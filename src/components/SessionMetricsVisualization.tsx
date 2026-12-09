import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Zap,
  Clock,
  Cpu,
  X,
  Filter,
  Download,
  Award,
  Sparkles,
  Layers,
  ArrowUpRight,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatSession, AIProvider } from '../types';

interface SessionMetricsVisualizationProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId?: string;
  onSelectSession?: (id: string) => void;
}

export const SessionMetricsVisualization: React.FC<SessionMetricsVisualizationProps> = ({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    activeSessionId || (sessions[0]?.id ?? '')
  );
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'trends' | 'comparison'>('trends');

  // Keep selected session synced if activeSessionId changes
  React.useEffect(() => {
    if (activeSessionId) {
      setSelectedSessionId(activeSessionId);
    } else if (sessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [activeSessionId, sessions]);

  // Current session object
  const currentSession = useMemo(() => {
    return sessions.find((s) => s.id === selectedSessionId) || sessions[0];
  }, [sessions, selectedSessionId]);

  // Turn-by-turn data for the selected session
  const sessionTurnData = useMemo(() => {
    if (!currentSession || !currentSession.messages) return [];
    
    const assistantMessages = currentSession.messages.filter((m) => m.role === 'assistant');
    
    return assistantMessages.map((msg, idx) => {
      const contentLength = (msg.content || '').length;
      const promptTok = msg.tokensUsage?.promptTokens ?? Math.max(15, Math.round(contentLength / 8));
      const compTok = msg.tokensUsage?.completionTokens ?? Math.max(1, Math.round(contentLength / 4));
      const totalTok = msg.tokensUsage?.totalTokens ?? (promptTok + compTok);
      const latency = msg.latencyMs ?? 250;
      const speedTokSec = latency > 0 ? Number((compTok / (latency / 1000)).toFixed(1)) : 0;

      return {
        turn: `Turn ${idx + 1}`,
        time: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        promptTokens: promptTok,
        completionTokens: compTok,
        totalTokens: totalTok,
        latencyMs: latency,
        speedTokSec: speedTokSec,
        model: msg.model || currentSession.model,
        provider: msg.provider || currentSession.provider,
      };
    });
  }, [currentSession]);

  // Aggregated Summary metrics for current session
  const sessionSummary = useMemo(() => {
    if (sessionTurnData.length === 0) {
      return { totalTokens: 0, avgLatency: 0, avgSpeed: 0, turnCount: 0 };
    }
    const totalTokens = sessionTurnData.reduce((acc, d) => acc + d.totalTokens, 0);
    const avgLatency = Math.round(sessionTurnData.reduce((acc, d) => acc + d.latencyMs, 0) / sessionTurnData.length);
    const avgSpeed = Number(
      (sessionTurnData.reduce((acc, d) => acc + d.speedTokSec, 0) / sessionTurnData.length).toFixed(1)
    );
    return {
      totalTokens,
      avgLatency,
      avgSpeed,
      turnCount: sessionTurnData.length,
    };
  }, [sessionTurnData]);

  // Provider & Model Comparison Metrics across ALL sessions
  const providerComparisonData = useMemo(() => {
    const map = new Map<string, {
      key: string;
      provider: AIProvider;
      model: string;
      sessionCount: number;
      messageCount: number;
      totalPromptTokens: number;
      totalCompletionTokens: number;
      totalTokens: number;
      totalLatencyMs: number;
      speedList: number[];
    }>();

    sessions.forEach((s) => {
      const prov = s.provider || 'gemini';
      if (providerFilter !== 'all' && prov !== providerFilter) return;

      s.messages.forEach((m) => {
        if (m.role !== 'assistant') return;
        const key = `${m.provider || prov}::${m.model || s.model}`;
        const pTok = m.tokensUsage?.promptTokens ?? Math.max(15, Math.round((m.content || '').length / 8));
        const cTok = m.tokensUsage?.completionTokens ?? Math.max(1, Math.round((m.content || '').length / 4));
        const totTok = m.tokensUsage?.totalTokens ?? (pTok + cTok);
        const lat = m.latencyMs ?? 250;
        const spd = lat > 0 ? cTok / (lat / 1000) : 0;

        if (!map.has(key)) {
          map.set(key, {
            key,
            provider: (m.provider || prov) as AIProvider,
            model: m.model || s.model,
            sessionCount: 1,
            messageCount: 1,
            totalPromptTokens: pTok,
            totalCompletionTokens: cTok,
            totalTokens: totTok,
            totalLatencyMs: lat,
            speedList: [spd],
          });
        } else {
          const existing = map.get(key)!;
          existing.messageCount += 1;
          existing.totalPromptTokens += pTok;
          existing.totalCompletionTokens += cTok;
          existing.totalTokens += totTok;
          existing.totalLatencyMs += lat;
          existing.speedList.push(spd);
        }
      });
    });

    return Array.from(map.values()).map((item) => {
      const avgLatency = Math.round(item.totalLatencyMs / (item.messageCount || 1));
      const avgSpeed = Number(
        (item.speedList.reduce((a, b) => a + b, 0) / (item.speedList.length || 1)).toFixed(1)
      );
      return {
        key: item.key,
        name: `${item.provider.toUpperCase()} (${item.model.length > 14 ? item.model.substring(0, 14) + '...' : item.model})`,
        provider: item.provider,
        model: item.model,
        messages: item.messageCount,
        avgLatencyMs: avgLatency,
        avgTokSec: avgSpeed,
        promptTokens: item.totalPromptTokens,
        completionTokens: item.totalCompletionTokens,
        totalTokens: item.totalTokens,
      };
    });
  }, [sessions, providerFilter]);

  // Efficiency Highlights (Fastest, Highest Throughput)
  const efficiencyHighlights = useMemo(() => {
    if (providerComparisonData.length === 0) return null;
    const sortedByLatency = [...providerComparisonData].sort((a, b) => a.avgLatencyMs - b.avgLatencyMs);
    const sortedBySpeed = [...providerComparisonData].sort((a, b) => b.avgTokSec - a.avgTokSec);
    const sortedByTokens = [...providerComparisonData].sort((a, b) => b.totalTokens - a.totalTokens);

    return {
      fastest: sortedByLatency[0],
      highestThroughput: sortedBySpeed[0],
      mostTokensProcessed: sortedByTokens[0],
    };
  }, [providerComparisonData]);

  // Export JSON Report
  const handleExportMetrics = () => {
    const reportData = {
      generatedAt: new Date().toISOString(),
      activeSession: {
        id: currentSession?.id,
        title: currentSession?.title,
        provider: currentSession?.provider,
        model: currentSession?.model,
        summary: sessionSummary,
        turnBreakdown: sessionTurnData,
      },
      providerComparison: providerComparisonData,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sempatin_efficiency_metrics_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-5xl max-h-[90vh] bg-[#0a0a0c] border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100"
        >
          {/* Header Bar */}
          <div className="px-6 py-4 border-b border-zinc-800/80 bg-[#0c0c0e] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  Session Token & Latency Analytics
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-widest">
                    Efficiency Monitor
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Visual per-session trends & cross-provider AI performance benchmarking
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportMetrics}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-indigo-500/50 hover:bg-zinc-800 text-xs font-mono text-zinc-300 hover:text-white transition-all flex items-center gap-1.5"
                title="Export Metrics Report as JSON"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export JSON</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                title="Close Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Bar & Session Selector */}
          <div className="px-6 py-3 border-b border-zinc-800/60 bg-[#08080a] flex flex-wrap items-center justify-between gap-3 shrink-0">
            {/* View Tabs */}
            <div className="flex items-center gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800">
              <button
                onClick={() => setActiveTab('trends')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'trends'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Session Trends</span>
              </button>
              <button
                onClick={() => setActiveTab('comparison')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'comparison'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Provider Benchmark ({providerComparisonData.length})</span>
              </button>
            </div>

            {/* Session Switcher dropdown */}
            {activeTab === 'trends' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-zinc-400">Target Session:</span>
                <select
                  value={selectedSessionId}
                  onChange={(e) => {
                    setSelectedSessionId(e.target.value);
                    onSelectSession?.(e.target.value);
                  }}
                  className="bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 max-w-[280px] truncate"
                >
                  {sessions.map((sess) => (
                    <option key={sess.id} value={sess.id}>
                      {sess.title || 'Untitled Session'} ({sess.provider.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Provider Filter for Comparison Tab */}
            {activeTab === 'comparison' && (
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-xs font-mono text-zinc-400">Provider:</span>
                <select
                  value={providerFilter}
                  onChange={(e) => setProviderFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Providers</option>
                  <option value="gemini">Gemini</option>
                  <option value="llamacpp">Llama.cpp (Local)</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                </select>
              </div>
            )}
          </div>

          {/* Modal Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-zinc-800">
            {activeTab === 'trends' ? (
              /* TAB 1: SESSION TOKEN TRENDS & LATENCY */
              <div className="space-y-6">
                {/* Session Header Stats KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 space-y-1">
                    <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Total Tokens Used</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-white">
                      {sessionSummary.totalTokens.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Prompt & Completion</div>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 space-y-1">
                    <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Average Latency</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-amber-300">
                      {sessionSummary.avgLatency} <span className="text-sm font-normal text-zinc-400">ms</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Response Duration</div>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 space-y-1">
                    <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Avg Speed</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-emerald-300">
                      {sessionSummary.avgSpeed} <span className="text-sm font-normal text-zinc-400">tok/s</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">Generation Throughput</div>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 space-y-1">
                    <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-purple-400" />
                      <span>Session Provider</span>
                    </div>
                    <div className="text-lg font-bold text-indigo-300 uppercase truncate">
                      {currentSession?.provider || 'GEMINI'}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate">{currentSession?.model || 'gemini-3.6-flash'}</div>
                  </div>
                </div>

                {sessionTurnData.length === 0 ? (
                  <div className="bg-zinc-900/30 border border-zinc-800/60 rounded-xl p-12 text-center text-zinc-400 space-y-2">
                    <Activity className="w-8 h-8 mx-auto text-zinc-600 animate-pulse" />
                    <p className="text-sm font-medium text-zinc-300">Belum Ada Riwayat Respons AI Dalam Sesi Ini</p>
                    <p className="text-xs text-zinc-500 max-w-md mx-auto">
                      Kirimkan pesan pertama ke AI untuk melihat grafik tren penggunaan token dan latensi respon secara real-time.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Chart 1: Token Usage Trend (Area Chart) */}
                    <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <span>Grafik Tren Penggunaan Token Per Turn</span>
                            <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                              Prompt vs Completion
                            </span>
                          </h3>
                          <p className="text-xs text-zinc-500">Volume token yang digunakan pada setiap interaksi pesan dalam sesi</p>
                        </div>
                      </div>

                      <div className="h-64 w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={sessionTurnData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="promptGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                              </linearGradient>
                              <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.6} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                            <XAxis dataKey="turn" stroke="#71717a" fontSize={11} tickLine={false} />
                            <YAxis stroke="#71717a" fontSize={11} tickLine={false} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#18181b',
                                borderColor: '#3f3f46',
                                borderRadius: '12px',
                                fontSize: '12px',
                                color: '#f4f4f5',
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                            <Area
                              type="monotone"
                              dataKey="promptTokens"
                              name="Prompt Tokens"
                              stroke="#6366f1"
                              fillOpacity={1}
                              fill="url(#promptGrad)"
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="completionTokens"
                              name="Completion Tokens"
                              stroke="#10b981"
                              fillOpacity={1}
                              fill="url(#compGrad)"
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Chart 2: Request Latency & Speed (Line/Bar Combined Chart) */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Latency Chart */}
                      <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-400" />
                            <span>Latensi Respon (ms)</span>
                          </h3>
                          <p className="text-xs text-zinc-500">Waktu tunggu eksekusi server per balasan</p>
                        </div>
                        <div className="h-52 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={sessionTurnData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.5} />
                              <XAxis dataKey="turn" stroke="#71717a" fontSize={10} />
                              <YAxis stroke="#71717a" fontSize={10} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#18181b',
                                  borderColor: '#3f3f46',
                                  borderRadius: '10px',
                                  fontSize: '11px',
                                }}
                              />
                              <Bar dataKey="latencyMs" name="Latency (ms)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Throughput Speed Chart */}
                      <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Zap className="w-4 h-4 text-emerald-400" />
                            <span>Kecepatan Generasi (Tokens / Detik)</span>
                          </h3>
                          <p className="text-xs text-zinc-500">Throughput output model per detik</p>
                        </div>
                        <div className="h-52 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={sessionTurnData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.5} />
                              <XAxis dataKey="turn" stroke="#71717a" fontSize={10} />
                              <YAxis stroke="#71717a" fontSize={10} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#18181b',
                                  borderColor: '#3f3f46',
                                  borderRadius: '10px',
                                  fontSize: '11px',
                                }}
                              />
                              <Line
                                type="monotone"
                                dataKey="speedTokSec"
                                name="Throughput (tok/s)"
                                stroke="#10b981"
                                strokeWidth={2.5}
                                dot={{ fill: '#10b981', r: 4 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* TAB 2: CROSS-PROVIDER & MODEL BENCHMARK COMPARISON */
              <div className="space-y-6">
                {/* Efficiency Winner Highlights */}
                {efficiencyHighlights && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Fastest Response Winner */}
                    <div className="bg-gradient-to-br from-amber-950/40 to-zinc-900 border border-amber-500/30 rounded-xl p-4 space-y-2 relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          <span>Fastest Latency</span>
                        </span>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          Winner
                        </span>
                      </div>
                      <div className="text-base font-bold text-white truncate">
                        {efficiencyHighlights.fastest.name}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-amber-300 font-mono">
                          {efficiencyHighlights.fastest.avgLatencyMs} ms
                        </span>
                        <span className="text-xs text-zinc-400">avg response</span>
                      </div>
                    </div>

                    {/* Highest Throughput Winner */}
                    <div className="bg-gradient-to-br from-emerald-950/40 to-zinc-900 border border-emerald-500/30 rounded-xl p-4 space-y-2 relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" />
                          <span>Highest Throughput</span>
                        </span>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          Top Speed
                        </span>
                      </div>
                      <div className="text-base font-bold text-white truncate">
                        {efficiencyHighlights.highestThroughput.name}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-emerald-300 font-mono">
                          {efficiencyHighlights.highestThroughput.avgTokSec} tok/s
                        </span>
                        <span className="text-xs text-zinc-400">output speed</span>
                      </div>
                    </div>

                    {/* Most Tokens Processed */}
                    <div className="bg-gradient-to-br from-indigo-950/40 to-zinc-900 border border-indigo-500/30 rounded-xl p-4 space-y-2 relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold flex items-center gap-1">
                          <Cpu className="w-3.5 h-3.5" />
                          <span>Total Token Load</span>
                        </span>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                          Volume
                        </span>
                      </div>
                      <div className="text-base font-bold text-white truncate">
                        {efficiencyHighlights.mostTokensProcessed.name}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-indigo-300 font-mono">
                          {efficiencyHighlights.mostTokensProcessed.totalTokens.toLocaleString()}
                        </span>
                        <span className="text-xs text-zinc-400">tokens processed</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Comparison Bar Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Latency Comparison */}
                  <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span>Komparasi Rata-rata Latensi Model (ms)</span>
                      </h3>
                      <p className="text-xs text-zinc-500">Makin kecil bar, makin cepat respon awal model</p>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={providerComparisonData}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.5} />
                          <XAxis type="number" stroke="#71717a" fontSize={10} />
                          <YAxis dataKey="name" type="category" stroke="#a1a1aa" fontSize={10} width={100} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#18181b',
                              borderColor: '#3f3f46',
                              borderRadius: '10px',
                              fontSize: '11px',
                            }}
                          />
                          <Bar dataKey="avgLatencyMs" name="Avg Latency (ms)" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Throughput Speed Comparison */}
                  <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Zap className="w-4 h-4 text-emerald-400" />
                        <span>Komparasi Kecepatan Generation (tok/s)</span>
                      </h3>
                      <p className="text-xs text-zinc-500">Makin tinggi bar, makin cepat generasi teks</p>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={providerComparisonData}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.5} />
                          <XAxis type="number" stroke="#71717a" fontSize={10} />
                          <YAxis dataKey="name" type="category" stroke="#a1a1aa" fontSize={10} width={100} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#18181b',
                              borderColor: '#3f3f46',
                              borderRadius: '10px',
                              fontSize: '11px',
                            }}
                          />
                          <Bar dataKey="avgTokSec" name="Throughput (tok/s)" fill="#10b981" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Stacked Token Usage Comparison Chart */}
                <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-indigo-400" />
                      <span>Total Volume Token Per Provider / Model</span>
                    </h3>
                    <p className="text-xs text-zinc-500">Distribusi Prompt vs Completion tokens yang dikonsumsi</p>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={providerComparisonData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.5} />
                        <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                        <YAxis stroke="#71717a" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#18181b',
                            borderColor: '#3f3f46',
                            borderRadius: '10px',
                            fontSize: '11px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                        <Bar dataKey="promptTokens" name="Prompt Tokens" stackId="a" fill="#6366f1" />
                        <Bar dataKey="completionTokens" name="Completion Tokens" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Model Efficiency Summary Table */}
                <div className="bg-[#0c0c0f] border border-zinc-800/80 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
                    <h3 className="text-xs font-bold font-mono text-zinc-200 uppercase tracking-wider">
                      Matriks Perbandingan Efisiensi AI Model
                    </h3>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {providerComparisonData.length} Provider / Models active
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-sans">
                      <thead className="bg-zinc-950/80 text-zinc-400 text-[10px] font-mono uppercase border-b border-zinc-800">
                        <tr>
                          <th className="px-4 py-2.5">Provider / Model</th>
                          <th className="px-4 py-2.5 text-center">Interaksi</th>
                          <th className="px-4 py-2.5 text-right">Avg Latency</th>
                          <th className="px-4 py-2.5 text-right">Throughput</th>
                          <th className="px-4 py-2.5 text-right">Total Tokens</th>
                          <th className="px-4 py-2.5 text-center">Status Efisiensi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/50 text-zinc-300">
                        {providerComparisonData.map((row, idx) => (
                          <tr key={idx} className="hover:bg-zinc-900/40 transition-colors">
                            <td className="px-4 py-3 font-semibold text-white flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                              <span>{row.name}</span>
                            </td>
                            <td className="px-4 py-3 text-center font-mono">{row.messages} msgs</td>
                            <td className="px-4 py-3 text-right font-mono text-amber-300 font-bold">
                              {row.avgLatencyMs} ms
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-emerald-300 font-bold">
                              {row.avgTokSec} tok/s
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-indigo-300">
                              {row.totalTokens.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {row.avgTokSec > 40 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                  <CheckCircle2 className="w-3 h-3" /> Ultra Fast
                                </span>
                              ) : row.avgLatencyMs < 400 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  <Zap className="w-3 h-3" /> High Responsive
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                                  Balanced
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// Compact Sparkline Widget to embed directly in Chat Workspace
export const SessionSparklineWidget: React.FC<{
  messages: any[];
  provider: string;
  model: string;
  onOpenFullAnalytics?: () => void;
}> = ({ messages, provider, model, onOpenFullAnalytics }) => {
  const assistantMsgs = useMemo(() => messages.filter((m) => m.role === 'assistant'), [messages]);

  const stats = useMemo(() => {
    if (assistantMsgs.length === 0) return { totalTok: 0, lastLatency: 0, lastSpeed: 0 };
    const last = assistantMsgs[assistantMsgs.length - 1];
    const cTok = last.tokensUsage?.completionTokens ?? Math.round((last.content || '').length / 4);
    const pTok = last.tokensUsage?.promptTokens ?? Math.round((last.content || '').length / 8);
    const lat = last.latencyMs ?? 250;
    const speed = lat > 0 ? (cTok / (lat / 1000)).toFixed(1) : '0';

    const total = assistantMsgs.reduce((acc, m) => {
      const tot = m.tokensUsage?.totalTokens ?? Math.round((m.content || '').length / 3);
      return acc + tot;
    }, 0);

    return {
      totalTok: total,
      lastLatency: lat,
      lastSpeed: speed,
    };
  }, [assistantMsgs]);

  const sparklineData = useMemo(() => {
    return assistantMsgs.slice(-8).map((m, idx) => ({
      i: idx + 1,
      lat: m.latencyMs ?? 200,
      tok: m.tokensUsage?.totalTokens ?? Math.round((m.content || '').length / 3),
    }));
  }, [assistantMsgs]);

  if (assistantMsgs.length === 0) return null;

  return (
    <div className="flex items-center gap-3 bg-zinc-900/80 border border-zinc-800/80 px-3 py-1.5 rounded-xl shadow-xs text-xs">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
        <div className="font-mono text-[10px] text-zinc-300">
          <span className="text-emerald-400 font-bold">{stats.lastLatency}ms</span>
          <span className="text-zinc-600 mx-1">|</span>
          <span className="text-indigo-300 font-bold">{stats.lastSpeed} tok/s</span>
          <span className="text-zinc-600 mx-1">|</span>
          <span className="text-zinc-400">{stats.totalTok.toLocaleString()} tok</span>
        </div>
      </div>

      {sparklineData.length > 1 && (
        <div className="w-16 h-5 hidden sm:block">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparklineData}>
              <Line type="monotone" dataKey="lat" stroke="#f59e0b" strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {onOpenFullAnalytics && (
        <button
          onClick={onOpenFullAnalytics}
          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-indigo-300 transition-colors"
          title="Buka Analytics Efisiensi Token & Latensi"
        >
          <BarChart3 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
