import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Server,
  Code,
  Shield,
  TestTube,
  Eye
} from 'lucide-react';
import { PerformanceHeatmap } from './PerformanceHeatmap';
import { ApprovalGate } from './ApprovalGate';
import { SelfHealingMonitor } from './SelfHealingMonitor';
import { SessionMergerModal } from './SessionMergerModal';
import { LifecycleHookMonitor } from './LifecycleHookMonitor';
import { ChatSession } from '../types';
import { ContextPruner } from './ContextPruner';

export const AgenticOrchestrationSidebar: React.FC<{ 
  onOpenPlayground?: () => void;
  activeSession?: ChatSession;
  onUpdateSession?: (session: ChatSession) => void;
}> = ({ onOpenPlayground, activeSession, onUpdateSession }) => {
  const [telemetry, setTelemetry] = useState({
    ui: { status: 'active', cpu: 12, memory: 140, task: 'Rendering Chat UI' },
    backend: { status: 'active', cpu: 24, memory: 256, task: 'Compiling API routes' },
    qa: { status: 'waiting', cpu: 2, memory: 64, task: 'Awaiting build...' },
    security: { status: 'blocked', cpu: 1, memory: 32, task: 'Blocked by QA' },
    a11y: { status: 'waiting', cpu: 0, memory: 0, task: 'Pending structure audit' }
  });

  const [approvals, setApprovals] = useState([
    { id: '1', agent: 'Security Agent', suggestion: 'Upgrade dependency: lodash to 4.17.21', code: '...' }
  ]);
  const [isMergerModalOpen, setIsMergerModalOpen] = useState(false);

  const handleApprove = (id: string) => {
    setApprovals(approvals.filter(a => a.id !== id));
  };
  const handleReject = (id: string) => {
    setApprovals(approvals.filter(a => a.id !== id));
  };

  // Mock real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry(prev => ({
        ...prev,
        ui: { ...prev.ui, cpu: Math.max(5, Math.min(40, prev.ui.cpu + (Math.random() * 10 - 5))) },
        backend: { ...prev.backend, cpu: Math.max(10, Math.min(80, prev.backend.cpu + (Math.random() * 15 - 7))) }
      }));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-4 font-sans text-xs pb-4">
      {/* Header */}
      <div className="space-y-1">
        <h3 className="text-zinc-200 font-bold flex items-center gap-2 text-sm">
          <Server className="w-4 h-4 text-indigo-400" />
          Agent Orchestrator
        </h3>
        <p className="text-zinc-500 text-[10px] leading-relaxed">
          Central hub for parallel sub-agents.
        </p>
        
        {onOpenPlayground && (
          <button
            onClick={onOpenPlayground}
            className="w-full mt-2 flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold uppercase tracking-wider rounded-lg transition-colors shadow-lg shadow-indigo-900/20"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            Agentic Playground
          </button>
        )}
      </div>

      {/* Dependency Chain */}
      <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3 space-y-3">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide">
          <GitBranch className="w-3.5 h-3.5 text-zinc-500" />
          Dependency Chain
        </div>
        
        <div className="relative pl-3 space-y-4 before:absolute before:inset-y-2 before:left-1.5 before:w-px before:bg-zinc-800">
          
          <div className="relative">
            <div className="absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-zinc-900 z-10 animate-pulse" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-zinc-200 font-bold">Frontend & Backend</span>
              <span className="text-[9px] text-emerald-400">Running in parallel</span>
            </div>
          </div>
          
          <div className="relative">
            <div className="absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-zinc-900 z-10" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-zinc-400 font-bold">QA Validation</span>
              <span className="text-[9px] text-amber-500/80">Awaiting build</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full bg-zinc-700 border-2 border-zinc-900 z-10" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-zinc-500 font-bold">Security Scan</span>
              <span className="text-[9px] text-zinc-600">Blocked by QA</span>
            </div>
          </div>

        </div>
      </div>

      <PerformanceHeatmap data={[
        { name: 'UI', value: telemetry.ui.cpu },
        { name: 'Backend', value: telemetry.backend.cpu },
        { name: 'QA', value: telemetry.qa.cpu },
        { name: 'Security', value: telemetry.security.cpu }
      ]} />
      
      <ApprovalGate 
        approvals={approvals}
        onApprove={handleApprove}
        onReject={handleReject}
      />
      
      <SelfHealingMonitor />
      
      <LifecycleHookMonitor agents={[
        { id: 'ui', name: 'UI Agent', status: telemetry.ui.status === 'active' ? 'working' : 'initialized' },
        { id: 'backend', name: 'Backend Agent', status: telemetry.backend.status === 'active' ? 'working' : 'initialized' },
        { id: 'qa', name: 'QA Agent', status: telemetry.qa.status === 'waiting' ? 'awaiting' : 'initialized' },
        { id: 'security', name: 'Security Agent', status: telemetry.security.status === 'blocked' ? 'awaiting' : 'initialized' },
        { id: 'a11y', name: 'Accessibility Agent', status: 'awaiting' }
      ]} />
      
      {activeSession && onUpdateSession && (
        <ContextPruner session={activeSession} onUpdate={onUpdateSession} />
      )}

      <button
        onClick={() => setIsMergerModalOpen(true)}
        className="w-full text-[10px] font-mono text-zinc-500 hover:text-indigo-400 border border-zinc-800 rounded-lg p-2 text-center"
      >
        Open Session Merger
      </button>
      <SessionMergerModal isOpen={isMergerModalOpen} onClose={() => setIsMergerModalOpen(false)} onMerged={() => window.location.reload()} />

      {/* Agents Health & Tasks */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wide pl-1">
          <Activity className="w-3.5 h-3.5 text-zinc-500" />
          Active Agents
        </div>
        
        <div className="grid gap-2">
          {/* UI Agent */}
          <div className="bg-[#0a0a0c] border border-purple-900/30 rounded-lg p-2.5 flex flex-col gap-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5 text-purple-400" />
                <span className="font-mono text-[10px] font-bold text-purple-300">UI Agent</span>
              </div>
              <Activity className="w-3 h-3 text-purple-400 animate-pulse" />
            </div>
            
            <div className="flex flex-col gap-1 text-[9px] font-mono">
              <span className="text-zinc-400">Task: <span className="text-zinc-200">{telemetry.ui.task}</span></span>
              <div className="flex items-center gap-3 text-zinc-500">
                <span className="flex items-center gap-1"><Cpu className="w-2.5 h-2.5" /> {telemetry.ui.cpu.toFixed(1)}%</span>
                <span>MEM: {telemetry.ui.memory}MB</span>
              </div>
            </div>
          </div>

          {/* Backend Agent */}
          <div className="bg-[#0a0a0c] border border-emerald-900/30 rounded-lg p-2.5 flex flex-col gap-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-mono text-[10px] font-bold text-emerald-300">Backend Agent</span>
              </div>
              <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
            </div>
            
            <div className="flex flex-col gap-1 text-[9px] font-mono">
              <span className="text-zinc-400">Task: <span className="text-zinc-200">{telemetry.backend.task}</span></span>
              <div className="flex items-center gap-3 text-zinc-500">
                <span className="flex items-center gap-1"><Cpu className="w-2.5 h-2.5" /> {telemetry.backend.cpu.toFixed(1)}%</span>
                <span>MEM: {telemetry.backend.memory}MB</span>
              </div>
            </div>
          </div>

          {/* QA Agent */}
          <div className="bg-[#0a0a0c] border border-amber-900/20 rounded-lg p-2.5 flex flex-col gap-2 opacity-80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TestTube className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-mono text-[10px] font-bold text-amber-300">QA Agent</span>
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500/50" />
            </div>
            
            <div className="flex flex-col gap-1 text-[9px] font-mono">
              <span className="text-zinc-400">Task: <span className="text-zinc-500 italic">{telemetry.qa.task}</span></span>
            </div>
          </div>

          {/* Security Agent */}
          <div className="bg-[#0a0a0c] border border-zinc-800/50 rounded-lg p-2.5 flex flex-col gap-2 opacity-60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-zinc-400" />
                <span className="font-mono text-[10px] font-bold text-zinc-400">Security Agent</span>
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
            </div>
            
            <div className="flex flex-col gap-1 text-[9px] font-mono">
              <span className="text-zinc-500">Task: <span className="text-zinc-600 italic">{telemetry.security.task}</span></span>
            </div>
          </div>

          {/* Accessibility Agent */}
          <div className="bg-[#0a0a0c] border border-amber-900/10 rounded-lg p-2.5 flex flex-col gap-2 opacity-50 group hover:opacity-100 transition-opacity">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-500/60" />
                <span className="font-mono text-[10px] font-bold text-amber-500/60">A11y Agent</span>
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-900/30" />
            </div>
            
            <div className="flex flex-col gap-1 text-[9px] font-mono">
              <span className="text-zinc-600">Task: <span className="text-zinc-700 italic">{telemetry.a11y.task}</span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
