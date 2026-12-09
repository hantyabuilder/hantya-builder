import React, { useState, useRef } from 'react';
import { X, Cpu, Code, Shield, TestTube, Database, Server, Play, Plus, Move, GitBranch } from 'lucide-react';

interface AgentNode {
  id: string;
  type: string;
  x: number;
  y: number;
  name: string;
}

interface Connection {
  id: string;
  from: string;
  to: string;
}

export const AgenticPlaygroundModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const [nodes, setNodes] = useState<AgentNode[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const agentTypes = [
    { type: 'ui', name: 'UI Agent', icon: Code, color: 'text-purple-400', bg: 'bg-purple-900/30', border: 'border-purple-900/50' },
    { type: 'backend', name: 'Backend Agent', icon: Server, color: 'text-emerald-400', bg: 'bg-emerald-900/30', border: 'border-emerald-900/50' },
    { type: 'database', name: 'Database Agent', icon: Database, color: 'text-blue-400', bg: 'bg-blue-900/30', border: 'border-blue-900/50' },
    { type: 'qa', name: 'QA Agent', icon: TestTube, color: 'text-amber-400', bg: 'bg-amber-900/30', border: 'border-amber-900/50' },
    { type: 'security', name: 'Security Agent', icon: Shield, color: 'text-rose-400', bg: 'bg-rose-900/30', border: 'border-rose-900/50' },
    { type: 'orchestrator', name: 'Orchestrator', icon: Cpu, color: 'text-indigo-400', bg: 'bg-indigo-900/30', border: 'border-indigo-900/50' }
  ];

  const handleDragStart = (e: React.DragEvent, type: string, name: string) => {
    e.dataTransfer.setData('agentType', type);
    e.dataTransfer.setData('agentName', name);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('agentType');
    const name = e.dataTransfer.getData('agentName');
    
    if (type && name && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      setNodes([...nodes, {
        id: `node_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        type,
        name,
        x: x - 60, // approximate half width
        y: y - 30  // approximate half height
      }]);
    }
  };

  const handleNodeClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (connectingFrom === null) {
      setConnectingFrom(id);
    } else {
      if (connectingFrom !== id) {
        // Prevent duplicate connections
        const exists = connections.some(c => 
          (c.from === connectingFrom && c.to === id) || 
          (c.from === id && c.to === connectingFrom)
        );
        if (!exists) {
          setConnections([...connections, {
            id: `conn_${Date.now()}`,
            from: connectingFrom,
            to: id
          }]);
        }
      }
      setConnectingFrom(null);
    }
  };

  const handleCanvasClick = () => {
    setConnectingFrom(null);
  };

  const removeNode = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setNodes(nodes.filter(n => n.id !== id));
    setConnections(connections.filter(c => c.from !== id && c.to !== id));
    if (connectingFrom === id) setConnectingFrom(null);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-[#0a0a0c] border border-zinc-800 rounded-2xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800/80 bg-zinc-900/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-lg border border-indigo-500/30">
              <Cpu className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                Agentic Playground
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">Experimental</span>
              </h2>
              <p className="text-[11px] text-zinc-400">Drag & drop specialized sub-agents to construct parallel workflow architectures.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => { setNodes([]); setConnections([]); }}
              className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors uppercase font-mono tracking-wider"
            >
              Clear Canvas
            </button>
            <button
              onClick={() => {
                const snapshot = { nodes, connections };
                const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `agent-architecture-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors uppercase font-mono tracking-wider flex items-center gap-1.5"
            >
              <GitBranch className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              onClick={() => {}}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-2 text-xs font-bold transition-colors shadow-lg shadow-emerald-900/20"
            >
              <Play className="w-4 h-4 fill-current" />
              Deploy Architecture
            </button>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar Tools */}
          <div className="w-64 border-r border-zinc-800/80 bg-[#050508] p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest mb-2">Available Sub-Agents</div>
            
            <div className="space-y-3">
              {agentTypes.map((agent) => {
                const Icon = agent.icon;
                return (
                  <div
                    key={agent.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, agent.type, agent.name)}
                    className={`p-3 rounded-xl border ${agent.border} ${agent.bg} cursor-grab active:cursor-grabbing hover:brightness-110 transition-all flex items-center gap-3`}
                  >
                    <Icon className={`w-5 h-5 ${agent.color}`} />
                    <div className="flex flex-col">
                      <span className={`text-xs font-bold ${agent.color}`}>{agent.name}</span>
                      <span className="text-[9px] text-zinc-400">Drag to instantiate</span>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-auto pt-4 border-t border-zinc-800/80">
              <div className="text-[10px] text-zinc-500 space-y-2 leading-relaxed">
                <p><strong>Tips:</strong></p>
                <p>• Drag agents to the canvas.</p>
                <p>• Click an agent, then click another to create a dependency link.</p>
                <p>• Orchestrator nodes can run attached agents in parallel.</p>
              </div>
            </div>
          </div>

          {/* Canvas */}
          <div 
            ref={canvasRef}
            className="flex-1 bg-[#0a0a0c] relative overflow-hidden"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleCanvasClick}
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)',
              backgroundSize: '24px 24px'
            }}
          >
            {/* Draw Connections */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {connections.map(conn => {
                const fromNode = nodes.find(n => n.id === conn.from);
                const toNode = nodes.find(n => n.id === conn.to);
                if (!fromNode || !toNode) return null;
                
                return (
                  <g key={conn.id}>
                    <line
                      x1={fromNode.x + 60}
                      y1={fromNode.y + 30}
                      x2={toNode.x + 60}
                      y2={toNode.y + 30}
                      stroke="rgba(99, 102, 241, 0.4)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      className="animate-[dash_1s_linear_infinite]"
                    />
                    <circle cx={toNode.x + 60} cy={toNode.y + 30} r="4" fill="rgba(99, 102, 241, 0.8)" />
                  </g>
                );
              })}
              {/* Draw active connection line */}
              {connectingFrom && (
                <line
                  x1={nodes.find(n => n.id === connectingFrom)?.x! + 60}
                  y1={nodes.find(n => n.id === connectingFrom)?.y! + 30}
                  // We'd need mouse tracking for a dynamic line, simplified for now
                  x2={nodes.find(n => n.id === connectingFrom)?.x! + 60 + 50}
                  y2={nodes.find(n => n.id === connectingFrom)?.y! + 30 + 50}
                  stroke="rgba(255, 255, 255, 0.2)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              )}
              <style>{`
                @keyframes dash {
                  to { stroke-dashoffset: -8; }
                }
              `}</style>
            </svg>

            {/* Nodes */}
            {nodes.map(node => {
              const agentDef = agentTypes.find(a => a.type === node.type);
              const Icon = agentDef?.icon || Cpu;
              const isConnecting = connectingFrom === node.id;
              
              return (
                <div
                  key={node.id}
                  onClick={(e) => handleNodeClick(e, node.id)}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute w-[120px] h-[60px] ${agentDef?.bg} border ${isConnecting ? 'border-white shadow-[0_0_15px_rgba(255,255,255,0.2)]' : agentDef?.border} rounded-xl p-2 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all hover:scale-105 group`}
                >
                  <Icon className={`w-5 h-5 ${agentDef?.color}`} />
                  <span className={`text-[10px] font-bold ${agentDef?.color}`}>{node.name}</span>
                  
                  <button
                    onClick={(e) => removeNode(e, node.id)}
                    className="absolute -top-2 -right-2 bg-red-500/20 hover:bg-red-500/40 border border-red-500/50 text-red-300 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            {nodes.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500 pointer-events-none">
                <Move className="w-12 h-12 mb-4 opacity-20" />
                <p className="text-sm font-mono">DRAG AGENTS HERE</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
