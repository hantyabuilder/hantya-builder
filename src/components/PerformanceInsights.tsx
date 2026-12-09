import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Zap,
  Cpu,
  Activity,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  GitMerge,
  Sliders,
  RefreshCw,
  Play,
  Wrench,
  Info,
  TrendingUp,
  Clock,
  Database,
  Filter,
  Download,
  Layers,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
  Server,
  X,
  Gauge,
  Network
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface SubAgentTelemetry {
  id: string;
  name: string;
  role: string;
  phase: 'Phase 1: Ingestion' | 'Phase 2: Analysis' | 'Phase 3: Refactor' | 'Phase 4: Verification';
  throughputTokSec: number; // tok/s
  latencyMs: number; // ms
  processedTokens: number;
  totalDurationMs: number;
  queueDepth: number;
  cpuUsagePct: number;
  memoryMb: number;
  errorRatePct: number;
  workersCount: number;
  status: 'optimal' | 'warning' | 'bottleneck' | 'idle';
  rootCause?: string;
  recommendation?: string;
  historicalLatency: number[]; // Time series array of 10 points
}

const INITIAL_TELEMETRY_NODES: SubAgentTelemetry[] = [
  {
    id: 'ast_parser',
    name: 'AST Parser Agent',
    role: 'Tree-sitter AST & Babel Node Generator',
    phase: 'Phase 1: Ingestion',
    throughputTokSec: 280,
    latencyMs: 120,
    processedTokens: 42500,
    totalDurationMs: 152,
    queueDepth: 0,
    cpuUsagePct: 38,
    memoryMb: 128,
    errorRatePct: 0.1,
    workersCount: 4,
    status: 'optimal',
    historicalLatency: [115, 122, 118, 120, 125, 119, 121, 117, 123, 120],
  },
  {
    id: 'context_pruner',
    name: 'Context & Prompt Pruner',
    role: 'Token Window Truncation & AST Simplifier',
    phase: 'Phase 1: Ingestion',
    throughputTokSec: 310,
    latencyMs: 95,
    processedTokens: 38200,
    totalDurationMs: 123,
    queueDepth: 0,
    cpuUsagePct: 24,
    memoryMb: 96,
    errorRatePct: 0.0,
    workersCount: 2,
    status: 'optimal',
    historicalLatency: [90, 92, 98, 95, 96, 91, 94, 97, 95, 93],
  },
  {
    id: 'type_checker',
    name: 'Type Checker & Compiler',
    role: 'TypeScript Compiler API & Type Diagnostics',
    phase: 'Phase 2: Analysis',
    throughputTokSec: 52,
    latencyMs: 820,
    processedTokens: 89400,
    totalDurationMs: 1720,
    queueDepth: 14,
    cpuUsagePct: 94,
    memoryMb: 680,
    errorRatePct: 2.4,
    workersCount: 1,
    status: 'bottleneck',
    rootCause: 'Single-threaded TS Compiler API lock during monorepo type checking causes parallel worker starvation.',
    recommendation: 'Increase parallel worker pool to 4 nodes and enable incremental AST type declaration caching.',
    historicalLatency: [650, 710, 780, 810, 840, 820, 860, 890, 850, 820],
  },
  {
    id: 'code_analyzer',
    name: 'Static Code Analyzer',
    role: 'Control Flow & Cyclomatic Complexity Audit',
    phase: 'Phase 2: Analysis',
    throughputTokSec: 195,
    latencyMs: 240,
    processedTokens: 54100,
    totalDurationMs: 277,
    queueDepth: 2,
    cpuUsagePct: 52,
    memoryMb: 210,
    errorRatePct: 0.4,
    workersCount: 3,
    status: 'optimal',
    historicalLatency: [230, 245, 238, 240, 242, 239, 241, 244, 237, 240],
  },
  {
    id: 'dep_resolver',
    name: 'Dependency Graph Resolver',
    role: 'Module Import & Circular Dependency Mapper',
    phase: 'Phase 2: Analysis',
    throughputTokSec: 160,
    latencyMs: 310,
    processedTokens: 41200,
    totalDurationMs: 258,
    queueDepth: 1,
    cpuUsagePct: 45,
    memoryMb: 180,
    errorRatePct: 0.2,
    workersCount: 2,
    status: 'optimal',
    historicalLatency: [300, 315, 308, 310, 312, 305, 318, 309, 311, 310],
  },
  {
    id: 'refactor_engine',
    name: 'AST Refactor Engine',
    role: 'LLM Code Rewriter & Structural Transformer',
    phase: 'Phase 3: Refactor',
    throughputTokSec: 74,
    latencyMs: 590,
    processedTokens: 112000,
    totalDurationMs: 1510,
    queueDepth: 8,
    cpuUsagePct: 88,
    memoryMb: 520,
    errorRatePct: 1.8,
    workersCount: 2,
    status: 'warning',
    rootCause: 'High prompt token volume on complex multi-file refactoring chunks slows down model token generation.',
    recommendation: 'Enable streamed chunking and split refactoring steps across sub-agent micro-sessions.',
    historicalLatency: [480, 520, 560, 580, 610, 590, 620, 600, 580, 590],
  },
  {
    id: 'safety_gate',
    name: 'Safety & Policy Gate',
    role: 'Security Audit & Vulnerability Scanner',
    phase: 'Phase 4: Verification',
    throughputTokSec: 240,
    latencyMs: 145,
    processedTokens: 32000,
    totalDurationMs: 133,
    queueDepth: 0,
    cpuUsagePct: 32,
    memoryMb: 140,
    errorRatePct: 0.0,
    workersCount: 2,
    status: 'optimal',
    historicalLatency: [140, 148, 142, 145, 147, 143, 146, 144, 145, 145],
  },
  {
    id: 'lint_verifier',
    name: 'Lint & Formatting Verifier',
    role: 'ESLint, Prettier & Style Rule Validation',
    phase: 'Phase 4: Verification',
    throughputTokSec: 260,
    latencyMs: 130,
    processedTokens: 29500,
    totalDurationMs: 113,
    queueDepth: 0,
    cpuUsagePct: 28,
    memoryMb: 110,
    errorRatePct: 0.1,
    workersCount: 2,
    status: 'optimal',
    historicalLatency: [128, 132, 130, 129, 131, 130, 128, 133, 130, 130],
  },
];

