import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  TestTube,
  Beaker,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Code2,
  FileCode2,
  TerminalSquare,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import { CodeArtifact } from '../types';

interface UnitTestGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts: CodeArtifact[];
  geminiApiKey?: string;
}

interface TestGenerationResult {
  filename: string;
  testCode: string;
  explanation: string;
}

export const UnitTestGeneratorModal: React.FC<UnitTestGeneratorModalProps> = ({
  isOpen,
  onClose,
  artifacts,
  geminiApiKey,
}) => {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [framework, setFramework] = useState<'vitest' | 'jest'>('vitest');
  const [customInstruction, setCustomInstruction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState<TestGenerationResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Filter only TS/TSX/JS/JSX files that aren't already tests
  const eligibleFiles = useMemo(() => {
    return artifacts.filter((a) => {
      const fname = a.filename || a.id;
      return (
        (fname.endsWith('.ts') || fname.endsWith('.tsx') || fname.endsWith('.js') || fname.endsWith('.jsx')) &&
        !fname.includes('.test.') &&
        !fname.includes('.spec.')
      );
    });
  }, [artifacts]);

  const handleGenerateTests = async () => {
    if (!selectedFile) return;

    const targetArtifact = eligibleFiles.find((a) => (a.filename || a.id) === selectedFile);
    if (!targetArtifact) return;

    setIsLoading(true);
    setTestResult(null);
    setIsCopied(false);

    try {
      const response = await fetch('/api/agent/generate-tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: targetArtifact.filename || targetArtifact.id,
          code: targetArtifact.code,
          framework,
          customInstruction,
          geminiApiKey,
        }),
      });

      const data = await response.json();
      
      if (data.success && data.testCode) {
        setTestResult({
          filename: targetArtifact.filename || targetArtifact.id,
          testCode: data.testCode,
          explanation: data.explanation || 'Tests generated successfully.',
        });
      } else {
        alert(data.error || 'Failed to generate tests.');
      }
    } catch (err: any) {
      console.error('Error generating tests:', err);
      alert(`Connection error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (testResult?.testCode) {
      navigator.clipboard.writeText(testResult.testCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-5xl h-[85vh] bg-slate-900 border border-cyan-900/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 shadow-cyan-900/20"
        >
          {/* Top Modal Bar */}
          <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <TestTube className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  Automated Unit Test Generator
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-cyan-950 text-cyan-300 border border-cyan-800">
                    AI Agent
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Analyze source files and generate comprehensive test suites instantly.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Main Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left Control Panel */}
            <div className="w-80 bg-slate-950/40 border-r border-slate-800 p-5 flex flex-col gap-5 overflow-y-auto shrink-0">
              
              {/* Framework Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Beaker className="w-3.5 h-3.5 text-cyan-400" />
                  Test Framework
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setFramework('vitest')}
                    className={`p-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                      framework === 'vitest'
                        ? 'bg-cyan-950/50 border-cyan-500/50 text-cyan-300 shadow-md shadow-cyan-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    Vitest
                  </button>
                  <button
                    onClick={() => setFramework('jest')}
                    className={`p-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                      framework === 'jest'
                        ? 'bg-blue-950/50 border-blue-500/50 text-blue-300 shadow-md shadow-blue-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    Jest
                  </button>
                </div>
              </div>

              {/* File Selection List */}
              <div className="flex-1 flex flex-col min-h-0">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-400" />
                  Select Target File
                </label>
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 border border-slate-800/80 rounded-xl p-2 bg-slate-900/40">
                  {eligibleFiles.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500">
                      No eligible source files found.
                    </div>
                  ) : (
                    eligibleFiles.map((art) => {
                      const fname = art.filename || art.id;
                      const isSelected = selectedFile === fname;
                      return (
                        <button
                          key={art.id}
                          onClick={() => setSelectedFile(fname)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs flex flex-col gap-1 transition-all ${
                            isSelected
                              ? 'bg-cyan-900/20 border-cyan-500/40 text-cyan-200'
                              : 'bg-slate-900/40 border-slate-800/60 text-slate-500 hover:text-slate-300 hover:border-slate-700/80'
                          }`}
                        >
                          <span className="font-mono text-xs truncate font-bold">{fname}</span>
                          <span className="text-[10px] text-slate-500">
                            {(art.code?.split('\n').length || 0)} lines of code
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Custom Prompt Textarea */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">
                  Additional Instructions (Optional)
                </label>
                <textarea
                  value={customInstruction}
                  onChange={(e) => setCustomInstruction(e.target.value)}
                  placeholder="e.g. Focus on edge cases and error handling, mock external dependencies..."
                  className="w-full h-20 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-500 focus:outline-none resize-none"
                />
              </div>

              {/* Action Button */}
              <button
                onClick={handleGenerateTests}
                disabled={isLoading || !selectedFile}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing & Generating...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Generate Tests</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Result Workspace */}
            <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
              {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="relative mb-4">
                    <div className="w-16 h-16 rounded-full border-4 border-cyan-500/20 border-t-cyan-500 animate-spin"></div>
                    <TestTube className="w-6 h-6 text-cyan-400 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <h4 className="text-base font-bold text-white mb-1">
                    Generating Test Suite...
                  </h4>
                  <p className="text-xs text-slate-400 max-w-md">
                    The agent is analyzing your logic, determining edge cases, and writing robust assertions.
                  </p>
                </div>
              ) : !testResult ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                  <TerminalSquare className="w-12 h-12 text-slate-700 mb-3" />
                  <h4 className="text-sm font-bold text-slate-400 mb-1">
                    No Test Generated Yet
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Select a target file from the list, choose your framework, and hit generate.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Result Header */}
                  <div className="px-5 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-2 font-bold">
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>{testResult.filename.replace(/\.(ts|tsx|js|jsx)$/, '.test.$1')}</span>
                      </div>
                    </div>
                    
                    <button
                      onClick={handleCopyCode}
                      className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-700"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span className="text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy to Clipboard</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  {/* Explanation Banner */}
                  <div className="px-5 py-2.5 bg-cyan-950/20 border-b border-cyan-900/30 flex items-start gap-3 text-xs text-cyan-100 shrink-0">
                    <AlertTriangle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="font-bold text-cyan-300 mr-2">Agent Coverage Report:</span>
                      {testResult.explanation}
                    </div>
                  </div>
                  
                  {/* Code Viewer View Area */}
                  <div className="flex-1 overflow-hidden bg-slate-950/50 p-4">
                    <div className="h-full w-full rounded-xl border border-slate-800 bg-[#0d1117] overflow-hidden flex flex-col font-mono text-xs shadow-inner">
                      <pre className="flex-1 p-4 overflow-auto text-slate-300 selection:bg-cyan-900/50">
                        {testResult.testCode}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
