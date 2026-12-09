import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  BrainCircuit,
  FileCode,
  Package,
  Layers,
  Search,
  RefreshCw,
  Info,
  ChevronRight,
  Clipboard,
  CheckCircle2,
  Zap,
  Code2,
  Terminal,
  Component,
  Boxes
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CodeArtifact, CodeContextSummary, CodeDependency } from '../types';

interface CodeContextizerAgentProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts?: CodeArtifact[];
  selectedArtifactId?: string;
}

export const CodeContextizerAgent: React.FC<CodeContextizerAgentProps> = ({
  isOpen,
  onClose,
  artifacts = [],
  selectedArtifactId
}) => {
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [contextSummary, setContextSummary] = useState<CodeContextSummary | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);

  const selectedArtifact = useMemo(() => {
    return artifacts.find(a => a.id === selectedArtifactId) || artifacts[0];
  }, [artifacts, selectedArtifactId]);

  const processContext = useCallback(() => {
    if (!selectedArtifact) return;

    setIsProcessing(true);
    
    // Simulate processing delay for "agentic" feel
    setTimeout(() => {
      const code = selectedArtifact.code || '';
      const lines = code.split('\n');
      
      const imports: CodeDependency[] = [];
      const exports: string[] = [];
      const hooks: string[] = [];
      let componentName: string | undefined;

      // Simple Parsers using Regex
      // 1. Imports
      const importRegex = /import\s+(?:(?:[\w*\s{},]*)\s+from\s+)?['"]([^'"]+)['"]/g;
      let match;
      while ((match = importRegex.exec(code)) !== null) {
        const path = match[1];
        const name = path.split('/').pop() || path;
        
        // Categorize dependency
        let type: 'external' | 'internal' | 'built-in' = 'external';
        if (path.startsWith('.') || path.startsWith('/')) type = 'internal';
        else if (['path', 'fs', 'os', 'crypto', 'http'].includes(path)) type = 'built-in';

        if (!imports.find(i => i.importPath === path)) {
          imports.push({
            name,
            importPath: path,
            type,
            isUsed: true // Heuristic: if imported, assume used for context
          });
        }
      }

      // 2. Exports
      const exportRegex = /export\s+(?:const|function|interface|type|class|default)\s+(\w+)/g;
      while ((match = exportRegex.exec(code)) !== null) {
        if (match[1]) exports.push(match[1]);
      }

      // 3. Hooks
      const hookRegex = /use[A-Z]\w+/g;
      while ((match = hookRegex.exec(code)) !== null) {
        if (!hooks.includes(match[0])) hooks.push(match[0]);
      }

      // 4. Component Name (Heuristic)
      const componentMatch = code.match(/export\s+(?:const|function|default)\s+([A-Z]\w+)/);
      if (componentMatch) componentName = componentMatch[1];

      // 5. Complexity Score (Heuristic based on lines, hooks, and imports)
      const complexity = Math.min(100, Math.round(
        (lines.length / 10) + (hooks.length * 5) + (imports.length * 2)
      ));

      setContextSummary({
        filename: selectedArtifact.filename || 'artifact.tsx',
        language: selectedArtifact.language || 'typescript',
        imports,
        exports,
        hooks,
        componentName,
        complexityScore: complexity,
        linesOfCode: lines.length,
        lastUpdated: Date.now(),
        description: `Struktur kode ${selectedArtifact.language} dengan ${hooks.length} hooks dan ${imports.length} dependensi.`
      });

      setIsProcessing(false);
    }, 1200);
  }, [selectedArtifact]);

  useEffect(() => {
    if (isOpen && selectedArtifact) {
      processContext();
    }
  }, [isOpen, selectedArtifact, processContext]);

  const handleCopyContext = () => {
    if (!contextSummary) return;

    const summaryText = `
[AI CONTEXT BLUEPRINT]
File: ${contextSummary.filename}
Language: ${contextSummary.language}
Component: ${contextSummary.componentName || 'N/A'}
Lines: ${contextSummary.linesOfCode}
Complexity: ${contextSummary.complexityScore}/100

DEPENDENCIES:
${contextSummary.imports.map(i => `- ${i.name} (${i.type}) from "${i.importPath}"`).join('\n')}

HOOKS USED:
${contextSummary.hooks.join(', ') || 'None'}

EXPORTS:
${contextSummary.exports.join(', ') || 'None'}

SUMMARY:
${contextSummary.description}
    `.trim();

    navigator.clipboard.writeText(summaryText);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-[#0b0d11] border border-cyan-500/20 rounded-2xl w-full max-w-5xl h-[80vh] flex flex-col shadow-2xl overflow-hidden shadow-cyan-900/10">
        
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900/40 border-b border-zinc-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                Agentic Code Contextizer
                <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono text-[10px] uppercase font-semibold">
                  Context Parser
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Menganalisis dependensi dan struktur kode untuk optimasi refaktor AI.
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

        {/* Content */}
        <div className="flex-1 flex min-h-0 divide-x divide-zinc-800/40">
          
          {/* Left Panel: Artifact Selection & Summary */}
          <div className="w-[380px] overflow-y-auto p-4 space-y-4 bg-zinc-950/20">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold px-1">Selected Artifact</span>
              <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl flex items-center gap-3">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-zinc-200 truncate">{selectedArtifact?.filename || 'No file selected'}</div>
                  <div className="text-[10px] text-zinc-500 font-mono uppercase mt-0.5">{selectedArtifact?.language} • {selectedArtifact?.code?.split('\n').length} lines</div>
                </div>
              </div>
            </div>

            {isProcessing ? (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-3">
                <RefreshCw className="w-8 h-8 animate-spin text-cyan-500" />
                <p className="text-xs font-mono">Parsing code context...</p>
              </div>
            ) : contextSummary && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                {/* Visual Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <span className="text-[9px] font-mono text-zinc-500 uppercase">Complexity</span>
                    <div className="flex items-end gap-1 mt-1">
                      <span className={`text-xl font-bold font-mono ${
                        contextSummary.complexityScore > 70 ? 'text-rose-400' :
                        contextSummary.complexityScore > 40 ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {contextSummary.complexityScore}
                      </span>
                      <span className="text-[10px] text-zinc-600 pb-1.5">/100</span>
                    </div>
                  </div>
                  <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <span className="text-[9px] font-mono text-zinc-500 uppercase">Dependencies</span>
                    <div className="flex items-end gap-1 mt-1">
                      <span className="text-xl font-bold font-mono text-cyan-400">{contextSummary.imports.length}</span>
                      <span className="text-[10px] text-zinc-600 pb-1.5">libs</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-cyan-500/5 border border-cyan-500/10 rounded-xl">
                  <h4 className="text-[10px] uppercase font-bold text-cyan-400 mb-2 flex items-center gap-1.5">
                    <Info className="w-3 h-3" />
                    AI Context Insight
                  </h4>
                  <p className="text-[11px] text-zinc-300 leading-relaxed italic">
                    "{contextSummary.description}"
                  </p>
                </div>

                <button
                  onClick={handleCopyContext}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    copyFeedback 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                      : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-900/20'
                  }`}
                >
                  {copyFeedback ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Context Copied!
                    </>
                  ) : (
                    <>
                      <Clipboard className="w-4 h-4" />
                      Copy Context for AI
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Panel: Detailed Breakdown */}
          <div className="flex-1 overflow-y-auto p-6 bg-zinc-950/40">
            {isProcessing ? (
              <div className="h-full flex items-center justify-center">
                <div className="space-y-4 text-center">
                  <div className="flex justify-center gap-2">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                        className="w-3 h-3 rounded-full bg-cyan-500"
                      />
                    ))}
                  </div>
                  <p className="text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
                    Building Context Graph...
                  </p>
                </div>
              </div>
            ) : contextSummary ? (
              <div className="space-y-8">
                {/* Dependencies Section */}
                <section className="space-y-4">
                  <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                    <Boxes className="w-4 h-4 text-cyan-400" />
                    Dependency Map ({contextSummary.imports.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {contextSummary.imports.map((dep, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/60 flex items-center justify-between group hover:border-cyan-500/30 transition-all">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`p-1.5 rounded-lg border ${
                            dep.type === 'external' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                            dep.type === 'built-in' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                            'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                          }`}>
                            <Package className="w-3.5 h-3.5" />
                          </div>
                          <div className="truncate">
                            <div className="text-[11px] font-bold text-zinc-200 truncate">{dep.name}</div>
                            <div className="text-[9px] text-zinc-500 font-mono truncate">{dep.importPath}</div>
                          </div>
                        </div>
                        <span className={`text-[8px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                           dep.type === 'external' ? 'bg-indigo-950/40 border-indigo-900/50 text-indigo-300' :
                           dep.type === 'built-in' ? 'bg-emerald-950/40 border-emerald-900/50 text-emerald-300' :
                           'bg-cyan-950/40 border-cyan-900/50 text-cyan-300'
                        }`}>
                          {dep.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Structure Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Hooks Section */}
                  <section className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                      <Zap className="w-4 h-4 text-amber-400" />
                      React Hooks ({contextSummary.hooks.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {contextSummary.hooks.length > 0 ? contextSummary.hooks.map((hook, idx) => (
                        <div key={idx} className="px-2.5 py-1 rounded-lg bg-amber-500/5 border border-amber-500/20 text-amber-400 text-[10px] font-mono">
                          {hook}
                        </div>
                      )) : (
                        <span className="text-[10px] text-zinc-600 italic">No hooks detected.</span>
                      )}
                    </div>
                  </section>

                  {/* Exports Section */}
                  <section className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                      <Code2 className="w-4 h-4 text-fuchsia-400" />
                      Exports ({contextSummary.exports.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {contextSummary.exports.length > 0 ? contextSummary.exports.map((exp, idx) => (
                        <div key={idx} className="px-2.5 py-1 rounded-lg bg-fuchsia-500/5 border border-fuchsia-500/20 text-fuchsia-400 text-[10px] font-mono">
                          {exp}
                        </div>
                      )) : (
                        <span className="text-[10px] text-zinc-600 italic">No exports detected.</span>
                      )}
                    </div>
                  </section>
                </div>

                {/* Component Analysis (Placeholder/Future Extension) */}
                <section className="p-4 rounded-xl bg-gradient-to-br from-indigo-500/5 to-cyan-500/5 border border-indigo-500/10 space-y-3">
                  <h3 className="text-xs font-bold text-zinc-300 flex items-center gap-2">
                    <Component className="w-4 h-4 text-indigo-400" />
                    Component Architecture Analysis
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-[11px]">
                      <ChevronRight className="w-3 h-3 text-zinc-600" />
                      <span className="text-zinc-400">Detected Primary Component:</span>
                      <span className="font-bold text-indigo-300 font-mono">{contextSummary.componentName || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px]">
                      <ChevronRight className="w-3 h-3 text-zinc-600" />
                      <span className="text-zinc-400">Refactor Ready:</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                        contextSummary.complexityScore < 60 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {contextSummary.complexityScore < 60 ? 'High Confidence' : 'Medium Confidence'}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-3">
                <Boxes className="w-12 h-12 opacity-10" />
                <p className="text-xs">Pilih artifact untuk menganalisis konteks dependensi dan struktur kode.</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-600 font-mono">
          <div className="flex gap-4">
            <span>Context Engine: v1.0.0</span>
            <span>Refactor Score optimized</span>
          </div>
          <div className="flex items-center gap-2 text-cyan-500">
            <Zap className="w-3 h-3 animate-pulse" />
            <span>AI Blueprint Ready</span>
          </div>
        </div>

      </div>
    </div>
  );
};
