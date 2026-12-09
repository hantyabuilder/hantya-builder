import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Accessibility,
  Eye,
  Keyboard,
  Type,
  AlertCircle,
  CheckCircle2,
  Wrench,
  Search,
  FileCode,
  RefreshCw,
  Layout,
  Info,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AccessibilityLinterAgentProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts?: any[];
  onUpdateArtifact?: (filename: string, code: string, explanation: string, isCommit?: boolean) => void;
}

export interface AccessibilityIssue {
  id: string;
  filename: string;
  type: 'aria' | 'contrast' | 'keyboard' | 'structure';
  name: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  recommendation: string;
  line: number;
  snippet: string;
  targetText: string;
  replacementText: string;
  fixed: boolean;
}

export const AccessibilityLinterAgent: React.FC<AccessibilityLinterAgentProps> = ({
  isOpen,
  onClose,
  artifacts = [],
  onUpdateArtifact
}) => {
  const [issues, setIssues] = useState<AccessibilityIssue[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanComplete, setScanComplete] = useState<boolean>(false);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'all' | 'aria' | 'contrast' | 'keyboard' | 'structure'>('all');
  const [thinkingSteps, setThinkingSteps] = useState<string[]>([]);

  const runAccessibilityScan = useCallback(async () => {
    setIsScanning(true);
    setScanComplete(false);
    setSelectedIssue(null);
    setThinkingSteps(['Initializing A11Y Audit Engine...', 'Collecting code artifacts...']);

    try {
      setThinkingSteps(prev => [...prev, `Analyzing ${artifacts.length} files with Gemini AI...`]);
      
      const response = await fetch('/api/accessibility/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artifacts })
      });

      if (!response.ok) throw new Error('Audit failed');

      const data = await response.json();
      setThinkingSteps(prev => [...prev, 'Parsing audit results...', 'Generating remediation steps...']);
      
      setIssues(data.issues || []);
      setScanComplete(true);
    } catch (err) {
      console.error('Audit failed:', err);
      setThinkingSteps(prev => [...prev, 'Error: Could not complete agentic audit.']);
    } finally {
      setIsScanning(false);
    }
  }, [artifacts]);

  useEffect(() => {
    if (isOpen) {
      runAccessibilityScan();
    }
  }, [isOpen, runAccessibilityScan]);

  const handleAutoFix = (issue: AccessibilityIssue) => {
    if (!onUpdateArtifact) return;

    const art = artifacts.find(a => (a.filename || a.id) === issue.filename);
    if (!art) return;

    const originalCode = art.code || '';
    if (!originalCode.includes(issue.targetText)) {
      alert('Target text not found. It might have been modified. Please refresh scan.');
      return;
    }

    const updatedCode = originalCode.replace(issue.targetText, issue.replacementText);

    onUpdateArtifact(
      issue.filename,
      updatedCode,
      `[Accessibility Linter] Auto-fixed: ${issue.name} at line ${issue.line}`,
      true
    );

    setIssues(prev =>
      prev.map(v => (v.id === issue.id ? { ...v, fixed: true } : v))
    );

    if (selectedIssue && selectedIssue.id === issue.id) {
      setSelectedIssue(current => current ? { ...current, fixed: true } : null);
    }
  };

  const filteredIssues = issues.filter(v => {
    const matchesSearch = v.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          v.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || v.type === activeTab;
    return matchesSearch && matchesTab;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-[#0f1117] border border-blue-500/20 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-blue-900/10">
        
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900/40 border-b border-zinc-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Accessibility className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                Accessibility Linter Agent
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono text-[10px] uppercase font-semibold">
                  A11Y Guard
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Scan your code for ARIA compliance, color contrast, and keyboard accessibility.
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

        {/* Stats Dashboard */}
        <div className="px-6 py-4 bg-zinc-900/20 border-b border-zinc-800/40 grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0">
          <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">A11Y Score</span>
            <p className={`text-xl font-bold mt-1 ${
              issues.filter(v => !v.fixed).length === 0 ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              {issues.filter(v => !v.fixed).length === 0 ? '100%' : `${Math.max(0, 100 - issues.filter(v => !v.fixed).length * 10)}%`}
            </p>
          </div>
          <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
            <span className="text-[10px] font-mono text-red-400 uppercase font-semibold">Critical</span>
            <p className="text-xl font-bold text-red-400 mt-1 font-mono">
              {issues.filter(v => v.severity === 'critical' && !v.fixed).length}
            </p>
          </div>
          <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
            <span className="text-[10px] font-mono text-amber-500 uppercase font-semibold">High</span>
            <p className="text-xl font-bold text-amber-500 mt-1 font-mono">
              {issues.filter(v => v.severity === 'high' && !v.fixed).length}
            </p>
          </div>
          <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
            <span className="text-[10px] font-mono text-yellow-500 uppercase font-semibold">Medium</span>
            <p className="text-xl font-bold text-yellow-500 mt-1 font-mono">
              {issues.filter(v => v.severity === 'medium' && !v.fixed).length}
            </p>
          </div>
          <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
            <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold">Fixed</span>
            <p className="text-xl font-bold text-emerald-400 mt-1 font-mono">
              {issues.filter(v => v.fixed).length}
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-zinc-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex gap-1 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
            {[
              { id: 'all', label: 'All Issues', icon: <Accessibility className="w-3.5 h-3.5" /> },
              { id: 'aria', label: 'ARIA', icon: <Info className="w-3.5 h-3.5" /> },
              { id: 'contrast', label: 'Contrast', icon: <Eye className="w-3.5 h-3.5" /> },
              { id: 'keyboard', label: 'Keyboard', icon: <Keyboard className="w-3.5 h-3.5" /> },
              { id: 'structure', label: 'Structure', icon: <Layout className="w-3.5 h-3.5" /> }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-transparent'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search issues or files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 pl-8 pr-3 text-[11px] text-zinc-300 focus:outline-none focus:border-blue-500/50"
              />
            </div>
            <button
              onClick={runAccessibilityScan}
              disabled={isScanning}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold disabled:opacity-40 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              Rescan
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex min-h-0 divide-x divide-zinc-800/40">
          
          {/* Left panel: List */}
          <div className="w-1/2 overflow-y-auto p-4 space-y-3">
            {isScanning ? (
              <div className="flex flex-col items-center justify-center h-full py-20 text-zinc-500 gap-6">
                <div className="relative">
                  <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
                  <RefreshCw className="w-12 h-12 animate-spin text-blue-500 relative" />
                </div>
                <div className="space-y-2 text-center max-w-[280px]">
                  <p className="text-xs font-mono uppercase tracking-widest text-blue-400">Agentic Audit Active</p>
                  <div className="flex flex-col gap-1.5">
                    {thinkingSteps.map((step, idx) => (
                      <motion.p
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-[10px] text-zinc-500 font-mono"
                      >
                        {idx === thinkingSteps.length - 1 ? '> ' : '✓ '}{step}
                      </motion.p>
                    ))}
                  </div>
                </div>
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center p-8 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-3" />
                <h3 className="text-sm font-bold text-emerald-400">Perfect Accessibility!</h3>
                <p className="text-xs text-zinc-500 mt-2 max-w-xs">No issues found for the selected category. Your code follows best practices for accessibility.</p>
              </div>
            ) : (
              filteredIssues.map(issue => (
                <button
                  key={issue.id}
                  onClick={() => setSelectedIssue(issue)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3 ${
                    selectedIssue?.id === issue.id
                      ? 'bg-blue-500/5 border-blue-500/30'
                      : issue.fixed 
                        ? 'bg-emerald-500/5 border-emerald-500/10 opacity-60'
                        : 'bg-zinc-900/30 border-zinc-800/60 hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="mt-0.5">
                    {issue.fixed ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                    ) : issue.severity === 'critical' ? (
                      <ShieldAlert className="w-4.5 h-4.5 text-red-400" />
                    ) : (
                      <AlertCircle className={`w-4.5 h-4.5 ${
                        issue.severity === 'high' ? 'text-amber-400' : 'text-yellow-400'
                      }`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-xs font-bold ${issue.fixed ? 'text-zinc-500' : 'text-zinc-200'}`}>
                        {issue.name}
                      </h4>
                      <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                        issue.fixed ? 'bg-zinc-800 text-zinc-500' :
                        issue.severity === 'critical' ? 'bg-red-500/10 text-red-400' :
                        issue.severity === 'high' ? 'bg-amber-500/10 text-amber-400' : 'bg-yellow-500/10 text-yellow-400'
                      }`}>
                        {issue.fixed ? 'Fixed' : issue.severity}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
                      <FileCode className="w-3 h-3" />
                      <span className="truncate">{issue.filename} : {issue.line}</span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right panel: Details */}
          <div className="w-1/2 overflow-y-auto p-6 bg-zinc-900/10">
            {selectedIssue ? (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold ${
                      selectedIssue.type === 'aria' ? 'bg-purple-500/10 text-purple-400' :
                      selectedIssue.type === 'contrast' ? 'bg-blue-500/10 text-blue-400' :
                      selectedIssue.type === 'keyboard' ? 'bg-orange-500/10 text-orange-400' : 'bg-cyan-500/10 text-cyan-400'
                    }`}>
                      {selectedIssue.type} Issue
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">{selectedIssue.filename} (Line {selectedIssue.line})</span>
                  </div>
                  <h3 className="text-lg font-bold text-zinc-100">{selectedIssue.name}</h3>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <h4 className="text-[10px] uppercase font-bold text-zinc-500 mb-2">Issue Description</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{selectedIssue.description}</p>
                  </div>

                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl">
                    <h4 className="text-[10px] uppercase font-bold text-blue-400 mb-2">Recommendation</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{selectedIssue.recommendation}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-zinc-400 flex items-center gap-2">
                    <Layout className="w-4 h-4" />
                    Code Comparison (Diff)
                  </h4>
                  <div className="rounded-xl border border-zinc-800 overflow-hidden font-mono text-[11px]">
                    <div className="p-3 bg-red-500/5 border-b border-zinc-800 text-red-300/80">
                      <div className="text-[9px] uppercase font-bold text-red-400 mb-1">Current</div>
                      <code className="block whitespace-pre-wrap">{selectedIssue.snippet}</code>
                    </div>
                    <div className="p-3 bg-emerald-500/5 text-emerald-300/80">
                      <div className="text-[9px] uppercase font-bold text-emerald-400 mb-1">Proposed Fix</div>
                      <code className="block whitespace-pre-wrap">{selectedIssue.snippet.replace(selectedIssue.targetText, selectedIssue.replacementText)}</code>
                    </div>
                  </div>
                </div>

                {!selectedIssue.fixed ? (
                  <button
                    onClick={() => handleAutoFix(selectedIssue)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 transition-all"
                  >
                    <Wrench className="w-4 h-4" />
                    Apply Auto-Fix
                  </button>
                ) : (
                  <div className="w-full py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Fix Applied Successfully
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-3">
                <Accessibility className="w-12 h-12 opacity-10" />
                <p className="text-xs">Select an issue from the list to see detailed remediation steps and apply fixes.</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-600 font-mono">
          <div className="flex gap-4">
            <span>Scan Engine: v1.0.2</span>
            <span>Ruleset: WCAG 2.1 AA</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span>Ready for deep audit</span>
          </div>
        </div>

      </div>
    </div>
  );
};
