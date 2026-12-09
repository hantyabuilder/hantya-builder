import React, { useState, useEffect } from 'react';
import {
  X,
  Paintbrush,
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  ArrowRight,
  Loader2,
  Wand2,
  Search
} from 'lucide-react';

interface TailwindLinterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type LinterIssue = {
  id: string;
  file: string;
  line: number;
  original: string;
  suggestion: string;
  reason: string;
  status: 'pending' | 'fixing' | 'fixed';
};

const MOCK_ISSUES: LinterIssue[] = [
  {
    id: 'issue-1',
    file: '/src/components/Button.tsx',
    line: 42,
    original: 'bg-[#0f172a] text-[#f8fafc]',
    suggestion: 'bg-slate-900 text-slate-50',
    reason: 'Hardcoded hex values should be replaced with standard Tailwind theme colors for consistency.',
    status: 'pending',
  },
  {
    id: 'issue-2',
    file: '/src/components/Sidebar.tsx',
    line: 115,
    original: 'm-[15px] p-[20px]',
    suggestion: 'm-4 p-5',
    reason: 'Arbitrary spacing values should be mapped to the closest standard Tailwind spacing scale.',
    status: 'pending',
  },
  {
    id: 'issue-3',
    file: '/src/App.tsx',
    line: 88,
    original: 'text-[15px] leading-[22px]',
    suggestion: 'text-sm leading-relaxed',
    reason: 'Arbitrary typography values break the vertical rhythm established by the design system.',
    status: 'pending',
  },
  {
    id: 'issue-4',
    file: '/src/components/Header.tsx',
    line: 23,
    original: 'border-[#e5e7eb] rounded-[10px]',
    suggestion: 'border-gray-200 rounded-xl',
    reason: 'Border colors and radii should use standard design system tokens.',
    status: 'pending',
  },
];

