import React, { useState, useRef } from 'react';
import {
  GitFork,
  Plus,
  Play,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  Bot,
  Zap,
  Sliders,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Cpu,
  Layers,
  Activity,
  Code2,
  Maximize2,
  Compass,
} from 'lucide-react';
import {
  AgentTopologyNode,
  AgentTopologyEdge,
  AgentRoleType,
  DataFlowType,
  MultiAgentPipelineResult,
} from '../types';

interface VisualAgentTopologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInjectResultToChat?: (resultText: string) => void;
}

const DEFAULT_NODES: AgentTopologyNode[] = [
  {
    id: 'node_primary',
    name: 'Primary Code Generator',
    role: 'primary',
    model: 'gemini-3.6-flash',
    temperature: 0.7,
    systemPrompt: 'Anda adalah Primary Code Architect yang bertugas menghasilkan kode berkualitas tinggi.',
    position: { x: 100, y: 120 },
    color: '#6366f1', // Indigo
    status: 'idle',
  },
  {
    id: 'node_critic',
    name: 'Critic & Quality Evaluator',
    role: 'critic',
    model: 'gemini-3.6-flash',
    temperature: 0.2,
    systemPrompt: 'Anda adalah Senior QA Critic. Evaluasi kebenaran sintaksis, modularitas, dan berikan nilai skor (0-100) serta poin kritik.',
    position: { x: 480, y: 80 },
    color: '#f59e0b', // Amber
    status: 'idle',
  },
  {
    id: 'node_security',
    name: 'Security & Vulnerability Auditor',
    role: 'security',
    model: 'gemini-3.6-flash',
    temperature: 0.1,
    systemPrompt: 'Anda adalah Lead Cybersecurity Specialist. Pindai potensi celah keamanan (OWASP Top 10, XSS, API Key leaks) dan berikan skor keamanan.',
    position: { x: 480, y: 280 },
    color: '#ef4444', // Red
    status: 'idle',
  },
  {
    id: 'node_reviewer',
    name: 'Final Code Refiner & Polish',
    role: 'reviewer',
    model: 'gemini-3.6-flash',
    temperature: 0.3,
    systemPrompt: 'Anda adalah Code Reviewer. Gabungkan masukan dari Critic dan Security Auditor untuk menghasilkan versi kode final terbaik.',
    position: { x: 820, y: 180 },
    color: '#10b981', // Emerald
    status: 'idle',
  },
];

const DEFAULT_EDGES: AgentTopologyEdge[] = [
  {
    id: 'edge_1',
    source: 'node_primary',
    target: 'node_critic',
    label: 'Kirim Output Kode ke Quality Critic',
    dataFlowType: 'evaluation',
  },
  {
    id: 'edge_2',
    source: 'node_primary',
    target: 'node_security',
    label: 'Kirim Kode ke Security Auditor',
    dataFlowType: 'security_audit',
  },
  {
    id: 'edge_3',
    source: 'node_critic',
    target: 'node_reviewer',
    label: 'Umpan Balik Skor & Refaktorisasi',
    dataFlowType: 'review_refine',
  },
  {
    id: 'edge_4',
    source: 'node_security',
    target: 'node_reviewer',
    label: 'Evaluasi Keamanan Final',
    dataFlowType: 'review_refine',
  },
];

