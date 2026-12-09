import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Zap,
  Clock,
  AlertTriangle,
  CheckCircle2,
  X,
  Play,
  Pause,
  RotateCcw,
  Download,
  Filter,
  BarChart3,
  Cpu,
  TrendingUp,
  Brain,
  ShieldAlert,
  Sparkles,
  Maximize2,
  Minimize2,
  Settings,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

export interface TelemetryDataPoint {
  time: string;
  timestamp: number;
  tokensPerSec: number;
  promptTokens: number;
  completionTokens: number;
  architectLatency: number;
  coderLatency: number;
  linterLatency: number;
  securityLatency: number;
  executorLatency: number;
  totalLatency: number;
}

export interface SubAgentMetric {
  id: string;
  name: string;
  role: string;
  avgLatencyMs: number;
  p95LatencyMs: number;
  throughputTokSec: number;
  status: 'healthy' | 'warning' | 'bottleneck';
  totalCalls: number;
  errorRate: number;
}

interface GlobalTelemetryOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  activeProvider?: string;
  activeModel?: string;
}

export const GlobalTelemetryOverlay: React.FC<GlobalTelemetryOverlayProps> = ({
  isOpen,
  onClose,
  activeProvider = 'google',
  activeModel = 'gemini-2.5-flash',
}) => {
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(1);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('all');
  const [isExpandedView, setIsExpandedView] = useState<boolean>(false);
  const [timeWindow, setTimeWindow] = useState<'30s' | '1m' | '5m'>('1m');

  // Time-series telemetry store
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryDataPoint[]>(() => {
    const initial: TelemetryDataPoint[] = [];
    const now = Date.now();
    for (let i = 20; i >= 0; i--) {
      const ts = now - i * 3000;
      const timeStr = new Date(ts).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
      initial.push({
        time: timeStr,
        timestamp: ts,
        tokensPerSec: Math.floor(45 + Math.random() * 35),
        promptTokens: Math.floor(1200 + Math.random() * 400),
        completionTokens: Math.floor(350 + Math.random() * 250),
        architectLatency: Math.floor(120 + Math.random() * 80),
        coderLatency: Math.floor(450 + Math.random() * 250),
        linterLatency: Math.floor(80 + Math.random() * 50),
        securityLatency: Math.floor(180 + Math.random() * 120),
        executorLatency: Math.floor(320 + Math.random() * 180),
        totalLatency: Math.floor(1150 + Math.random() * 600),
      });
    }
    return initial;
  });

  // Simulated live telemetry stream generator
  useEffect(() => {
    if (!isLiveStreaming) return;

    const intervalMs = Math.max(1000 / simulationSpeed, 500);

    const timer = setInterval(() => {
      const now = Date.now();
      const timeStr = new Date(now).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });

      // Occasionally introduce a bottleneck spike in CoderAgent or SecurityAudit
      const isSpike = Math.random() > 0.82;
      const coderSpike = isSpike ? Math.floor(1200 + Math.random() * 900) : Math.floor(400 + Math.random() * 250);
      const securitySpike = Math.random() > 0.88 ? Math.floor(950 + Math.random() * 600) : Math.floor(150 + Math.random() * 100);

      const newPoint: TelemetryDataPoint = {
        time: timeStr,
        timestamp: now,
        tokensPerSec: Math.floor(isSpike ? 22 + Math.random() * 15 : 55 + Math.random() * 40),
        promptTokens: Math.floor(1400 + Math.random() * 500),
        completionTokens: Math.floor(400 + Math.random() * 300),
        architectLatency: Math.floor(110 + Math.random() * 60),
        coderLatency: coderSpike,
        linterLatency: Math.floor(75 + Math.random() * 45),
        securityLatency: securitySpike,
        executorLatency: Math.floor(280 + Math.random() * 160),
        totalLatency: 110 + coderSpike + 75 + securitySpike + 280,
      };

      setTelemetryHistory((prev) => {
        const updated = [...prev, newPoint];
        // Keep max 40 points
        if (updated.length > 40) return updated.slice(updated.length - 40);
        return updated;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isLiveStreaming, simulationSpeed]);

  // Derived Real-time Aggregates
  const latestPoint = telemetryHistory[telemetryHistory.length - 1] || {
    tokensPerSec: 0,
    promptTokens: 0,
    completionTokens: 0,
    totalLatency: 0,
    coderLatency: 0,
    architectLatency: 0,
    linterLatency: 0,
    securityLatency: 0,
    executorLatency: 0,
  };

  const avgThroughput = useMemo(() => {
    if (telemetryHistory.length === 0) return 0;
    const sum = telemetryHistory.reduce((acc, curr) => acc + curr.tokensPerSec, 0);
    return Math.round(sum / telemetryHistory.length);
  }, [telemetryHistory]);

  const peakThroughput = useMemo(() => {
    if (telemetryHistory.length === 0) return 0;
    return Math.max(...telemetryHistory.map((d) => d.tokensPerSec));
  }, [telemetryHistory]);

  // Calculate Sub-Agent Metrics & Bottleneck Status
  const subAgentMetrics = useMemo<SubAgentMetric[]>(() => {
    if (telemetryHistory.length === 0) return [];

    const getAvg = (key: keyof TelemetryDataPoint) =>
      Math.round(telemetryHistory.reduce((acc, curr) => acc + (curr[key] as number), 0) / telemetryHistory.length);

    const getP95 = (key: keyof TelemetryDataPoint) => {
      const sorted = [...telemetryHistory].map((d) => d[key] as number).sort((a, b) => a - b);
      const index = Math.floor(sorted.length * 0.95);
      return sorted[index] || sorted[sorted.length - 1] || 0;
    };

    const agents = [
      {
        id: 'coder',
        name: 'CoderAgent',
        role: 'Code Generation & Refactoring',
        avgLatencyMs: getAvg('coderLatency'),
        p95LatencyMs: getP95('coderLatency'),
        throughputTokSec: Math.round(avgThroughput * 1.1),
        totalCalls: telemetryHistory.length * 2,
        errorRate: 0.8,
      },
      {
        id: 'executor',
        name: 'ExecutorAgent',
        role: 'AST Validation & Stdio Run',
        avgLatencyMs: getAvg('executorLatency'),
        p95LatencyMs: getP95('executorLatency'),
        throughputTokSec: Math.round(avgThroughput * 0.8),
        totalCalls: telemetryHistory.length,
        errorRate: 0.2,
      },
      {
        id: 'security',
        name: 'SecurityAuditAgent',
        role: 'Vulnerability & Rule Check',
        avgLatencyMs: getAvg('securityLatency'),
        p95LatencyMs: getP95('securityLatency'),
        throughputTokSec: Math.round(avgThroughput * 0.9),
        totalCalls: Math.floor(telemetryHistory.length * 0.8),
        errorRate: 0.0,
      },
      {
        id: 'architect',
        name: 'ArchitectAgent',
        role: 'Context Graph Planning',
        avgLatencyMs: getAvg('architectLatency'),
        p95LatencyMs: getP95('architectLatency'),
        throughputTokSec: Math.round(avgThroughput * 1.2),
        totalCalls: Math.floor(telemetryHistory.length * 0.6),
        errorRate: 0.1,
      },
      {
        id: 'linter',
        name: 'LinterAgent',
        role: 'TypeScript Type Checking',
        avgLatencyMs: getAvg('linterLatency'),
        p95LatencyMs: getP95('linterLatency'),
        throughputTokSec: Math.round(avgThroughput * 1.4),
        totalCalls: telemetryHistory.length * 3,
        errorRate: 0.0,
      },
    ];

    return agents.map((agent) => {
      let status: 'healthy' | 'warning' | 'bottleneck' = 'healthy';
      if (agent.avgLatencyMs > 750 || agent.p95LatencyMs > 1200) {
        status = 'bottleneck';
      } else if (agent.avgLatencyMs > 380 || agent.p95LatencyMs > 700) {
        status = 'warning';
      }
      return { ...agent, status };
    });
  }, [telemetryHistory, avgThroughput]);

  // Identify Active Bottleneck
  const currentBottleneck = useMemo(() => {
    return subAgentMetrics.find((a) => a.status === 'bottleneck') || subAgentMetrics.find((a) => a.status === 'warning');
  }, [subAgentMetrics]);

  // Export Log File
  const exportTelemetryJson = () => {
    const dataStr = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        provider: activeProvider,
        model: activeModel,
        summary: {
          avgThroughputTokSec: avgThroughput,
          peakThroughputTokSec: peakThroughput,
          activeBottleneck: currentBottleneck?.name || 'None',
        },
        subAgents: subAgentMetrics,
        timeSeriesData: telemetryHistory,
      },
      null,
      2
    );
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `agentic_telemetry_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      >
        <motion.div
          initial={{ scale: 0.95, y: 15 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 15 }}
          className={`bg-[#060608] border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-200 font-sans transition-all duration-300 ${
            isExpandedView ? 'w-full h-[95vh]' : 'w-full max-w-6xl h-[88vh]'
          }`}
        >
          {/* Header Bar */}
          <div className="px-5 py-3.5 bg-[#0a0a0e] border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-emerald-500 p-0.5 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <div className="w-full h-full bg-zinc-950 rounded-[10px] flex items-center justify-center">
                  <Activity className="w-5 h-5 text-purple-400 animate-pulse" />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-sm tracking-wide text-zinc-100 uppercase">Global Telemetry Overlay</h2>
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold flex items-center gap-1">
                    <Zap className="w-3 h-3 text-purple-400" />
                    LIVE TELEMETRY
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 font-mono">
                  Real-time Token Throughput & Sub-Agent Bottleneck Diagnostic Stream ({activeModel})
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-2.5">
              {/* Simulation Controls */}
              <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
                <button
                  onClick={() => setIsLiveStreaming(!isLiveStreaming)}
                  className={`p-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1 ${
                    isLiveStreaming ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title={isLiveStreaming ? 'Pause live metric streaming' : 'Resume live telemetry streaming'}
                >
                  {isLiveStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isLiveStreaming ? 'LIVE' : 'PAUSED'}</span>
                </button>

                <div className="h-4 w-px bg-zinc-800 my-auto" />

                <select
                  value={simulationSpeed}
                  onChange={(e) => setSimulationSpeed(Number(e.target.value))}
                  className="bg-transparent text-[10px] font-mono text-zinc-400 font-bold focus:outline-none cursor-pointer px-1"
                  title="Simulation tick speed"
                >
                  <option value={1} className="bg-zinc-950 text-zinc-200">
                    1x Speed
                  </option>
                  <option value={2} className="bg-zinc-950 text-zinc-200">
                    2x Fast
                  </option>
                  <option value={5} className="bg-zinc-950 text-zinc-200">
                    5x Stress
                  </option>
                </select>
              </div>

              {/* Export JSON */}
              <button
                onClick={exportTelemetryJson}
                className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-xl transition-colors"
                title="Export telemetry benchmark JSON"
              >
                <Download className="w-4 h-4" />
              </button>

              {/* Toggle Expand */}
              <button
                onClick={() => setIsExpandedView(!isExpandedView)}
                className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-xl transition-colors hidden sm:block"
                title={isExpandedView ? 'Restore normal view' : 'Expand full screen'}
              >
                {isExpandedView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="p-2 bg-zinc-900 hover:bg-rose-500/20 hover:text-rose-400 border border-zinc-800 text-zinc-400 rounded-xl transition-colors"
                title="Close overlay"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Top KPI Metric Cards Bar */}
          <div className="p-4 bg-zinc-950/70 border-b border-zinc-800/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* KPI 1: Tokens / Sec */}
            <div className="p-3 bg-[#0c0c12] border border-purple-500/20 rounded-xl flex items-center justify-between shadow-sm">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Token Throughput
                </div>
                <div className="text-xl font-mono font-black text-white mt-1">
                  {latestPoint.tokensPerSec} <span className="text-xs font-normal text-zinc-400">tok/s</span>
                </div>
                <div className="text-[10px] text-zinc-500 font-mono mt-0.5">Avg: {avgThroughput} tok/s | Peak: {peakThroughput}</div>
              </div>
              <div className="p-2.5 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-400">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 2: Total Latency */}
            <div className="p-3 bg-[#0c0c12] border border-indigo-500/20 rounded-xl flex items-center justify-between shadow-sm">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Agent Workflow Latency
                </div>
                <div className="text-xl font-mono font-black text-white mt-1">
                  {latestPoint.totalLatency} <span className="text-xs font-normal text-zinc-400">ms</span>
                </div>
                <div className="text-[10px] text-zinc-500 font-mono mt-0.5">End-to-End Execution Loop</div>
              </div>
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
                <Cpu className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 3: Prompt vs Completion Tokens */}
            <div className="p-3 bg-[#0c0c12] border border-emerald-500/20 rounded-xl flex items-center justify-between shadow-sm">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <BarChart3 className="w-3 h-3" /> Token Breakdown
                </div>
                <div className="text-xl font-mono font-black text-white mt-1">
                  {latestPoint.promptTokens + latestPoint.completionTokens} <span className="text-xs font-normal text-zinc-400">tok</span>
                </div>
                <div className="text-[10px] text-zinc-500 font-mono mt-0.5">
                  In: {latestPoint.promptTokens} | Out: {latestPoint.completionTokens}
                </div>
              </div>
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
                <Layers className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 4: Workflow Health & Bottleneck */}
            <div
              className={`p-3 border rounded-xl flex items-center justify-between shadow-sm ${
                currentBottleneck?.status === 'bottleneck'
                  ? 'bg-rose-950/20 border-rose-500/40'
                  : currentBottleneck?.status === 'warning'
                  ? 'bg-amber-950/20 border-amber-500/40'
                  : 'bg-emerald-950/20 border-emerald-500/40'
              }`}
            >
              <div>
                <div
                  className={`text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 ${
                    currentBottleneck?.status === 'bottleneck'
                      ? 'text-rose-400'
                      : currentBottleneck?.status === 'warning'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  <ShieldAlert className="w-3 h-3" /> Workflow Bottleneck
                </div>
                <div className="text-sm font-bold text-white mt-1 truncate max-w-[140px]">
                  {currentBottleneck ? currentBottleneck.name : 'All Optimal'}
                </div>
                <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                  {currentBottleneck ? `${currentBottleneck.avgLatencyMs}ms avg (${currentBottleneck.status.toUpperCase()})` : '0 Bottlenecks Detected'}
                </div>
              </div>
              <div
                className={`p-2.5 rounded-xl ${
                  currentBottleneck?.status === 'bottleneck'
                    ? 'bg-rose-500/20 text-rose-300'
                    : currentBottleneck?.status === 'warning'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {currentBottleneck?.status === 'bottleneck' ? (
                  <AlertTriangle className="w-5 h-5 text-rose-400 animate-bounce" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                )}
              </div>
            </div>
          </div>

          {/* Main Dashboard Content Grid */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {/* Graph 1: Real-time Token Throughput Stream (Recharts AreaChart) */}
            <div className="bg-[#09090e] border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-400" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-100">Real-time Token Generation Throughput (tok/sec)</h3>
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded bg-purple-500" />
                    <span className="text-zinc-400">Throughput (tok/s)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded bg-emerald-500" />
                    <span className="text-zinc-400">Completion Tokens</span>
                  </div>
                </div>
              </div>

              {/* Recharts Area Chart */}
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetryHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorTok" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorComp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" vertical={false} />
                    <XAxis dataKey="time" stroke="#52525b" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} />
                    <YAxis stroke="#52525b" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0c0c14',
                        borderColor: '#27272a',
                        borderRadius: '0.75rem',
                        fontSize: '11px',
                        color: '#f4f4f5',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)',
                      }}
                    />
                    <Area type="monotone" dataKey="tokensPerSec" name="Tokens/sec" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#colorTok)" />
                    <Area type="monotone" dataKey="completionTokens" name="Completion Tokens" stroke="#10b981" strokeWidth={1.5} fillOpacity={1} fill="url(#colorComp)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Graph 2 & Bottleneck Breakdown: Sub-Agent Latency Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Left 2 Cols: Recharts Sub-Agent Latency Bar Chart */}
              <div className="lg:col-span-2 bg-[#09090e] border border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-100">Sub-Agent Latency Breakdown (Average vs P95 ms)</h3>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">Lower is better</span>
                </div>

                <div className="h-64 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subAgentMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" vertical={false} />
                      <XAxis dataKey="name" stroke="#52525b" tick={{ fontSize: 10, fill: '#a1a1aa' }} tickLine={false} />
                      <YAxis stroke="#52525b" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0c0c14',
                          borderColor: '#27272a',
                          borderRadius: '0.75rem',
                          fontSize: '11px',
                          color: '#f4f4f5',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Bar dataKey="avgLatencyMs" name="Avg Latency (ms)" fill="#6366f1" radius={[4, 4, 0, 0]}>
                        {subAgentMetrics.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.status === 'bottleneck' ? '#f43f5e' : entry.status === 'warning' ? '#f59e0b' : '#6366f1'}
                          />
                        ))}
                      </Bar>
                      <Bar dataKey="p95LatencyMs" name="P95 Latency (ms)" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.6} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Right 1 Col: Actionable Bottleneck Diagnostics Panel */}
              <div className="bg-[#09090e] border border-zinc-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2.5">
                    <Brain className="w-4 h-4 text-purple-400" />
                    <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-100">Bottleneck Recommendations</h3>
                  </div>

                  <div className="mt-3 space-y-3">
                    {subAgentMetrics.map((agent) => (
                      <div
                        key={agent.id}
                        className={`p-2.5 rounded-xl border text-xs space-y-1 transition-all ${
                          agent.status === 'bottleneck'
                            ? 'bg-rose-950/20 border-rose-500/30 text-rose-200'
                            : agent.status === 'warning'
                            ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                            : 'bg-zinc-900/60 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-white">{agent.name}</span>
                          <span
                            className={`px-2 py-0.2 rounded text-[9px] font-bold uppercase ${
                              agent.status === 'bottleneck'
                                ? 'bg-rose-500/20 text-rose-400'
                                : agent.status === 'warning'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {agent.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono flex justify-between">
                          <span>Latency: {agent.avgLatencyMs}ms</span>
                          <span>Calls: {agent.totalCalls}</span>
                        </div>

                        {/* Recommendation */}
                        {agent.status === 'bottleneck' && (
                          <div className="text-[10px] text-rose-300 font-sans mt-1 bg-rose-900/30 p-1.5 rounded border border-rose-800/40">
                            💡 <strong>Action:</strong> Prune input context or switch to flash model to resolve bottleneck.
                          </div>
                        )}
                        {agent.status === 'warning' && (
                          <div className="text-[10px] text-amber-300 font-sans mt-1 bg-amber-900/30 p-1.5 rounded border border-amber-800/40">
                            ⚡ <strong>Note:</strong> Moderate latency. Consider caching system prompts.
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-500 text-center">
                  Live telemetry powered by Recharts & Antigravity Monitor
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