export const PerformanceInsights: React.FC = () => {
  const [telemetry, setTelemetry] = useState<SubAgentTelemetry[]>(INITIAL_TELEMETRY_NODES);
  const [selectedPhase, setSelectedPhase] = useState<string>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('type_checker');
  const [chartViewMode, setChartViewMode] = useState<'dual_axis' | 'dag_flow' | 'scatter'>('dual_axis');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [workloadPreset, setWorkloadPreset] = useState<string>('complex_react_refactor');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoOptimized, setAutoOptimized] = useState<boolean>(false);

  const chartSvgRef = useRef<SVGSVGElement>(null);
  const dagSvgRef = useRef<SVGSVGElement>(null);
  const scatterSvgRef = useRef<SVGSVGElement>(null);

  // Auto-simulation loop for live telemetry updates
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isSimulating) {
      interval = setInterval(() => {
        setTelemetry((prev) =>
          prev.map((node) => {
            // Introduce realistic micro-jitter
            const jitterThroughput = Math.max(
              20,
              Math.min(450, node.throughputTokSec + (Math.random() * 24 - 12))
            );
            const jitterLatency = Math.max(
              40,
              Math.min(1200, node.latencyMs + (Math.random() * 40 - 20))
            );
            const updatedLatencyHistory = [...node.historicalLatency.slice(1), Math.round(jitterLatency)];

            // Dynamically evaluate bottleneck status
            let status: 'optimal' | 'warning' | 'bottleneck' = 'optimal';
            if (jitterLatency > 700 || jitterThroughput < 60 || node.queueDepth > 10) {
              status = 'bottleneck';
            } else if (jitterLatency > 400 || jitterThroughput < 100 || node.queueDepth > 4) {
              status = 'warning';
            }

            return {
              ...node,
              throughputTokSec: Math.round(jitterThroughput),
              latencyMs: Math.round(jitterLatency),
              processedTokens: node.processedTokens + Math.round(jitterThroughput * 0.5),
              historicalLatency: updatedLatencyHistory,
              status,
            };
          })
        );
      }, 800);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulating]);

  // Filtered nodes
  const filteredNodes = useMemo(() => {
    return telemetry.filter((node) => {
      const matchesPhase = selectedPhase === 'all' || node.phase === selectedPhase;
      const matchesSearch =
        node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        node.role.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesPhase && matchesSearch;
    });
  }, [telemetry, selectedPhase, searchQuery]);

  // Bottleneck calculation summary
  const bottlenecks = useMemo(() => {
    return telemetry.filter((n) => n.status === 'bottleneck' || n.status === 'warning');
  }, [telemetry]);

  const criticalBottleneck = useMemo(() => {
    return telemetry.reduce((max, curr) => (curr.latencyMs > (max?.latencyMs || 0) ? curr : max), telemetry[0]);
  }, [telemetry]);

  const totalThroughput = useMemo(() => {
    return telemetry.reduce((acc, curr) => acc + curr.throughputTokSec, 0);
  }, [telemetry]);

  const avgLatency = useMemo(() => {
    return Math.round(telemetry.reduce((acc, curr) => acc + curr.latencyMs, 0) / (telemetry.length || 1));
  }, [telemetry]);

  // Selected node detailed view
  const selectedNode = useMemo(() => {
    return telemetry.find((n) => n.id === selectedNodeId) || telemetry[0];
  }, [telemetry, selectedNodeId]);

  // Handle Auto-Optimize
  const handleAutoOptimize = () => {
    setTelemetry((prev) =>
      prev.map((node) => {
        if (node.status === 'bottleneck' || node.status === 'warning') {
          return {
            ...node,
            workersCount: Math.min(8, node.workersCount + 3),
            latencyMs: Math.round(node.latencyMs * 0.35),
            throughputTokSec: Math.round(node.throughputTokSec * 2.8),
            queueDepth: 0,
            cpuUsagePct: 42,
            errorRatePct: 0.1,
            status: 'optimal',
            rootCause: undefined,
            recommendation: 'Parallel workers scaled to 4+ nodes. AST declaration caching applied successfully.',
          };
        }
        return node;
      })
    );
    setAutoOptimized(true);
    setTimeout(() => setAutoOptimized(false), 4000);
  };

  // --------------------------------------------------------------------------
  // D3 Render: Dual Axis Chart (Throughput Tok/s vs Latency ms)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (chartViewMode !== 'dual_axis' || !chartSvgRef.current) return;

    const svg = d3.select(chartSvgRef.current);
    svg.selectAll('*').remove();

    const containerWidth = chartSvgRef.current.parentElement?.clientWidth || 700;
    const height = 300;
    const margin = { top: 35, right: 65, bottom: 65, left: 65 };
    const width = containerWidth - margin.left - margin.right;

    svg.attr('viewBox', `0 0 ${containerWidth} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scaleBand()
      .domain(filteredNodes.map((d) => d.name))
      .range([0, width])
      .padding(0.35);

    // Left Y Axis: Throughput (tok/s)
    const yLeft = d3
      .scaleLinear()
      .domain([0, (d3.max(filteredNodes, (d) => d.throughputTokSec) || 300) * 1.25])
      .range([height - margin.top - margin.bottom, 0]);

    // Right Y Axis: Latency (ms)
    const yRight = d3
      .scaleLinear()
      .domain([0, (d3.max(filteredNodes, (d) => d.latencyMs) || 900) * 1.2])
      .range([height - margin.top - margin.bottom, 0]);

    // Background Grid lines
    g.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.08)
      .call(
        d3
          .axisLeft(yLeft)
          .ticks(5)
          .tickSize(-width)
          .tickFormat(() => '')
      );

    // X Axis
    const xAxis = g
      .append('g')
      .attr('transform', `translate(0,${height - margin.top - margin.bottom})`)
      .call(d3.axisBottom(x));

    xAxis
      .selectAll('text')
      .attr('transform', 'rotate(-18)')
      .attr('text-anchor', 'end')
      .attr('dx', '-.8em')
      .attr('dy', '.15em')
      .attr('fill', '#a1a1aa')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    xAxis.selectAll('line').attr('stroke', '#27272a');
    xAxis.select('.domain').attr('stroke', '#27272a');

    // Left Y Axis (Throughput)
    const yAxisLeftG = g.append('g').call(d3.axisLeft(yLeft).ticks(5));
    yAxisLeftG.selectAll('text').attr('fill', '#818cf8').attr('font-size', '10px').attr('font-family', 'monospace');
    yAxisLeftG.selectAll('line').attr('stroke', '#27272a');
    yAxisLeftG.select('.domain').attr('stroke', '#27272a');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', -50)
      .attr('x', -(height - margin.top - margin.bottom) / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#818cf8')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .attr('font-family', 'sans-serif')
      .text('THROUGHPUT (tok/s)');

    // Right Y Axis (Latency)
    const yAxisRightG = g
      .append('g')
      .attr('transform', `translate(${width}, 0)`)
      .call(d3.axisRight(yRight).ticks(5));
    yAxisRightG.selectAll('text').attr('fill', '#f43f5e').attr('font-size', '10px').attr('font-family', 'monospace');
    yAxisRightG.selectAll('line').attr('stroke', '#27272a');
    yAxisRightG.select('.domain').attr('stroke', '#27272a');

    g.append('text')
      .attr('transform', 'rotate(90)')
      .attr('y', -width - 48)
      .attr('x', (height - margin.top - margin.bottom) / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f43f5e')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .attr('font-family', 'sans-serif')
      .text('LATENCY (ms)');

    // Create Tooltip Div element
    const tooltip = d3
      .select('body')
      .selectAll('.d3-perf-tooltip')
      .data([0])
      .join('div')
      .attr(
        'class',
        'd3-perf-tooltip fixed z-[200] hidden pointer-events-none p-3 bg-zinc-950/95 border border-zinc-800 rounded-xl shadow-2xl text-xs font-mono text-zinc-200 backdrop-blur-md max-w-xs'
      );

    // Render Bars: Throughput
    g.selectAll('.bar-throughput')
      .data(filteredNodes)
      .enter()
      .append('rect')
      .attr('class', 'bar-throughput')
      .attr('x', (d) => x(d.name) || 0)
      .attr('y', (d) => yLeft(d.throughputTokSec))
      .attr('width', x.bandwidth())
      .attr('height', (d) => height - margin.top - margin.bottom - yLeft(d.throughputTokSec))
      .attr('rx', 4)
      .attr('fill', (d) =>
        d.status === 'bottleneck'
          ? 'url(#grad-bottleneck)'
          : d.status === 'warning'
          ? 'url(#grad-warning)'
          : 'url(#grad-throughput)'
      )
      .attr('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        tooltip.style('display', 'block').html(`
          <div class="flex items-center gap-2 mb-1.5 border-b border-zinc-800 pb-1">
            <span class="w-2 h-2 rounded-full ${
              d.status === 'bottleneck'
                ? 'bg-rose-500 animate-ping'
                : d.status === 'warning'
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }"></span>
            <span class="font-bold text-zinc-100">${d.name}</span>
          </div>
          <div class="space-y-1 text-[11px]">
            <div class="flex justify-between">
              <span class="text-zinc-500">Throughput:</span>
              <span class="text-indigo-400 font-bold">${d.throughputTokSec} tok/s</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">Latency:</span>
              <span class="text-rose-400 font-bold">${d.latencyMs} ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">Workers:</span>
              <span class="text-zinc-300">${d.workersCount} threads</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">Queue Depth:</span>
              <span class="text-zinc-300">${d.queueDepth} pending</span>
            </div>
          </div>
        `);
      })
      .on('mousemove', (event) => {
        tooltip.style('left', `${event.clientX + 15}px`).style('top', `${event.clientY - 15}px`);
      })
      .on('mouseout', () => {
        tooltip.style('display', 'none');
      })
      .on('click', (event, d) => {
        setSelectedNodeId(d.id);
      });

    // Render Line: Latency
    const lineGenerator = d3
      .line<SubAgentTelemetry>()
      .x((d) => (x(d.name) || 0) + x.bandwidth() / 2)
      .y((d) => yRight(d.latencyMs))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(filteredNodes)
      .attr('fill', 'none')
      .attr('stroke', '#f43f5e')
      .attr('stroke-width', 2.5)
      .attr('stroke-dasharray', '4 2')
      .attr('d', lineGenerator);

    // Render Dots on Latency Line
    g.selectAll('.dot-latency')
      .data(filteredNodes)
      .enter()
      .append('circle')
      .attr('class', 'dot-latency')
      .attr('cx', (d) => (x(d.name) || 0) + x.bandwidth() / 2)
      .attr('cy', (d) => yRight(d.latencyMs))
      .attr('r', (d) => (d.status === 'bottleneck' ? 7 : 4))
      .attr('fill', (d) => (d.status === 'bottleneck' ? '#f43f5e' : d.status === 'warning' ? '#f59e0b' : '#818cf8'))
      .attr('stroke', '#09090b')
      .attr('stroke-width', 2)
      .attr('cursor', 'pointer')
      .on('click', (event, d) => setSelectedNodeId(d.id));

    // Gradients
    const defs = svg.append('defs');

    const gradThroughput = defs.append('linearGradient').attr('id', 'grad-throughput').attr('x1', '0').attr('y1', '0').attr('x2', '0').attr('y2', '1');
    gradThroughput.append('stop').attr('offset', '0%').attr('stop-color', '#6366f1').attr('stop-opacity', 0.9);
    gradThroughput.append('stop').attr('offset', '100%').attr('stop-color', '#4338ca').attr('stop-opacity', 0.4);

    const gradBottleneck = defs.append('linearGradient').attr('id', 'grad-bottleneck').attr('x1', '0').attr('y1', '0').attr('x2', '0').attr('y2', '1');
    gradBottleneck.append('stop').attr('offset', '0%').attr('stop-color', '#f43f5e').attr('stop-opacity', 0.9);
    gradBottleneck.append('stop').attr('offset', '100%').attr('stop-color', '#9f1239').attr('stop-opacity', 0.5);

    const gradWarning = defs.append('linearGradient').attr('id', 'grad-warning').attr('x1', '0').attr('y1', '0').attr('x2', '0').attr('y2', '1');
    gradWarning.append('stop').attr('offset', '0%').attr('stop-color', '#f59e0b').attr('stop-opacity', 0.9);
    gradWarning.append('stop').attr('offset', '100%').attr('stop-color', '#b45309').attr('stop-opacity', 0.4);
  }, [chartViewMode, filteredNodes]);

  // --------------------------------------------------------------------------
  // D3 Render: DAG Execution Topology Flow Graph
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (chartViewMode !== 'dag_flow' || !dagSvgRef.current) return;

    const svg = d3.select(dagSvgRef.current);
    svg.selectAll('*').remove();

    const containerWidth = dagSvgRef.current.parentElement?.clientWidth || 700;
    const height = 300;
    svg.attr('viewBox', `0 0 ${containerWidth} ${height}`);

    const phases = ['Phase 1: Ingestion', 'Phase 2: Analysis', 'Phase 3: Refactor', 'Phase 4: Verification'];
    const phaseX = d3
      .scalePoint()
      .domain(phases)
      .range([100, containerWidth - 100]);

    // Group nodes by phase
    const phaseGroups: Record<string, SubAgentTelemetry[]> = {};
    phases.forEach((p) => {
      phaseGroups[p] = telemetry.filter((n) => n.phase === p);
    });

    // Draw Phase Column Background Cards
    phases.forEach((p) => {
      const xPos = phaseX(p) || 0;
      svg
        .append('rect')
        .attr('x', xPos - 75)
        .attr('y', 20)
        .attr('width', 150)
        .attr('height', height - 40)
        .attr('rx', 12)
        .attr('fill', '#09090b')
        .attr('stroke', '#27272a')
        .attr('stroke-dasharray', '3 3');

      svg
        .append('text')
        .attr('x', xPos)
        .attr('y', 40)
        .attr('text-anchor', 'middle')
        .attr('fill', '#71717a')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'sans-serif')
        .text(p.toUpperCase());
    });

    // Calculate Node Y coordinates
    const nodeCoords: Record<string, { x: number; y: number }> = {};

    phases.forEach((p) => {
      const group = phaseGroups[p] || [];
      const xPos = phaseX(p) || 0;
      const startY = 70;
      const gapY = (height - 100) / Math.max(1, group.length);

      group.forEach((node, idx) => {
        const yPos = startY + idx * gapY + gapY / 2;
        nodeCoords[node.id] = { x: xPos, y: yPos };
      });
    });

    // Draw Links between consecutive phases
    const links: { source: string; target: string }[] = [
      { source: 'ast_parser', target: 'type_checker' },
      { source: 'ast_parser', target: 'code_analyzer' },
      { source: 'context_pruner', target: 'dep_resolver' },
      { source: 'type_checker', target: 'refactor_engine' },
      { source: 'code_analyzer', target: 'refactor_engine' },
      { source: 'dep_resolver', target: 'refactor_engine' },
      { source: 'refactor_engine', target: 'safety_gate' },
      { source: 'refactor_engine', target: 'lint_verifier' },
    ];

    links.forEach((link) => {
      const src = nodeCoords[link.source];
      const tgt = nodeCoords[link.target];
      if (!src || !tgt) return;

      const srcNode = telemetry.find((n) => n.id === link.source);
      const isSrcBottleneck = srcNode?.status === 'bottleneck';

      const linePath = d3.path();
      linePath.moveTo(src.x + 50, src.y);
      linePath.bezierCurveTo((src.x + tgt.x) / 2, src.y, (src.x + tgt.x) / 2, tgt.y, tgt.x - 50, tgt.y);

      svg
        .append('path')
        .attr('d', linePath.toString())
        .attr('fill', 'none')
        .attr('stroke', isSrcBottleneck ? '#f43f5e' : '#6366f1')
        .attr('stroke-width', isSrcBottleneck ? 2.5 : 1.5)
        .attr('stroke-opacity', 0.5)
        .attr('stroke-dasharray', isSrcBottleneck ? '4 2' : 'none');
    });

    // Draw Nodes
    telemetry.forEach((node) => {
      const coord = nodeCoords[node.id];
      if (!coord) return;

      const isBottleneck = node.status === 'bottleneck';
      const isSelected = selectedNodeId === node.id;

      const nodeG = svg
        .append('g')
        .attr('transform', `translate(${coord.x - 60}, ${coord.y - 20})`)
        .attr('cursor', 'pointer')
        .on('click', () => setSelectedNodeId(node.id));

      nodeG
        .append('rect')
        .attr('width', 120)
        .attr('height', 40)
        .attr('rx', 8)
        .attr('fill', isBottleneck ? '#180e12' : isSelected ? '#1e1b4b' : '#18181b')
        .attr('stroke', isBottleneck ? '#f43f5e' : isSelected ? '#818cf8' : '#27272a')
        .attr('stroke-width', isSelected ? 2 : 1);

      nodeG
        .append('text')
        .attr('x', 60)
        .attr('y', 18)
        .attr('text-anchor', 'middle')
        .attr('fill', isBottleneck ? '#f43f5e' : '#f4f4f5')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'sans-serif')
        .text(node.name.replace(' Agent', ''));

      nodeG
        .append('text')
        .attr('x', 60)
        .attr('y', 30)
        .attr('text-anchor', 'middle')
        .attr('fill', '#9ca3af')
        .attr('font-size', '8px')
        .attr('font-family', 'monospace')
        .text(`${node.throughputTokSec} t/s | ${node.latencyMs}ms`);
    });
  }, [chartViewMode, telemetry, selectedNodeId]);

  // --------------------------------------------------------------------------
  // D3 Render: Scatter Matrix (Latency vs Throughput Quadrants)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (chartViewMode !== 'scatter' || !scatterSvgRef.current) return;

    const svg = d3.select(scatterSvgRef.current);
    svg.selectAll('*').remove();

    const containerWidth = scatterSvgRef.current.parentElement?.clientWidth || 700;
    const height = 300;
    const margin = { top: 30, right: 40, bottom: 50, left: 60 };
    const width = containerWidth - margin.left - margin.right;

    svg.attr('viewBox', `0 0 ${containerWidth} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([0, 1000]).range([0, width]);
    const yScale = d3.scaleLinear().domain([0, 400]).range([height - margin.top - margin.bottom, 0]);

    // Quadrant Lines
    const midX = xScale(450);
    const midY = yScale(150);

    // Quadrant Background Shading
    g.append('rect')
      .attr('x', midX)
      .attr('y', 0)
      .attr('width', width - midX)
      .attr('height', midY)
      .attr('fill', '#f43f5e')
      .attr('fill-opacity', 0.05);

    g.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', midX)
      .attr('height', midY)
      .attr('fill', '#10b981')
      .attr('fill-opacity', 0.05);

    // Axes
    g.append('g')
      .attr('transform', `translate(0, ${height - margin.top - margin.bottom})`)
      .call(d3.axisBottom(xScale).ticks(6))
      .selectAll('text')
      .attr('fill', '#71717a')
      .attr('font-family', 'monospace');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .selectAll('text')
      .attr('fill', '#71717a')
      .attr('font-family', 'monospace');

    // Axis Labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height - margin.top - 5)
      .attr('text-anchor', 'middle')
      .attr('fill', '#a1a1aa')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .text('LATENCY (ms) → Lower is Better');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -(height - margin.top - margin.bottom) / 2)
      .attr('y', -42)
      .attr('text-anchor', 'middle')
      .attr('fill', '#a1a1aa')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .text('THROUGHPUT (tok/s) → Higher is Better');

    // Quadrant Labels
    g.append('text').attr('x', 15).attr('y', 20).attr('fill', '#10b981').attr('font-size', '10px').attr('font-weight', 'bold').text('⚡ OPTIMAL ZONE');
    g.append('text').attr('x', width - 130).attr('y', 20).attr('fill', '#f43f5e').attr('font-size', '10px').attr('font-weight', 'bold').text('🚨 BOTTLENECK ZONE');

    // Scatter Bubbles
    g.selectAll('.scatter-bubble')
      .data(filteredNodes)
      .enter()
      .append('circle')
      .attr('cx', (d) => xScale(d.latencyMs))
      .attr('cy', (d) => yScale(d.throughputTokSec))
      .attr('r', (d) => Math.sqrt(d.processedTokens) / 12)
      .attr('fill', (d) => (d.status === 'bottleneck' ? '#f43f5e' : d.status === 'warning' ? '#f59e0b' : '#6366f1'))
      .attr('fill-opacity', 0.7)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', (d) => (d.id === selectedNodeId ? 2 : 0))
      .attr('cursor', 'pointer')
      .on('click', (e, d) => setSelectedNodeId(d.id));

    g.selectAll('.scatter-label')
      .data(filteredNodes)
      .enter()
      .append('text')
      .attr('x', (d) => xScale(d.latencyMs) + 12)
      .attr('y', (d) => yScale(d.throughputTokSec) + 4)
      .attr('fill', '#d4d4d8')
      .attr('font-size', '9px')
      .attr('font-family', 'monospace')
      .text((d) => d.name.replace(' Agent', ''));
  }, [chartViewMode, filteredNodes, selectedNodeId]);

  // Export Telemetry
  const handleExportTelemetry = () => {
    const blob = new Blob([JSON.stringify(telemetry, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-telemetry-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] text-zinc-100 font-sans overflow-hidden select-none border border-zinc-800 rounded-2xl shadow-2xl">
      {/* Top Header */}
      <div className="p-4 sm:p-6 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center shadow-lg shadow-indigo-950/40">
            <Zap className="w-5 h-5 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-zinc-100">Performance Insights</h2>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-[9px] font-mono text-indigo-300 font-bold uppercase tracking-wider">
                D3 Sub-Agent Profiler
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Real-time token throughput (tok/s), sub-agent latency profiling, and parallel node bottleneck identification.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              isSimulating
                ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-md shadow-amber-950/30'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-amber-400' : 'fill-current'}`} />
            <span>{isSimulating ? 'Live Telemetry Active' : 'Run Live Benchmark'}</span>
          </button>

          <button
            onClick={handleAutoOptimize}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-950/40"
            title="Automatically scale parallel workers and resolve bottleneck delays"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Auto-Optimize Bottlenecks</span>
          </button>

          <button
            onClick={handleExportTelemetry}
            className="p-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-xl transition-colors"
            title="Export Telemetry Report"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Auto-Optimized Notification Banner */}
      <AnimatePresence>
        {autoOptimized && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-emerald-500/10 border-b border-emerald-500/30 px-6 py-2.5 flex items-center justify-between text-xs text-emerald-300 font-mono"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Bottlenecks Resolved!</strong> Sub-agent parallel workers scaled to 4+ threads. Declaration AST caching enabled.
              </span>
            </div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400/70">Optimization Applied</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Dashboard Grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin scrollbar-thumb-zinc-800">
        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">Total Throughput</span>
              <Gauge className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-bold text-indigo-300">{totalThroughput}</span>
              <span className="text-xs font-mono text-zinc-500">tok/s</span>
            </div>
            <div className="text-[10px] text-zinc-500 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-400" />
              <span>+18.4% vs baseline</span>
            </div>
          </div>

          <div className="p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">Avg Sub-Agent Latency</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-bold text-amber-300">{avgLatency}</span>
              <span className="text-xs font-mono text-zinc-500">ms</span>
            </div>
            <div className="text-[10px] text-zinc-500">Target: &lt; 300ms</div>
          </div>

          <div className="p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">Active Bottlenecks</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-2xl font-mono font-bold ${bottlenecks.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {bottlenecks.length}
              </span>
              <span className="text-xs font-mono text-zinc-500">nodes</span>
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">
              {criticalBottleneck ? `Max: ${criticalBottleneck.name.split(' ')[0]}` : 'All Clear'}
            </div>
          </div>

          <div className="p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">Parallel Sub-Agents</span>
              <Network className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-bold text-emerald-300">{telemetry.length}</span>
              <span className="text-xs font-mono text-zinc-500">active</span>
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">4 Pipelines Linked</div>
          </div>
        </div>

        {/* Bottleneck Diagnostic Banner (If bottlenecks detected) */}
        {criticalBottleneck && criticalBottleneck.status === 'bottleneck' && (
          <div className="p-4 bg-rose-950/20 border border-rose-900/50 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                <AlertTriangle className="w-5 h-5 text-rose-400 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">Parallel Bottleneck Identified</span>
                  <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-rose-500/20 text-rose-300 font-bold">
                    {criticalBottleneck.name}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 mt-1 max-w-2xl leading-relaxed">
                  {criticalBottleneck.rootCause || 'High thread queue and latency detected during complex refactoring pipeline execution.'}
                </p>
                {criticalBottleneck.recommendation && (
                  <div className="text-[11px] text-zinc-400 mt-1 font-mono flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      <strong>Recommendation:</strong> {criticalBottleneck.recommendation}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleAutoOptimize}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shrink-0 shadow-lg shadow-rose-950/50 transition-all flex items-center gap-2"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Apply Fix Now</span>
            </button>
          </div>
        )}

        {/* Main D3 Chart Canvas Container */}
        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
          {/* Controls Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-200">
                Sub-Agent Performance Telemetry Visualization
              </h3>
            </div>

            {/* D3 View Mode Switcher */}
            <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-xl">
              <button
                onClick={() => setChartViewMode('dual_axis')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                  chartViewMode === 'dual_axis'
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Dual Axis (Tok/s & Latency)
              </button>
              <button
                onClick={() => setChartViewMode('dag_flow')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                  chartViewMode === 'dag_flow'
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                DAG Parallel Flow
              </button>
              <button
                onClick={() => setChartViewMode('scatter')}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                  chartViewMode === 'scatter'
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Scatter Quadrant Matrix
              </button>
            </div>
          </div>

          {/* Filters & Search Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none max-w-full">
              <span className="text-zinc-500 font-mono text-[10px] uppercase font-bold mr-1">Phase Filter:</span>
              {['all', 'Phase 1: Ingestion', 'Phase 2: Analysis', 'Phase 3: Refactor', 'Phase 4: Verification'].map((phase) => (
                <button
                  key={phase}
                  onClick={() => setSelectedPhase(phase)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap border transition-all ${
                    selectedPhase === phase
                      ? 'bg-zinc-800 border-zinc-700 text-white font-bold'
                      : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  {phase === 'all' ? 'All Phases' : phase.split(':')[1]}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search sub-agent name or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 w-full sm:w-64 font-mono"
            />
          </div>

          {/* Render Active D3 Chart View */}
          <div className="relative w-full h-[300px] bg-zinc-950 rounded-xl border border-zinc-800/80 p-2 overflow-hidden">
            {chartViewMode === 'dual_axis' && <svg ref={chartSvgRef} className="w-full h-full" />}
            {chartViewMode === 'dag_flow' && <svg ref={dagSvgRef} className="w-full h-full" />}
            {chartViewMode === 'scatter' && <svg ref={scatterSvgRef} className="w-full h-full" />}
          </div>
        </div>

        {/* Sub-Agent Telemetry Node Grid & Selected Node Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sub-Agent List */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-400">
                Parallel Sub-Agent Node Directory ({filteredNodes.length})
              </h3>
              <span className="text-[10px] font-mono text-zinc-500">Click node for deep diagnostics</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredNodes.map((node) => {
                const isSelected = selectedNodeId === node.id;
                const isBottleneck = node.status === 'bottleneck';

                return (
                  <div
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500/60 shadow-lg shadow-indigo-950/40'
                        : isBottleneck
                        ? 'bg-rose-950/20 border-rose-900/50 hover:border-rose-700/60'
                        : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isBottleneck
                                ? 'bg-rose-500 animate-pulse'
                                : node.status === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                          ></span>
                          <h4 className="text-xs font-bold text-zinc-100">{node.name}</h4>
                        </div>
                        <p className="text-[10px] text-zinc-500 line-clamp-1 mt-0.5">{node.role}</p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold border ${
                          isBottleneck
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            : node.status === 'warning'
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {node.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t border-zinc-800/50">
                      <div>
                        <span className="text-[9px] text-zinc-500 uppercase block">Throughput</span>
                        <span className="font-bold text-indigo-400">{node.throughputTokSec} tok/s</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-zinc-500 uppercase block">Latency</span>
                        <span className="font-bold text-rose-400">{node.latencyMs} ms</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Sub-Agent Inspector Drawer */}
          {selectedNode && (
            <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-zinc-200">Sub-Agent Diagnostics</span>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">{selectedNode.phase.split(':')[1]}</span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-zinc-100">{selectedNode.name}</h4>
                <p className="text-xs text-zinc-400 mt-0.5">{selectedNode.role}</p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800">
                  <div className="text-[9px] text-zinc-500 uppercase">Throughput</div>
                  <div className="font-bold text-indigo-400 text-sm">{selectedNode.throughputTokSec} tok/s</div>
                </div>
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800">
                  <div className="text-[9px] text-zinc-500 uppercase">Latency</div>
                  <div className="font-bold text-rose-400 text-sm">{selectedNode.latencyMs} ms</div>
                </div>
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800">
                  <div className="text-[9px] text-zinc-500 uppercase">Parallel Workers</div>
                  <div className="font-bold text-zinc-200 text-sm">{selectedNode.workersCount} threads</div>
                </div>
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800">
                  <div className="text-[9px] text-zinc-500 uppercase">Queue Depth</div>
                  <div className="font-bold text-zinc-200 text-sm">{selectedNode.queueDepth} pending</div>
                </div>
              </div>

              {/* Sparkline Latency History */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase">Historical Latency Trend</span>
                <div className="h-12 bg-zinc-950 rounded-xl border border-zinc-800 p-2 flex items-end gap-1">
                  {selectedNode.historicalLatency.map((val, idx) => {
                    const maxVal = Math.max(...selectedNode.historicalLatency, 100);
                    const heightPct = Math.round((val / maxVal) * 100);
                    return (
                      <div
                        key={idx}
                        className="flex-1 bg-indigo-500/40 hover:bg-indigo-400 rounded-t transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${val} ms`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Root Cause & Recommendations */}
              {selectedNode.rootCause && (
                <div className="p-3 bg-rose-950/20 border border-rose-900/40 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Identified Bottleneck Cause:</span>
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">{selectedNode.rootCause}</p>
                </div>
              )}

              {selectedNode.recommendation && (
                <div className="p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Actionable Recommendation:</span>
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">{selectedNode.recommendation}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
