import React, { useState } from 'react';
import {
  Brain,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Terminal,
  Code2,
  Zap,
  Shield,
  Activity,
  User,
  Bot,
  Layers,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TraceStep } from '../types';

interface AgenticExecutionTraceProps {
  steps: TraceStep[];
  title?: string;
  isInitialExpanded?: boolean;
}

export const AgenticExecutionTrace: React.FC<AgenticExecutionTraceProps> = ({
  steps,
  title = 'Agentic Execution Trace',
  isInitialExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(isInitialExpanded);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});

  const toggleStep = (stepId: string) => {
    setExpandedSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const getAgentIcon = (role: TraceStep['agentRole']) => {
    switch (role) {
      case 'primary': return <Brain className="w-3.5 h-3.5 text-indigo-400" />;
      case 'secondary': return <Zap className="w-3.5 h-3.5 text-emerald-400" />;
      case 'critic': return <Shield className="w-3.5 h-3.5 text-amber-400" />;
      case 'tool': return <Terminal className="w-3.5 h-3.5 text-cyan-400" />;
      default: return <Bot className="w-3.5 h-3.5 text-zinc-400" />;
    }
  };

  const getStatusIcon = (status: TraceStep['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-3 h-3 text-emerald-500" />;
      case 'running': return <Activity className="w-3 h-3 text-indigo-500 animate-pulse" />;
      case 'error': return <AlertCircle className="w-3 h-3 text-rose-500" />;
      default: return <Clock className="w-3 h-3 text-zinc-500" />;
    }
  };

  return (
    <div className="my-4 rounded-2xl border border-zinc-800 bg-[#080808] overflow-hidden shadow-xl shadow-black/40">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between bg-zinc-900/40 hover:bg-zinc-900/60 transition-all text-left"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-100">{title}</h4>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
              {steps.length} steps recorded from {new Set(steps.map(s => s.agentName)).size} agents
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isExpanded ? <ChevronDown className="w-4 h-4 text-zinc-500" /> : <ChevronRight className="w-4 h-4 text-zinc-500" />}
        </div>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-zinc-800"
          >
            <div className="p-6 relative">
              {/* Timeline Line */}
              <div className="absolute left-10 top-8 bottom-8 w-0.5 bg-gradient-to-b from-indigo-500/30 via-zinc-800 to-transparent" />

              <div className="space-y-6">
                {steps.map((step, idx) => {
                  const isStepExpanded = expandedSteps[step.id];
                  
                  return (
                    <div key={step.id} className="relative pl-10">
                      {/* Step Node */}
                      <div className={`absolute left-[33px] top-0 w-3.5 h-3.5 rounded-full border-2 bg-[#080808] z-10 ${
                        step.status === 'completed' ? 'border-emerald-500' : 
                        step.status === 'running' ? 'border-indigo-500 animate-pulse' : 
                        step.status === 'error' ? 'border-rose-500' : 'border-zinc-700'
                      }`} />

                      <div className={`rounded-xl border transition-all ${
                        isStepExpanded ? 'bg-zinc-900/40 border-zinc-700' : 'bg-transparent border-zinc-800/60 hover:border-zinc-700'
                      }`}>
                        <button
                          onClick={() => toggleStep(step.id)}
                          className="w-full p-3 flex items-start justify-between text-left"
                        >
                          <div className="flex items-start gap-3">
                            <div className="p-1.5 rounded-lg bg-zinc-800/80 border border-zinc-700">
                              {getAgentIcon(step.agentRole)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold font-mono text-zinc-300">{step.agentName}</span>
                                <span className="text-[9px] font-mono text-zinc-500 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 uppercase tracking-tighter">
                                  {step.agentRole}
                                </span>
                                {getStatusIcon(step.status)}
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-1 line-clamp-1 italic">
                                "{step.thought}"
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[9px] font-mono text-zinc-600">{step.timestamp}</span>
                            {isStepExpanded ? <ChevronDown className="w-3.5 h-3.5 text-zinc-600" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />}
                          </div>
                        </button>

                        <AnimatePresence>
                          {isStepExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="px-4 pb-4 space-y-3"
                            >
                              <div className="pl-11 space-y-3">
                                {/* Reasoning Block */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-widest">
                                    <Brain className="w-3 h-3" />
                                    <span>Detailed Reasoning</span>
                                  </div>
                                  <p className="text-[11px] text-zinc-300 leading-relaxed bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-800">
                                    {step.thought}
                                  </p>
                                </div>

                                {/* Action Block */}
                                {step.action && (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-widest">
                                      <Zap className="w-3 h-3" />
                                      <span>Execution Action</span>
                                    </div>
                                    <div className="text-[10px] font-mono text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 p-2 rounded-lg flex items-center gap-2">
                                      <ArrowRight className="w-3 h-3" />
                                      {step.action}
                                    </div>
                                  </div>
                                )}

                                {/* Details Block */}
                                {step.details && (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-zinc-500 uppercase tracking-widest">
                                      <Activity className="w-3 h-3" />
                                      <span>Technical Details</span>
                                    </div>
                                    <p className="text-[10px] text-zinc-400 font-sans leading-relaxed">
                                      {step.details}
                                    </p>
                                  </div>
                                )}

                                {/* Tool Calls */}
                                {step.toolCalls && step.toolCalls.length > 0 && (
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-widest">
                                      <Terminal className="w-3 h-3" />
                                      <span>Tool Invocations</span>
                                    </div>
                                    <div className="space-y-1.5">
                                      {step.toolCalls.map((tool, tIdx) => (
                                        <div key={tIdx} className="bg-zinc-950 rounded-lg border border-zinc-800/80 overflow-hidden">
                                          <div className="p-2 flex items-center justify-between bg-zinc-900/40">
                                            <span className="text-[10px] font-mono text-cyan-300 font-bold">{tool.name}</span>
                                            <span className="text-[9px] font-mono text-zinc-600">ID: tool_{tIdx}</span>
                                          </div>
                                          <div className="p-2 space-y-2">
                                            <div className="space-y-1">
                                              <span className="text-[8px] text-zinc-500 font-mono uppercase">Arguments</span>
                                              <pre className="text-[9px] text-zinc-400 font-mono p-1.5 bg-zinc-900 rounded border border-white/5 overflow-x-auto">
                                                {JSON.stringify(tool.args, null, 2)}
                                              </pre>
                                            </div>
                                            {tool.result && (
                                              <div className="space-y-1">
                                                <span className="text-[8px] text-zinc-500 font-mono uppercase">Result</span>
                                                <pre className="text-[9px] text-emerald-400/80 font-mono p-1.5 bg-zinc-900 rounded border border-white/5 overflow-x-auto">
                                                  {typeof tool.result === 'string' ? tool.result : JSON.stringify(tool.result, null, 2)}
                                                </pre>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