export const TailwindLinterModal: React.FC<TailwindLinterModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [issues, setIssues] = useState<LinterIssue[]>(MOCK_ISSUES);
  const [isFixingAll, setIsFixingAll] = useState(false);

  useEffect(() => {
    if (isOpen && !hasScanned) {
      setIsScanning(true);
      const timer = setTimeout(() => {
        setIsScanning(false);
        setHasScanned(true);
        setIssues(MOCK_ISSUES);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, hasScanned]);

  const handleFixAll = async () => {
    if (isFixingAll || issues.every(i => i.status === 'fixed')) return;
    setIsFixingAll(true);

    for (let i = 0; i < issues.length; i++) {
      if (issues[i].status === 'fixed') continue;
      
      setIssues(prev => prev.map((issue, idx) => 
        idx === i ? { ...issue, status: 'fixing' } : issue
      ));
      
      await new Promise(r => setTimeout(r, 400));
      
      setIssues(prev => prev.map((issue, idx) => 
        idx === i ? { ...issue, status: 'fixed' } : issue
      ));
    }
    
    setIsFixingAll(false);
  };

  const handleFixIssue = async (id: string) => {
    setIssues(prev => prev.map(issue => 
      issue.id === id ? { ...issue, status: 'fixing' } : issue
    ));
    
    await new Promise(r => setTimeout(r, 600));
    
    setIssues(prev => prev.map(issue => 
      issue.id === id ? { ...issue, status: 'fixed' } : issue
    ));
  };

  if (!isOpen) return null;

  const allFixed = issues.every(i => i.status === 'fixed');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-fuchsia-900/60 rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-fuchsia-900/20">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-fuchsia-950/20 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-fuchsia-950/80 border border-fuchsia-800/60 text-fuchsia-400 shadow-inner">
              <Paintbrush className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Tailwind CSS Consistency Linter
                <span className="px-2 py-0.5 rounded bg-fuchsia-950/80 text-fuchsia-300 border border-fuchsia-800/50 font-mono text-[10px] uppercase">
                  Design System
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Identify and fix non-standard classes and theme inconsistencies.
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
        <div className="flex-1 flex flex-col bg-[#060609] overflow-hidden">
          {isScanning ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-fuchsia-900/50 flex items-center justify-center">
                  <Search className="w-6 h-6 text-fuchsia-500 animate-pulse" />
                </div>
                <svg className="absolute inset-0 w-16 h-16 text-fuchsia-500 animate-spin" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="75 225" strokeLinecap="round" />
                </svg>
              </div>
              <h3 className="mt-6 text-sm font-bold text-zinc-200 tracking-wider font-mono">SCANNING ARTIFACTS</h3>
              <p className="text-xs text-zinc-500 font-mono mt-2">Analyzing class names against project design tokens...</p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Summary Bar */}
              <div className="px-6 py-3 bg-zinc-950/60 border-b border-zinc-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {allFixed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                    )}
                    <span className="text-sm font-bold text-zinc-200">
                      {allFixed ? '0 Issues Found' : `${issues.filter(i => i.status !== 'fixed').length} Consistency Issues Detected`}
                    </span>
                  </div>
                </div>
                {!allFixed && (
                  <button
                    onClick={handleFixAll}
                    disabled={isFixingAll}
                    className="px-4 py-2 bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors shadow-lg flex items-center gap-2"
                  >
                    {isFixingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    {isFixingAll ? 'Fixing...' : 'Auto-Fix All'}
                  </button>
                )}
              </div>

              {/* Issues List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {issues.map((issue) => (
                  <div 
                    key={issue.id} 
                    className={`bg-zinc-900/60 border rounded-xl overflow-hidden transition-colors ${
                      issue.status === 'fixed' ? 'border-emerald-900/50' : 'border-zinc-800'
                    }`}
                  >
                    <div className="px-4 py-2.5 bg-zinc-950/40 border-b border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>{issue.file}</span>
                        <span className="text-zinc-600">|</span>
                        <span>Line {issue.line}</span>
                      </div>
                      <div className="flex items-center gap-2">
                         {issue.status === 'fixed' ? (
                            <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-900/50">
                              <CheckCircle2 className="w-3 h-3" /> Fixed
                            </span>
                         ) : issue.status === 'fixing' ? (
                            <span className="text-[10px] font-bold text-fuchsia-400 flex items-center gap-1">
                              <Loader2 className="w-3 h-3 animate-spin" /> Fixing...
                            </span>
                         ) : (
                            <button
                              onClick={() => handleFixIssue(issue.id)}
                              className="text-[10px] font-bold text-fuchsia-400 hover:text-fuchsia-300 border border-fuchsia-900/50 hover:bg-fuchsia-950/50 px-2 py-0.5 rounded transition-colors"
                            >
                              Auto-Fix
                            </button>
                         )}
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-sm text-zinc-300 mb-4">{issue.reason}</p>
                      
                      <div className="flex items-stretch gap-3">
                        <div className="flex-1 bg-red-950/20 border border-red-900/30 rounded-lg p-3">
                          <div className="text-[10px] font-mono text-red-500 uppercase tracking-wider mb-2">Original</div>
                          <code className="text-xs font-mono text-red-300 break-all">{issue.original}</code>
                        </div>
                        
                        <div className="flex items-center justify-center text-zinc-600 shrink-0 px-2">
                          <ArrowRight className="w-5 h-5" />
                        </div>
                        
                        <div className="flex-1 bg-emerald-950/20 border border-emerald-900/30 rounded-lg p-3">
                          <div className="text-[10px] font-mono text-emerald-500 uppercase tracking-wider mb-2">Suggestion</div>
                          <code className="text-xs font-mono text-emerald-300 break-all">{issue.suggestion}</code>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {allFixed && (
                  <div className="flex flex-col items-center justify-center py-12 text-center animate-fadeIn">
                    <div className="w-16 h-16 rounded-full bg-emerald-950/50 border border-emerald-900/50 flex items-center justify-center mb-4">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h3 className="text-lg font-bold text-emerald-400 mb-2">All Clear!</h3>
                    <p className="text-sm text-zinc-400">The project's styling is perfectly aligned with the design system.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
