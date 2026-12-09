import React, { useState, useMemo } from 'react';
import {
  X,
  Zap,
  Activity,
  BarChart3,
  Clock,
  Database,
  AlertCircle,
  TrendingUp,
  Cpu,
  Layers,
  Search,
  ArrowDown,
  Gauge,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AgentPerformanceMetric } from '../types';
import { AgenticImpactTrendChart } from './AgenticImpactTrendChart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';

interface PerformanceDashboardAgentProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: AgentPerformanceMetric[];
}

export const PerformanceDashboardAgent: React.FC<PerformanceDashboardAgentProps> = ({
  isOpen,
  onClose,
  metrics = []
}) => {
  const [activeTab, setActiveTab] = useState<'telemetry' | 'impact_trend'>('impact_trend');
  const statsByAgent = useMemo(() => {
    const agents: Record<string, {
      name: string;
      avgLatency: number;
      totalTokens: number;
      count: number;
      maxLatency: number;
      history: { latency: number; timestamp: number; tokens: number }[];
    }> = {};

    metrics.forEach(m => {
      if (!agents[m.agentId]) {
        agents[m.agentId] = {
          name: m.agentName,
          avgLatency: 0,
          totalTokens: 0,
          count: 0,
          maxLatency: 0,
          history: []
        };
      }
      const a = agents[m.agentId];
      a.count++;
      a.totalTokens += m.tokens.total;
      a.maxLatency = Math.max(a.maxLatency, m.latency);
      a.avgLatency = (a.avgLatency * (a.count - 1) + m.latency) / a.count;
      a.history.push({ latency: m.latency, timestamp: m.timestamp, tokens: m.tokens.total });
    });

    return Object.entries(agents).map(([id, data]) => ({
      id,
      ...data
    })).sort((a, b) => b.avgLatency - a.avgLatency);
  }, [metrics]);

  const totalTokensUsed = useMemo(() => 
    metrics.reduce((acc, m) => acc + m.tokens.total, 0)
  , [metrics]);

  const avgLatencyOverall = useMemo(() => 
    metrics.length > 0 
      ? metrics.reduce((acc, m) => acc + m.latency, 0) / metrics.length 
      : 0
  , [metrics]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-[#0b0d11] border border-emerald-500/20 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-emerald-900/10">
        
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900/40 border-b border-zinc-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                Agentic Performance Dashboard
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[10px] uppercase font-semibold">
                  Real-time Telemetry
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Monitoring latency, token consumption, and agentic bottleneck analysis.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="px-6 py-4 bg-zinc-900/20 border-b border-zinc-800/40 grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
          <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <Clock className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Avg Latency</span>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-cyan-400">{(avgLatencyOverall / 1000).toFixed(2)}</span>
              <span className="text-xs text-zinc-500 pb-1.5">seconds</span>
            </div>
          </div>
          <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <Database className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Total Tokens</span>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-emerald-400">{totalTokensUsed.toLocaleString()}</span>
              <span className="text-xs text-zinc-500 pb-1.5">units</span>
            </div>
          </div>
          <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <Cpu className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Active Agents</span>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-amber-400">{statsByAgent.length}</span>
              <span className="text-xs text-zinc-500 pb-1.5">orchestrators</span>
            </div>
          </div>
          <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <Activity className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase">System Status</span>
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-bold text-emerald-400">Healthy</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="px-6 py-2.5 bg-zinc-900/30 border-b border-zinc-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('impact_trend')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'impact_trend'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Agentic Impact Trends & Bottlenecks</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'telemetry'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Raw Agent Telemetry</span>
            </button>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">
            Correlating Latency, Tokens & Artifact Complexity
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-zinc-950/40">
          {activeTab === 'impact_trend' ? (
            <AgenticImpactTrendChart metrics={metrics} />
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Latency Matrix */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                      <BarChart3 className="w-4 h-4 text-cyan-400" />
                      Agent Latency Matrix
                    </h3>
                    <span className="text-[10px] text-zinc-500 font-mono">Higher is slower</span>
                  </div>
                  <div className="h-[300px] bg-zinc-900/40 border border-zinc-800 p-4 rounded-2xl">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statsByAgent} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                        <XAxis type="number" stroke="#71717a" fontSize={10} hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          stroke="#71717a" 
                          fontSize={10} 
                          width={80}
                        />
                        <Tooltip 
                          cursor={{ fill: '#ffffff0a' }}
                          contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                        />
                        <Bar dataKey="avgLatency" name="Avg Latency (ms)" radius={[0, 4, 4, 0]}>
                          {statsByAgent.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.avgLatency > 5000 ? '#f87171' : entry.avgLatency > 2000 ? '#fbbf24' : '#22d3ee'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Token Consumption */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                      <Database className="w-4 h-4 text-emerald-400" />
                      Token Burn Rate
                    </h3>
                    <span className="text-[10px] text-zinc-500 font-mono">Cumulative usage</span>
                  </div>
                  <div className="h-[300px] bg-zinc-900/40 border border-zinc-800 p-4 rounded-2xl">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metrics}>
                        <defs>
                          <linearGradient id="colorTokens" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis dataKey="timestamp" hide />
                        <YAxis stroke="#71717a" fontSize={10} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                        />
                        <Area type="monotone" dataKey="tokens.total" stroke="#10b981" fillOpacity={1} fill="url(#colorTokens)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Bottleneck Analysis */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  Agentic Bottleneck Analysis
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {statsByAgent.map(agent => (
                    <div key={agent.id} className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                          <span className="text-sm font-bold text-zinc-200">{agent.name}</span>
                        </div>
                        {agent.avgLatency > 3000 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase">
                            High Latency
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-zinc-500">Avg Response</span>
                          <span className="text-zinc-300 font-mono">{(agent.avgLatency / 1000).toFixed(2)}s</span>
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-zinc-500">Peak Latency</span>
                          <span className="text-zinc-300 font-mono">{(agent.maxLatency / 1000).toFixed(2)}s</span>
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-zinc-500">Token Efficiency</span>
                          <span className="text-emerald-400 font-mono">{(agent.totalTokens / agent.count).toFixed(0)} t/msg</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                        <span className="text-[10px] text-zinc-500">Call Count</span>
                        <span className="text-xs font-bold text-zinc-300">{agent.count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-600 font-mono">
          <div className="flex gap-4">
            <span>Telemetry Source: App Internal Bridge</span>
            <span>Sampling: All Sessions</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-500">
            <TrendingUp className="w-3 h-3" />
            <span>Optimization: Context-Aware Pruning Active</span>
          </div>
        </div>

      </div>
    </div>
  );
};
