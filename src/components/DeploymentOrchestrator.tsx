import React, { useState, useEffect, useRef } from 'react';
import { 
  Rocket, 
  Terminal, 
  ShieldCheck, 
  Globe, 
  Settings, 
  Zap, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ChevronRight,
  GitBranch,
  Cloud,
  ArrowUpRight,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DeploymentSession, DeploymentLog } from '../types';

interface DeploymentOrchestratorProps {
  project: string;
}

export const DeploymentOrchestrator: React.FC<DeploymentOrchestratorProps> = ({ project }) => {
  const [session, setSession] = useState<DeploymentSession>({
    id: '',
    environment: 'staging',
    status: 'idle',
    logs: []
  });
  const [isDeploying, setIsDeploying] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.logs]);

  const handleDeploy = async () => {
    if (!project) return;
    
    setIsDeploying(true);
    setSession(prev => ({
      ...prev,
      id: Math.random().toString(36).substring(7),
      status: 'building',
      logs: [],
      startTime: Date.now()
    }));

    try {
      const response = await fetch('/api/project/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project, environment: session.environment })
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('Failed to start deployment stream');

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const log: DeploymentLog = JSON.parse(line.replace('data: ', ''));
            setSession(prev => ({
              ...prev,
              logs: [...prev.logs, log],
              status: log.status === 'success' ? 'completed' : log.status === 'error' ? 'failed' : 'deploying'
            }));
          }
        }
      }
    } catch (err) {
      console.error('Deployment failed:', err);
      setSession(prev => ({
        ...prev,
        status: 'failed',
        logs: [...prev.logs, { message: 'Network or server error during deployment.', status: 'error', timestamp: Date.now() }]
      }));
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950/50 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800 bg-zinc-900/20">
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <Rocket className="w-3 h-3" />
                <span>Deployment Pipeline v1.0</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-600">target: {project}</span>
            </div>
            <h3 className="text-xl font-bold text-zinc-100 tracking-tight leading-none mb-2">Environment Orchestrator</h3>
            <p className="text-xs text-zinc-500 max-w-md">
              Automated delivery to local Stdio clusters and GitHub-linked production environments.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select 
              value={session.environment}
              onChange={(e) => setSession(prev => ({ ...prev, environment: e.target.value as any }))}
              disabled={isDeploying}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] font-bold uppercase py-2 px-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
            >
              <option value="staging">Staging Env</option>
              <option value="production">Production Cluster</option>
            </select>
            <button
              onClick={handleDeploy}
              disabled={isDeploying || !project}
              className={`flex items-center gap-2 px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                isDeploying 
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              }`}
            >
              {isDeploying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
              Push to Cloud
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* Left: Pipeline Status */}
        <div className="p-6 border-r border-zinc-800/50 flex flex-col space-y-6">
          <div>
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-4">Pipeline Status</h4>
            <div className="space-y-4">
              {[
                { label: 'Source Verification', status: session.status !== 'idle' ? 'success' : 'pending' },
                { label: 'Production Build', status: session.status === 'deploying' || session.status === 'completed' ? 'success' : session.status === 'building' ? 'loading' : 'pending' },
                { label: 'Asset Bundling', status: session.status === 'completed' ? 'success' : session.status === 'deploying' ? 'loading' : 'pending' },
                { label: 'Global Edge Sync', status: session.status === 'completed' ? 'success' : 'pending' }
              ].map((step, idx) => (
                <div key={idx} className="flex items-center gap-4 group">
                  <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                    step.status === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                    step.status === 'loading' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' :
                    'bg-zinc-900 border-zinc-800 text-zinc-700'
                  }`}>
                    {step.status === 'success' ? <CheckCircle2 className="w-3.5 h-3.5" /> :
                     step.status === 'loading' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                     <span className="text-[10px] font-bold font-mono">{idx + 1}</span>}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold ${step.status === 'pending' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                        {step.label}
                      </span>
                      {step.status === 'success' && <span className="text-[8px] font-mono text-emerald-500/50">1.2s</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto p-4 bg-zinc-900/50 border border-zinc-800/50 rounded-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
                <Cloud className="w-5 h-5 text-zinc-500" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-tighter">Infrastructure Host</div>
                <div className="text-[11px] font-mono text-zinc-500">Google Cloud Run v2</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              <span>Traffic Weight</span>
              <span className="text-zinc-300">100% Canary</span>
            </div>
            <div className="h-1 bg-zinc-800 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-indigo-500 w-[15%]"></div>
            </div>
          </div>
        </div>

        {/* Right: Terminal Logs */}
        <div className="flex flex-col bg-zinc-950">
          <div className="px-4 py-3 border-b border-zinc-900 flex items-center justify-between bg-zinc-900/30">
            <div className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Orchestrator Logs</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[9px] font-mono text-emerald-500/70 uppercase">Ready</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 font-mono text-[10px] space-y-1.5 scrollbar-thin">
            {session.logs.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full opacity-20 text-center space-y-3">
                <Terminal className="w-12 h-12" />
                <p className="uppercase tracking-[0.3em]">Waiting for initiation...</p>
              </div>
            )}
            {session.logs.map((log, idx) => (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                key={idx} 
                className="flex items-start gap-3"
              >
                <span className="text-zinc-700 shrink-0">[{new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}]</span>
                <span className={
                  log.status === 'success' ? 'text-emerald-400' :
                  log.status === 'error' ? 'text-red-400' :
                  'text-zinc-400'
                }>
                  {log.message}
                </span>
              </motion.div>
            ))}
            <div ref={logEndRef} />
          </div>

          {session.status === 'completed' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-emerald-500/10 border-t border-emerald-500/20 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Live at: staging.antigravity.io</span>
              </div>
              <button className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-colors">
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </div>
      </div>

      {/* Footer Stats */}
      <div className="px-6 py-3 bg-zinc-900/30 border-t border-zinc-800 flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-zinc-600">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5" />
            <span>Main Branch</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Auth: Stdio-Bridge Secured</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Settings className="w-3.5 h-3.5" />
          <span>Config: Production.yaml</span>
        </div>
      </div>
    </div>
  );
};
