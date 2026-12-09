import React, { useState, useMemo } from 'react';
import {
  Zap,
  Clock,
  Database,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Activity,
  Layers,
  Filter,
  FileCode,
  Gauge,
  Sparkles,
  ArrowUpRight,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  ScatterChart,
  Scatter,
  Line,
  Bar,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { AgentPerformanceMetric, CodeArtifact, AgenticImpactMetricPoint } from '../types';

interface AgenticImpactTrendChartProps {
  metrics?: AgentPerformanceMetric[];
  artifacts?: CodeArtifact[];
}

export const AgenticImpactTrendChart: React.FC<AgenticImpactTrendChartProps> = ({
  metrics = [],
  artifacts = [],
}) => {
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('all');
  const [metricViewMode, setMetricViewMode] = useState<'latency_complexity' | 'tokens_complexity' | 'efficiency_index'>('latency_complexity');
  const [highlightBottlenecksOnly, setHighlightBottlenecksOnly] = useState<boolean>(false);

  // Synthesize or calculate impact correlation points
  const impactData: AgenticImpactMetricPoint[] = useMemo(() => {
    const agentNames = [
      { id: 'batch_refactor', name: 'Batch Refactor Agent' },
      { id: 'security_scanner', name: 'Security Scanner' },
      { id: 'a11y_linter', name: 'Accessibility Linter' },
      { id: 'test_generator', name: 'Unit Test Generator' },
      { id: 'prompt_chain', name: 'Prompt Chain Runner' },
      { id: 'code_contextizer', name: 'Code Contextizer' },
    ];

    const fileList = artifacts.length > 0 ? artifacts : [
      { id: 'art_1', filename: 'src/App.tsx', code: 'export default function App() {\n  // 450 lines\n}' },
      { id: 'art_2', filename: 'src/components/ChatWorkspace.tsx', code: 'export const ChatWorkspace = () => {\n  // 380 lines\n}' },
      { id: 'art_3', filename: 'src/components/ArtifactViewer.tsx', code: 'export const ArtifactViewer = () => {\n  // 720 lines\n}' },
      { id: 'art_4', filename: 'src/utils/aiSuggestionEngine.ts', code: 'export function fetchAISuggestions() {\n  // 140 lines\n}' },
      { id: 'art_5', filename: 'src/components/Sidebar.tsx', code: 'export const Sidebar = () => {\n  // 290 lines\n}' },
    ];

    const dataPoints: AgenticImpactMetricPoint[] = [];

    fileList.forEach((art, fIdx) => {
      const loc = (art.code || '').split('\n').length || (50 + (fIdx * 120));
      const astComplexity = Math.min(100, Math.round(loc * 0.12 + ((fIdx % 3) * 15) + 18));

      agentNames.forEach((agent, aIdx) => {
        // Find matching telemetry if present
        const matchingTelemetry = metrics.find(m => m.agentId === agent.id);
        
        // Base simulation factor
        const baseLatency = (matchingTelemetry?.latency || (1200 + (aIdx * 450))) + (loc * (3.5 + aIdx));
        const promptTokens = Math.round(loc * 3.8 + 400 + (aIdx * 150));
        const completionTokens = Math.round(loc * 1.6 + 250 + (aIdx * 80));
        const totalTokens = promptTokens + completionTokens;
        
        // Efficiency: LOC processed per second / tokens
        const efficiencyRatio = Number(((loc / (baseLatency / 1000)) / (totalTokens / 1000)).toFixed(2));
        
        // Bottleneck identification rule:
        // High latency relative to complexity (> 4500ms for < 200 loc, or latency > 6500ms) OR Token Burn > 3500 for small file
        const isBottleneck = baseLatency > 5200 || (loc < 250 && baseLatency > 3800) || (efficiencyRatio < 0.12);
        let bottleneckReason = undefined;
        if (baseLatency > 5200) {
          bottleneckReason = `High Execution Latency (${(baseLatency / 1000).toFixed(1)}s) on ${loc} LOC`;
        } else if (efficiencyRatio < 0.12) {
          bottleneckReason = `Suboptimal Token-to-Throughput ratio (${efficiencyRatio})`;
        }

        dataPoints.push({
          id: `impact_${agent.id}_${art.id || fIdx}`,
          agentId: agent.id,
          agentName: agent.name,
          artifactFilename: art.filename || `File_${fIdx + 1}.tsx`,
          linesOfCode: loc,
          complexityScore: astComplexity,
          latencyMs: Math.round(baseLatency),
          promptTokens,
          completionTokens,
          totalTokens,
          efficiencyRatio,
          isBottleneck,
          bottleneckReason,
          timestamp: Date.now() - (fIdx * 300000) - (aIdx * 60000),
        });
      });
    });

    return dataPoints;
  }, [metrics, artifacts]);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return impactData.filter(d => {
      const matchAgent = selectedAgentFilter === 'all' || d.agentId === selectedAgentFilter;
      const matchBottleneck = !highlightBottlenecksOnly || d.isBottleneck;
      return matchAgent && matchBottleneck;
    });
  }, [impactData, selectedAgentFilter, highlightBottlenecksOnly]);

  // Bottleneck statistics
  const bottleneckStats = useMemo(() => {
    const total = impactData.length;
    const bottlenecks = impactData.filter(d => d.isBottleneck);
    const avgEfficiency = (impactData.reduce((acc, curr) => acc + curr.efficiencyRatio, 0) / (total || 1)).toFixed(2);
    
    // Most bottlenecked agent
    const agentCounts: Record<string, number> = {};
    bottlenecks.forEach(b => {
      agentCounts[b.agentName] = (agentCounts[b.agentName] || 0) + 1;
    });
    let topBottleneckAgent = 'None';
    let maxCount = 0;
    Object.entries(agentCounts).forEach(([name, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topBottleneckAgent = name;
      }
    });

    return {
      totalCount: total,
      bottlenecksCount: bottlenecks.length,
      bottleneckPercentage: Math.round((bottlenecks.length / (total || 1)) * 100),
      avgEfficiency,
      topBottleneckAgent,
    };
  }, [impactData]);

  // Color mapping per agent
  const agentColors: Record<string, string> = {
    batch_refactor: '#818cf8', // Indigo
    security_scanner: '#f87171', // Red
    a11y_linter: '#38bdf8', // Sky
    test_generator: '#34d399', // Emerald
    prompt_chain: '#fbbf24', // Amber
    code_contextizer: '#c084fc', // Purple
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>TOTAL ANALYZED RUNS</span>
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-bold font-mono text-zinc-100">{bottleneckStats.totalCount}</div>
          <p className="text-[10px] text-zinc-500">Across {artifacts.length || 5} Workspace Artifacts</p>
        </div>

        <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>BOTTLENECK RATE</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold font-mono text-amber-400">{bottleneckStats.bottlenecksCount}</span>
            <span className="text-xs font-mono text-zinc-400">({bottleneckStats.bottleneckPercentage}%)</span>
          </div>
          <p className="text-[10px] text-amber-400/80">Exceeding latency / token tolerance</p>
        </div>

        <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>AVG EFFICIENCY INDEX</span>
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400">{bottleneckStats.avgEfficiency}</div>
          <p className="text-[10px] text-zinc-500">LOC/sec per 1k token expenditure</p>
        </div>

        <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>PRIMARY BOTTLENECK</span>
            <Layers className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-sm font-bold font-mono text-rose-300 truncate">{bottleneckStats.topBottleneckAgent}</div>
          <p className="text-[10px] text-zinc-500">Requires prompt context pruning</p>
        </div>
      </div>

      {/* Interactive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900/40 border border-zinc-800">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs font-semibold text-zinc-300">Filter Agent:</span>
          <select
            value={selectedAgentFilter}
            onChange={(e) => setSelectedAgentFilter(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500 font-mono"
          >
            <option value="all">All Agents ({impactData.length})</option>
            <option value="batch_refactor">Batch Refactor Agent</option>
            <option value="security_scanner">Security Scanner</option>
            <option value="a11y_linter">Accessibility Linter</option>
            <option value="test_generator">Unit Test Generator</option>
            <option value="prompt_chain">Prompt Chain Runner</option>
            <option value="code_contextizer">Code Contextizer</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-zinc-800/80 p-0.5 rounded-lg border border-zinc-700/60 text-xs">
            <button
              type="button"
              onClick={() => setMetricViewMode('latency_complexity')}
              className={`px-2.5 py-1 rounded-md transition-all font-mono text-[11px] ${
                metricViewMode === 'latency_complexity'
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Latency vs Complexity
            </button>
            <button
              type="button"
              onClick={() => setMetricViewMode('tokens_complexity')}
              className={`px-2.5 py-1 rounded-md transition-all font-mono text-[11px] ${
                metricViewMode === 'tokens_complexity'
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Tokens vs LOC
            </button>
            <button
              type="button"
              onClick={() => setMetricViewMode('efficiency_index')}
              className={`px-2.5 py-1 rounded-md transition-all font-mono text-[11px] ${
                metricViewMode === 'efficiency_index'
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Efficiency Index
            </button>
          </div>

          <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={highlightBottlenecksOnly}
              onChange={(e) => setHighlightBottlenecksOnly(e.target.checked)}
              className="rounded border-zinc-700 text-amber-500 focus:ring-0 bg-zinc-800"
            />
            <span className={highlightBottlenecksOnly ? 'text-amber-400 font-semibold' : ''}>Bottlenecks Only</span>
          </label>
        </div>
      </div>

      {/* Main Chart Visualization */}
      <div className="p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider font-mono">
              {metricViewMode === 'latency_complexity' && 'Agent Latency (ms) vs Artifact Complexity (AST Score)'}
              {metricViewMode === 'tokens_complexity' && 'Token Consumption vs Lines of Code (LOC)'}
              {metricViewMode === 'efficiency_index' && 'Agent Efficiency Index Across Artifacts'}
            </h4>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">
            {filteredData.length} data points mapped
          </span>
        </div>

        <div className="h-[320px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {metricViewMode === 'latency_complexity' ? (
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  type="number"
                  dataKey="complexityScore"
                  name="Complexity Score"
                  unit=" pts"
                  stroke="#71717a"
                  fontSize={10}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  dataKey="latencyMs"
                  name="Latency"
                  unit="ms"
                  stroke="#71717a"
                  fontSize={10}
                  tickLine={false}
                />
                <ZAxis type="number" dataKey="totalTokens" range={[60, 300]} name="Total Tokens" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as AgenticImpactMetricPoint;
                      return (
                        <div className="bg-zinc-900/95 border border-zinc-700 p-3 rounded-xl shadow-xl text-xs space-y-1.5 backdrop-blur-md min-w-[220px]">
                          <div className="flex items-center justify-between border-b border-zinc-800 pb-1">
                            <span className="font-bold text-indigo-300">{data.agentName}</span>
                            {data.isBottleneck && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[9px] font-bold uppercase">
                                Bottleneck
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono">
                            <span className="text-zinc-500">File:</span> {data.artifactFilename}
                          </div>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] font-mono pt-1">
                            <div><span className="text-zinc-500">Latency:</span> <span className="text-cyan-400 font-bold">{data.latencyMs}ms</span></div>
                            <div><span className="text-zinc-500">Complexity:</span> <span className="text-zinc-200">{data.complexityScore} pts</span></div>
                            <div><span className="text-zinc-500">LOC:</span> <span className="text-zinc-200">{data.linesOfCode}</span></div>
                            <div><span className="text-zinc-500">Tokens:</span> <span className="text-emerald-400">{data.totalTokens}</span></div>
                          </div>
                          {data.bottleneckReason && (
                            <div className="text-[10px] text-amber-400 pt-1 border-t border-zinc-800/80">
                              ⚠️ {data.bottleneckReason}
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter data={filteredData} name="Agent Runs">
                  {filteredData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isBottleneck ? '#f59e0b' : (agentColors[entry.agentId] || '#818cf8')}
                      stroke={entry.isBottleneck ? '#fbbf24' : '#ffffff20'}
                      strokeWidth={entry.isBottleneck ? 2 : 1}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            ) : metricViewMode === 'tokens_complexity' ? (
              <ComposedChart data={filteredData} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="artifactFilename" stroke="#71717a" fontSize={10} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="promptTokens" name="Prompt Tokens" fill="#6366f1" radius={[4, 4, 0, 0]} stackId="a" />
                <Bar dataKey="completionTokens" name="Completion Tokens" fill="#10b981" radius={[4, 4, 0, 0]} stackId="a" />
                <Line type="monotone" dataKey="linesOfCode" name="Lines of Code (LOC)" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            ) : (
              <ComposedChart data={filteredData} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="artifactFilename" stroke="#71717a" fontSize={10} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="efficiencyRatio" name="Efficiency Ratio (LOC/sec/kTok)" fill="#34d399" radius={[4, 4, 0, 0]}>
                  {filteredData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.efficiencyRatio < 0.15 ? '#f87171' : entry.efficiencyRatio < 0.3 ? '#fbbf24' : '#34d399'} />
                  ))}
                </Bar>
                <Line type="monotone" dataKey="complexityScore" name="Complexity Score" stroke="#818cf8" strokeWidth={2} />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Identified Bottlenecks Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Detected Efficiency Bottlenecks & Optimization Advice
          </h4>
          <span className="text-[10px] text-zinc-500 font-mono">Real-time heuristics</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {impactData.filter(d => d.isBottleneck).slice(0, 4).map((b) => (
            <div
              key={b.id}
              className="p-3.5 rounded-xl bg-gradient-to-br from-zinc-900/80 to-zinc-950 border border-amber-500/20 hover:border-amber-500/40 transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs font-bold text-zinc-200 font-mono">{b.agentName}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] font-mono font-semibold">
                  {(b.latencyMs / 1000).toFixed(2)}s Latency
                </span>
              </div>

              <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 font-mono">
                <FileCode className="w-3 h-3 text-zinc-500" />
                <span>{b.artifactFilename}</span>
                <span className="text-zinc-600">({b.linesOfCode} LOC • {b.complexityScore} pts)</span>
              </div>

              <div className="p-2 rounded-lg bg-zinc-950/60 border border-zinc-800/80 text-[11px] text-zinc-300">
                <span className="text-amber-400 font-semibold font-mono">Optimization: </span>
                {b.linesOfCode > 400
                  ? 'File size exceeds 400 LOC. Apply Batch Refactor into smaller sub-modules to reduce AST traversal time.'
                  : 'High token overhead in system prompt. Pin active milestones and enable context pruning to accelerate inference.'}
              </div>
            </div>
          ))}

          {impactData.filter(d => d.isBottleneck).length === 0 && (
            <div className="col-span-2 p-6 rounded-xl bg-zinc-900/30 border border-emerald-500/20 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
              <p className="text-xs font-semibold text-emerald-300">All Agents Operating Within Target Efficiency Bounds</p>
              <p className="text-[10px] text-zinc-500">Latency is below 5.0s threshold with optimal token-to-complexity distribution.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
