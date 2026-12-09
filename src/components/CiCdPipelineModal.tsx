import React, { useState, useEffect } from 'react';
import {
  X,
  Workflow,
  Play,
  CheckCircle2,
  CircleDashed,
  Terminal,
  FileCode2,
  Github,
  Cloud,
  Loader2,
  Rocket,
  Check
} from 'lucide-react';

interface CiCdPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GITHUB_ACTIONS_YAML = `name: Production CI/CD Pipeline

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Use Node.js 18.x
      uses: actions/setup-node@v3
      with:
        node-version: 18.x
        cache: 'npm'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Run Linter
      run: npm run lint
      
    - name: Build Application
      run: npm run build
      
    - name: Run Tests
      run: npm test

  deploy:
    needs: build-and-test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
    - uses: actions/checkout@v3
    - name: Deploy to Cloud
      env:
        DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
      run: |
        echo "Simulating deployment..."
        npm run deploy
`;

type PipelineStage = {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  logs: string[];
};

const INITIAL_STAGES: PipelineStage[] = [
  { id: 'init', name: 'Initialize Job', status: 'pending', logs: [] },
  { id: 'install', name: 'Install Dependencies', status: 'pending', logs: [] },
  { id: 'build', name: 'Build Artifacts', status: 'pending', logs: [] },
  { id: 'test', name: 'Run Tests', status: 'pending', logs: [] },
  { id: 'deploy', name: 'Deploy to Production', status: 'pending', logs: [] },
];