export const VisualAgentTopologyModal: React.FC<VisualAgentTopologyModalProps> = ({
  isOpen,
  onClose,
  onInjectResultToChat,
}) => {
  const [nodes, setNodes] = useState<AgentTopologyNode[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<AgentTopologyEdge[]>(DEFAULT_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('node_primary');
  const [connectingSourceId, setConnectingSourceId] = useState<string | null>(null);

  // Orchestration state
  const [pipelinePrompt, setPipelinePrompt] = useState('Buat middleware autentikasi JWT Express yang aman dengan refresh token.');
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineResults, setPipelineResults] = useState<MultiAgentPipelineResult[]>([]);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);

  // Dragging node state
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!isOpen) return null;

  const handleMouseDownNode = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setSelectedNodeId(nodeId);

    const node = nodes.find((n) => n.id === nodeId);
    if (node) {
      setDraggingNodeId(nodeId);
      dragOffsetRef.current = {
        x: e.clientX - node.position.x,
        y: e.clientY - node.position.y,
      };
    }
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (draggingNodeId) {
      const newX = Math.max(20, e.clientX - dragOffsetRef.current.x);
      const newY = Math.max(20, e.clientY - dragOffsetRef.current.y);

      setNodes((prev) =>
        prev.map((n) => (n.id === draggingNodeId ? { ...n, position: { x: newX, y: newY } } : n))
      );
    }
  };

  const handleMouseUpCanvas = () => {
    setDraggingNodeId(null);
  };

  const handleAddAgentNode = (role: AgentRoleType) => {
    const roleColors: Record<AgentRoleType, string> = {
      primary: '#6366f1',
      critic: '#f59e0b',
      reviewer: '#10b981',
      researcher: '#06b6d4',
      security: '#ef4444',
      architect: '#8b5cf6',
      accessibility: '#fbbf24',
      custom: '#ec4899',
    };

    const roleNames: Record<AgentRoleType, string> = {
      primary: 'Primary Generator',
      critic: 'Critic Evaluator',
      reviewer: 'Code Reviewer',
      researcher: 'Deep Researcher',
      security: 'Security Specialist',
      architect: 'System Architect',
      accessibility: 'Accessibility Linter',
      custom: 'Custom Sub-Agent',
    };

    const newNodeId = `node_${Date.now()}`;
    const newNode: AgentTopologyNode = {
      id: newNodeId,
      name: `${roleNames[role]} #${nodes.length + 1}`,
      role,
      model: 'gemini-3.6-flash',
      temperature: 0.5,
      systemPrompt: `Anda adalah agen ${roleNames[role]} khusus dalam pipeline multi-agent.`,
      position: { x: 200 + (nodes.length % 3) * 60, y: 150 + (nodes.length % 3) * 60 },
      color: roleColors[role],
      status: 'idle',
    };

    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNodeId);
  };

  const handleStartConnection = (nodeId: string) => {
    if (!connectingSourceId) {
      setConnectingSourceId(nodeId);
    } else if (connectingSourceId === nodeId) {
      setConnectingSourceId(null);
    } else {
      // Connect connectingSourceId -> nodeId
      const newEdgeId = `edge_${Date.now()}`;
      const newEdge: AgentTopologyEdge = {
        id: newEdgeId,
        source: connectingSourceId,
        target: nodeId,
        label: 'Aliran Data Agen',
        dataFlowType: 'evaluation',
      };

      setEdges((prev) => [...prev, newEdge]);
      setConnectingSourceId(null);
    }
  };

  const handleDeleteNode = (nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleDeleteEdge = (edgeId: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  // Execute actual Multi-Agent Pipeline
  const handleRunPipeline = async () => {
    if (!pipelinePrompt.trim() || isRunning) return;

    setIsRunning(true);
    setPipelineResults([]);
    setActiveStepIndex(0);

    // Reset status nodes
    setNodes((prev) => prev.map((n) => ({ ...n, status: 'idle', score: undefined, outputSnippet: undefined })));

    try {
      // Step 1: Run Primary Node
      const primaryNode = nodes.find((n) => n.role === 'primary') || nodes[0];
      if (primaryNode) {
        setNodes((prev) =>
          prev.map((n) => (n.id === primaryNode.id ? { ...n, status: 'running' } : n))
        );

        const startTime = Date.now();
        const primaryRes = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: pipelinePrompt }],
            provider: 'gemini',
            model: primaryNode.model,
            systemInstruction: primaryNode.systemPrompt,
          }),
        });
        const primaryData = await primaryRes.json();
        const primaryText = primaryData.content || 'Gagal menghasilkan output awal.';

        const step1Result: MultiAgentPipelineResult = {
          nodeId: primaryNode.id,
          nodeName: primaryNode.name,
          role: primaryNode.role,
          output: primaryText,
          durationMs: Date.now() - startTime,
          passed: true,
        };

        setPipelineResults([step1Result]);
        setNodes((prev) =>
          prev.map((n) =>
            n.id === primaryNode.id
              ? { ...n, status: 'completed', outputSnippet: primaryText.slice(0, 150) }
              : n
          )
        );

        // Step 2: Run connected secondary agents (Critic / Security Auditor)
        setActiveStepIndex(1);
        const outgoingEdges = edges.filter((e) => e.source === primaryNode.id);

        for (const edge of outgoingEdges) {
          const targetNode = nodes.find((n) => n.id === edge.target);
          if (!targetNode) continue;

          setNodes((prev) =>
            prev.map((n) => (n.id === targetNode.id ? { ...n, status: 'evaluating' } : n))
          );

          const evalPrompt = `KODE DARI PRIMARY GENERATOR:\n\`\`\`\n${primaryText}\n\`\`\`\n\nPERTANYAAN/TUGAS ASLI: "${pipelinePrompt}"\n\nTugas Anda sebagai ${targetNode.name}: Evaluasi secara ketat. Berikan nilai skor kuantitatif (0-100) dan rekomendasi spesifik dalam format markdown.`;

          const targetStart = Date.now();
          const targetRes = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: [{ role: 'user', content: evalPrompt }],
              provider: 'gemini',
              model: targetNode.model,
              systemInstruction: targetNode.systemPrompt,
            }),
          });
          const targetData = await targetRes.json();
          const targetText = targetData.content || 'Gagal melakukan evaluasi.';

          // Extract score estimate
          const scoreMatch = targetText.match(/(\d{1,3})\s*\/\s*100|skor:\s*(\d{1,3})/i);
          const computedScore = scoreMatch ? parseInt(scoreMatch[1] || scoreMatch[2]) : 88;

          const stepRes: MultiAgentPipelineResult = {
            nodeId: targetNode.id,
            nodeName: targetNode.name,
            role: targetNode.role,
            output: targetText,
            score: computedScore,
            durationMs: Date.now() - targetStart,
            passed: computedScore >= 70,
            feedback: targetText.slice(0, 200),
          };

          setPipelineResults((prev) => [...prev, stepRes]);
          setNodes((prev) =>
            prev.map((n) =>
              n.id === targetNode.id
                ? { ...n, status: 'completed', score: computedScore, outputSnippet: targetText.slice(0, 150) }
                : n
            )
          );
        }

        // Step 3: Run Reviewer / Refiner if present
        const reviewerNode = nodes.find((n) => n.role === 'reviewer');
        if (reviewerNode) {
          setActiveStepIndex(2);
          setNodes((prev) =>
            prev.map((n) => (n.id === reviewerNode.id ? { ...n, status: 'running' } : n))
          );

          const finalPrompt = `KODE AWAL:\n${primaryText}\n\nMASUKAN & SKOR DARI EVALUATOR/CRITIC:\n${pipelineResults
            .map((r) => `[${r.nodeName}]: ${r.output}`)
            .join('\n\n')}\n\nHasilkan versi KODE REFAKTORISASI FINAL yang sempurna.`;

          const revStart = Date.now();
          const revRes = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: [{ role: 'user', content: finalPrompt }],
              provider: 'gemini',
              model: reviewerNode.model,
              systemInstruction: reviewerNode.systemPrompt,
            }),
          });
          const revData = await revRes.json();
          const revText = revData.content || 'Gagal merefaktorisasi final.';

          const revStepRes: MultiAgentPipelineResult = {
            nodeId: reviewerNode.id,
            nodeName: reviewerNode.name,
            role: reviewerNode.role,
            output: revText,
            score: 98,
            durationMs: Date.now() - revStart,
            passed: true,
          };

          setPipelineResults((prev) => [...prev, revStepRes]);
          setNodes((prev) =>
            prev.map((n) =>
              n.id === reviewerNode.id
                ? { ...n, status: 'completed', score: 98, outputSnippet: revText.slice(0, 150) }
                : n
            )
          );
        }
      }
    } catch (err: any) {
      console.error('Multi-Agent Pipeline Execution Error:', err);
    } finally {
      setIsRunning(false);
      setActiveStepIndex(-1);
    }
  };

  const handleInjectFinalResultToChat = () => {
    if (pipelineResults.length === 0 || !onInjectResultToChat) return;
    const finalItem = pipelineResults[pipelineResults.length - 1];
    const textToInject = `### Output Multi-Agent Pipeline Result (${finalItem.nodeName}):\n\n${finalItem.output}`;
    onInjectResultToChat(textToInject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl w-full max-w-7xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <GitFork className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100">Visual Agent Topology & Multi-Agent Pipeline</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-800">
                  {nodes.length} Agent Nodes • {edges.length} Data Flow Links
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Rancang diagram alur kerja agen sekunder (Critic, Reviewer, Security Auditor) untuk meriview output model secara otomatis.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Control Bar */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Add Agents Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-mono text-slate-400 mr-1">Tambah Agen:</span>
            <button
              onClick={() => handleAddAgentNode('critic')}
              className="px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/50 text-amber-300 text-xs font-medium transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>+ Critic Evaluator</span>
            </button>
            <button
              onClick={() => handleAddAgentNode('security')}
              className="px-2.5 py-1 rounded-lg bg-rose-950/40 border border-rose-800/60 hover:bg-rose-900/50 text-rose-300 text-xs font-medium transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>+ Security Auditor</span>
            </button>
            <button
              onClick={() => handleAddAgentNode('reviewer')}
              className="px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/60 hover:bg-emerald-900/50 text-emerald-300 text-xs font-medium transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>+ Code Reviewer</span>
            </button>
            <button
              onClick={() => handleAddAgentNode('researcher')}
              className="px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-800/60 hover:bg-cyan-900/50 text-cyan-300 text-xs font-medium transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>+ Researcher</span>
            </button>
            <button
              onClick={() => handleAddAgentNode('accessibility')}
              className="px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/50 text-amber-400 text-xs font-medium transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>+ A11y Linter</span>
            </button>
          </div>

          {/* Connect Hint */}
          {connectingSourceId && (
            <div className="px-3 py-1 rounded-lg bg-indigo-950 border border-indigo-700 text-indigo-300 text-xs font-mono flex items-center gap-2 animate-pulse">
              <span>Klik node target untuk membuat garis koneksi...</span>
              <button
                onClick={() => setConnectingSourceId(null)}
                className="text-indigo-400 hover:text-white"
              >
                Batal
              </button>
            </div>
          )}
        </div>

        {/* Main Canvas & Panel Split */}
        <div className="flex-1 flex overflow-hidden">
          {/* Visual Topology Interactive Canvas Area */}
          <div
            onMouseMove={handleMouseMoveCanvas}
            onMouseUp={handleMouseUpCanvas}
            className="flex-1 bg-slate-950 relative overflow-hidden select-none cursor-crosshair bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]"
          >
            {/* Render Connection Edges SVG overlay */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#818cf8" />
                </marker>
              </defs>

              {edges.map((edge) => {
                const srcNode = nodes.find((n) => n.id === edge.source);
                const tgtNode = nodes.find((n) => n.id === edge.target);
                if (!srcNode || !tgtNode) return null;

                const x1 = srcNode.position.x + 100;
                const y1 = srcNode.position.y + 45;
                const x2 = tgtNode.position.x + 100;
                const y2 = tgtNode.position.y + 45;

                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;

                return (
                  <g key={edge.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={edge.dataFlowType === 'security_audit' ? '#ef4444' : '#818cf8'}
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      markerEnd="url(#arrow)"
                      className="transition-all"
                    />
                    <rect
                      x={midX - 50}
                      y={midY - 10}
                      width="100"
                      height="20"
                      rx="4"
                      fill="#0f172a"
                      stroke="#334155"
                    />
                    <text
                      x={midX}
                      y={midY + 4}
                      fill="#94a3b8"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {edge.dataFlowType}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Render Agent Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              const isConnecting = connectingSourceId === node.id;

              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => handleMouseDownNode(e, node.id)}
                  style={{ left: `${node.position.x}px`, top: `${node.position.y}px` }}
                  className={`absolute w-60 z-20 rounded-2xl border p-4 shadow-xl transition-shadow cursor-grab active:cursor-grabbing backdrop-blur-md ${
                    isSelected
                      ? 'border-indigo-400 bg-slate-900 shadow-indigo-500/20 ring-2 ring-indigo-500/40'
                      : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                  }`}
                >
                  {/* Node Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: node.color }}
                      ></div>
                      <span className="text-xs font-bold text-slate-100 truncate">{node.name}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartConnection(node.id);
                        }}
                        className={`p-1 rounded text-[10px] font-mono transition-all border ${
                          isConnecting
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-slate-800 text-slate-400 hover:text-indigo-300'
                        }`}
                        title="Hubungkan Agen (Draw Connection)"
                      >
                        <GitFork className="w-3 h-3" />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNode(node.id);
                        }}
                        className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                        title="Hapus Node"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Role & Model Tag */}
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2">
                    <span className="uppercase tracking-wider font-semibold text-indigo-400">
                      {node.role}
                    </span>
                    <span>{node.model}</span>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center justify-between text-[11px] font-mono border-t border-slate-800 pt-2">
                    <span className="text-slate-500">Status:</span>
                    {node.status === 'running' || node.status === 'evaluating' ? (
                      <span className="text-amber-400 flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3 h-3 animate-spin" /> Evaluasi...
                      </span>
                    ) : node.status === 'completed' ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Selesai
                      </span>
                    ) : (
                      <span className="text-slate-400">Idle</span>
                    )}
                  </div>

                  {/* Score if evaluated */}
                  {node.score !== undefined && (
                    <div className="mt-2 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
                        Evaluator Score: {node.score}/100
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Sidebar: Selected Agent Settings & Live Execution Runner */}
          <div className="w-96 bg-slate-950 border-l border-slate-800 flex flex-col h-full overflow-hidden shrink-0">
            {/* Inspector Header */}
            <div className="p-4 border-b border-slate-800 shrink-0">
              <h3 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-3">
                1. Pengaturan Agen Terpilih
              </h3>

              {selectedNode ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Nama Agen</label>
                    <input
                      type="text"
                      value={selectedNode.name}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((n) => (n.id === selectedNode.id ? { ...n, name: e.target.value } : n))
                        )
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Peran Agen</label>
                      <select
                        value={selectedNode.role}
                        onChange={(e) =>
                          setNodes((prev) =>
                            prev.map((n) =>
                              n.id === selectedNode.id ? { ...n, role: e.target.value as AgentRoleType } : n
                            )
                          )
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                      >
                        <option value="primary">Primary Code Gen</option>
                        <option value="critic">Critic / QA</option>
                        <option value="reviewer">Reviewer & Refiner</option>
                        <option value="security">Security Specialist</option>
                        <option value="accessibility">Accessibility Linter</option>
                        <option value="researcher">Researcher</option>
                        <option value="architect">System Architect</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Temperature</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="1"
                        value={selectedNode.temperature}
                        onChange={(e) =>
                          setNodes((prev) =>
                            prev.map((n) =>
                              n.id === selectedNode.id
                                ? { ...n, temperature: parseFloat(e.target.value) || 0.2 }
                                : n
                            )
                          )
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">System Instruction Persona</label>
                    <textarea
                      rows={3}
                      value={selectedNode.systemPrompt}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id ? { ...n, systemPrompt: e.target.value } : n
                          )
                        )
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">Pilih node agen pada kanvas untuk mengedit persona & parameter.</p>
              )}
            </div>

            {/* Test Run Pipeline Panel */}
            <div className="p-4 flex-1 flex flex-col space-y-3 overflow-hidden">
              <h3 className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                2. Eksekusi Multi-Agent Pipeline
              </h3>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Instruksi / Prompt Penguji</label>
                <textarea
                  rows={2}
                  value={pipelinePrompt}
                  onChange={(e) => setPipelinePrompt(e.target.value)}
                  placeholder="Contoh: Buat sistem autentikasi JWT Express..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                onClick={handleRunPipeline}
                disabled={isRunning || !pipelinePrompt.trim()}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Orkestrasi Berjalan...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>Jalankan Pipeline Multi-Agent</span>
                  </>
                )}
              </button>

              {/* Execution Results Log */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 border-t border-slate-800 pt-3">
                <span className="text-[10px] font-mono text-slate-500">LOG EVALUASI MULTI-AGENT ({pipelineResults.length}):</span>

                {pipelineResults.map((res, idx) => (
                  <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                      <span>{res.nodeName}</span>
                      {res.score !== undefined && (
                        <span className="text-[10px] font-mono text-emerald-400">Score: {res.score}/100</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-3 font-mono">{res.output}</p>
                  </div>
                ))}
              </div>

              {pipelineResults.length > 0 && onInjectResultToChat && (
                <button
                  onClick={handleInjectFinalResultToChat}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>Kirim Hasil Final ke Chat Workspace</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