export const CiCdPipelineModal: React.FC<CiCdPipelineModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'workflow' | 'pipeline'>('workflow');
  const [stages, setStages] = useState<PipelineStage[]>(INITIAL_STAGES);
  const [isRunning, setIsRunning] = useState(false);
  const [activeLogStageId, setActiveLogStageId] = useState<string>('init');

  useEffect(() => {
    if (!isOpen) {
      setStages(INITIAL_STAGES);
      setIsRunning(false);
      setActiveTab('workflow');
    }
  }, [isOpen]);

  const runSimulation = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveTab('pipeline');
    
    // Reset stages
    setStages(INITIAL_STAGES.map(s => ({ ...s, status: 'pending', logs: [] })));

    const simulatedLogs: Record<string, string[]> = {
      init: ['Operating System: Ubuntu 22.04', 'Runner Image: ubuntu-latest', 'Checking out repository... Done.'],
      install: ['npm ci', 'added 142 packages, and audited 143 packages in 2s', 'found 0 vulnerabilities'],
      build: ['vite build && esbuild server.ts', '✓ 3264 modules transformed.', '✓ built in 15.67s'],
      test: ['jest --passWithNoTests', 'Test Suites: 1 passed, 1 total', 'Tests: 3 passed, 3 total'],
      deploy: ['Authenticating with Cloud Provider...', 'Pushing container image...', 'Deployment successful! URL: https://production-env.app']
    };

    for (let i = 0; i < INITIAL_STAGES.length; i++) {
      const stageId = INITIAL_STAGES[i].id;
      setActiveLogStageId(stageId);
      
      setStages(prev => prev.map(s => s.id === stageId ? { ...s, status: 'running' } : s));
      
      // Simulate log streaming
      const logs = simulatedLogs[stageId];
      for (const log of logs) {
        await new Promise(r => setTimeout(r, 600)); // Delay between log lines
        setStages(prev => prev.map(s => s.id === stageId ? { ...s, logs: [...s.logs, log] } : s));
      }
      
      await new Promise(r => setTimeout(r, 400)); // Delay before finishing stage
      setStages(prev => prev.map(s => s.id === stageId ? { ...s, status: 'success' } : s));
    }
    
    setIsRunning(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-indigo-900/60 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-indigo-900/20">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-indigo-950/20 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-950/80 border border-indigo-800/60 text-indigo-400 shadow-inner">
              <Workflow className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Automated CI/CD Pipeline Agent
                <span className="px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-800/50 font-mono text-[10px] uppercase">
                  DevOps
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Generate GitHub Actions workflows and simulate deployment pipelines.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex px-4 pt-4 border-b border-zinc-800 bg-zinc-950/60 shrink-0 gap-2">
            <button
              onClick={() => setActiveTab('workflow')}
              className={`px-4 py-2 text-sm font-mono font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
                activeTab === 'workflow'
                  ? 'bg-zinc-900 text-indigo-400 border-t border-l border-r border-indigo-800/50'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50 border-t border-l border-r border-transparent'
              }`}
            >
              <FileCode2 className="w-4 h-4" />
              Workflow Config
            </button>
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`px-4 py-2 text-sm font-mono font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
                activeTab === 'pipeline'
                  ? 'bg-zinc-900 text-indigo-400 border-t border-l border-r border-indigo-800/50'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50 border-t border-l border-r border-transparent'
              }`}
            >
              <Rocket className="w-4 h-4" />
              Deployment Simulation
            </button>
          </div>

          <div className="flex-1 overflow-hidden bg-[#060609]">
            {activeTab === 'workflow' && (
              <div className="h-full flex flex-col">
                <div className="p-4 flex-1 overflow-y-auto">
                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-inner flex flex-col h-full">
                    <div className="px-4 py-2 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between shrink-0">
                      <span className="text-xs font-mono text-zinc-400 flex items-center gap-2">
                        <Github className="w-3.5 h-3.5" />
                        .github/workflows/main.yml
                      </span>
                      <button className="text-[10px] font-mono bg-indigo-950/50 text-indigo-400 border border-indigo-800/50 px-3 py-1 rounded hover:bg-indigo-900/60 transition-colors">
                        Apply to Workspace
                      </button>
                    </div>
                    <pre className="p-4 text-xs font-mono text-zinc-300 overflow-y-auto flex-1 leading-relaxed">
                      <code className="language-yaml">{GITHUB_ACTIONS_YAML}</code>
                    </pre>
                  </div>
                </div>
                <div className="p-4 border-t border-zinc-800 bg-zinc-950/40 shrink-0">
                  <button
                    onClick={runSimulation}
                    disabled={isRunning}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Trigger Pipeline Simulation</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'pipeline' && (
              <div className="flex h-full">
                {/* Pipeline Visualization Sidebar */}
                <div className="w-1/3 border-r border-zinc-800 bg-zinc-950/40 p-4 overflow-y-auto">
                  <div className="flex items-center justify-between mb-6 px-2">
                    <h3 className="text-xs font-bold text-zinc-400 font-mono uppercase tracking-wider">Pipeline Stages</h3>
                    {isRunning && <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />}
                  </div>
                  
                  <div className="space-y-1">
                    {stages.map((stage, index) => (
                      <div key={stage.id} className="relative">
                        {/* Connecting Line */}
                        {index < stages.length - 1 && (
                          <div className={`absolute left-[19px] top-8 bottom-[-8px] w-[2px] ${
                            stage.status === 'success' ? 'bg-indigo-500/50' : 'bg-zinc-800'
                          }`} />
                        )}
                        
                        <button
                          onClick={() => setActiveLogStageId(stage.id)}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all z-10 relative ${
                            activeLogStageId === stage.id
                              ? 'bg-indigo-950/30 border-indigo-800/50 shadow-sm'
                              : 'bg-transparent border-transparent hover:bg-zinc-900/40'
                          }`}
                        >
                          <div className="shrink-0 bg-zinc-950 rounded-full">
                            {stage.status === 'success' ? (
                              <CheckCircle2 className="w-5 h-5 text-indigo-500 bg-zinc-950" />
                            ) : stage.status === 'running' ? (
                              <Loader2 className="w-5 h-5 text-indigo-400 animate-spin bg-zinc-950" />
                            ) : (
                              <CircleDashed className="w-5 h-5 text-zinc-600 bg-zinc-950" />
                            )}
                          </div>
                          <span className={`text-sm font-bold truncate ${
                            stage.status === 'success' ? 'text-zinc-200' :
                            stage.status === 'running' ? 'text-indigo-300' :
                            'text-zinc-500'
                          }`}>
                            {stage.name}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {!isRunning && stages.some(s => s.status === 'success') && (
                    <div className="mt-8 px-2">
                      <button
                        onClick={runSimulation}
                        className="w-full py-2.5 rounded-lg border border-indigo-800/50 bg-indigo-950/30 hover:bg-indigo-900/50 text-indigo-300 text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" /> Re-run Pipeline
                      </button>
                    </div>
                  )}
                </div>

                {/* Logs Terminal */}
                <div className="flex-1 flex flex-col bg-[#0b0b10]">
                  <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950 flex items-center gap-2 shrink-0">
                    <Terminal className="w-4 h-4 text-zinc-500" />
                    <span className="text-xs font-mono text-zinc-400">
                      Logs: {stages.find(s => s.id === activeLogStageId)?.name || 'Terminal'}
                    </span>
                  </div>
                  <div className="flex-1 p-4 overflow-y-auto font-mono text-xs text-zinc-300 leading-relaxed bg-[#0a0a0c]">
                    {stages.find(s => s.id === activeLogStageId)?.logs.length === 0 ? (
                      <span className="text-zinc-600 italic">Waiting for logs...</span>
                    ) : (
                      <div className="space-y-1.5">
                        {stages.find(s => s.id === activeLogStageId)?.logs.map((log, i) => (
                          <div key={i} className="flex gap-3">
                            <span className="text-zinc-600 shrink-0 select-none">
                              {new Date().toISOString().substring(11, 19)}
                            </span>
                            <span className={
                              log.includes('error') || log.includes('Failed') ? 'text-rose-400' :
                              log.includes('success') || log.includes('✓') || log.includes('passed') ? 'text-emerald-400' :
                              'text-zinc-300'
                            }>
                              {log}
                            </span>
                          </div>
                        ))}
                        {stages.find(s => s.id === activeLogStageId)?.status === 'running' && (
                          <div className="flex gap-3 mt-2 animate-pulse opacity-50">
                            <span className="text-zinc-600 shrink-0">
                              {new Date().toISOString().substring(11, 19)}
                            </span>
                            <span className="text-zinc-300">...</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
