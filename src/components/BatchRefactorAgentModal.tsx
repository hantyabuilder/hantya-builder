import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Wand2,
  ShieldCheck,
  Palette,
  Zap,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Code2,
  CheckSquare,
  Square,
  RefreshCw,
  Sparkles,
  Sliders
} from 'lucide-react';
import { CodeArtifact, RefactorPresetCategory, RefactoredFileResult, BatchRefactorResponse } from '../types';

interface BatchRefactorAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts: CodeArtifact[];
  onApplyRefactoredFiles: (results: RefactoredFileResult[]) => void;
  geminiApiKey?: string;
}

export const BatchRefactorAgentModal: React.FC<BatchRefactorAgentModalProps> = ({
  isOpen,
  onClose,
  artifacts,
  onApplyRefactoredFiles,
  geminiApiKey,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<RefactorPresetCategory>('security');
  const [customInstruction, setCustomInstruction] = useState('');
  const [selectedFilenames, setSelectedFilenames] = useState<Set<string>>(() => {
    return new Set(artifacts.map((a) => a.filename || a.id));
  });

  const [isLoading, setIsLoading] = useState(false);
  const [refactorResults, setRefactorResults] = useState<RefactoredFileResult[]>([]);
  const [globalSummary, setGlobalSummary] = useState<string | null>(null);
  const [activeTabFilename, setActiveTabFilename] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'diff' | 'refactored' | 'original'>('diff');

  if (!isOpen) return null;

  const toggleSelectAll = () => {
    if (selectedFilenames.size === artifacts.length) {
      setSelectedFilenames(new Set());
    } else {
      setSelectedFilenames(new Set(artifacts.map((a) => a.filename || a.id)));
    }
  };

  const toggleFile = (filename: string) => {
    const updated = new Set(selectedFilenames);
    if (updated.has(filename)) {
      updated.delete(filename);
    } else {
      updated.add(filename);
    }
    setSelectedFilenames(updated);
  };

  const handleRunBatchRefactor = async () => {
    const targetFiles = artifacts
      .filter((a) => selectedFilenames.has(a.filename || a.id))
      .map((a) => ({
        filename: a.filename || a.id,
        code: a.code,
        language: a.language,
      }));

    if (targetFiles.length === 0) return;

    setIsLoading(true);
    setRefactorResults([]);
    setGlobalSummary(null);

    try {
      const response = await fetch('/api/agent/batch-refactor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: targetFiles,
          preset: selectedPreset,
          customInstruction,
          geminiApiKey,
        }),
      });

      const data: BatchRefactorResponse = await response.json();
      if (data.success && data.refactoredFiles) {
        setRefactorResults(data.refactoredFiles);
        setGlobalSummary(data.globalSummary);
        if (data.refactoredFiles.length > 0) {
          setActiveTabFilename(data.refactoredFiles[0].filename);
        }
      } else {
        alert(data.error || 'Gagal menjalankan Batch Refactor Agent.');
      }
    } catch (err: any) {
      console.error('Error running batch refactor:', err);
      alert(`Terjadi kesalahan koneksi: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyAll = () => {
    if (refactorResults.length === 0) return;
    const appliedResults = refactorResults.map((r) => ({ ...r, applied: true }));
    onApplyRefactoredFiles(appliedResults);
    onClose();
  };

  const activeResult = refactorResults.find((r) => r.filename === activeTabFilename);

  const renderCodeWithHeatmap = (code: string, heatmap?: RefactoredFileResult['heatmap']) => {
    if (!heatmap || heatmap.length === 0) {
      return <pre className="p-4">{code}</pre>;
    }
    const lines = code.split('\n');
    return lines.map((lineContent, idx) => {
      const lineNum = idx + 1;
      const heatItem = heatmap.find((h) => h.line === lineNum);
      
      let highlightClass = '';
      let tooltip = '';
      
      if (heatItem) {
        tooltip = heatItem.description;
        switch (heatItem.type) {
          case 'breaking':
            highlightClass = 'bg-red-900/40 border-l-2 border-red-500';
            break;
          case 'performance':
            highlightClass = 'bg-amber-900/40 border-l-2 border-amber-500';
            break;
          case 'feature':
            highlightClass = 'bg-emerald-900/40 border-l-2 border-emerald-500';
            break;
          case 'security':
            highlightClass = 'bg-blue-900/40 border-l-2 border-blue-500';
            break;
          case 'style':
            highlightClass = 'bg-purple-900/40 border-l-2 border-purple-500';
            break;
          default:
            highlightClass = 'bg-slate-800/60 border-l-2 border-slate-500';
            break;
        }
      }
      
      return (
        <div key={idx} className={`relative group/line hover:bg-slate-800/30 px-1 min-h-[1.25rem] flex ${highlightClass}`} title={tooltip}>
          <span className="shrink-0 w-8 text-right pr-3 text-slate-600 select-none opacity-50 text-[10px]">{lineNum}</span>
          <span className={`whitespace-pre break-all ${heatItem ? "text-slate-100" : ""}`}>{lineContent || ' '}</span>
          {heatItem && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/line:opacity-100 transition-opacity z-10 bg-slate-900 text-[10px] px-2 py-1 border border-slate-700 rounded shadow-xl whitespace-nowrap pointer-events-none flex flex-col">
               <span className="font-bold uppercase tracking-widest text-[9px] opacity-70 block mb-0.5">{heatItem.type}</span>
               {heatItem.description}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-5xl h-[85vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
        >
          {/* Top Modal Bar */}
          <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                <Wand2 className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  Batch Refactor Agent
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-indigo-950 text-indigo-300 border border-indigo-800">
                    Multi-File AI Refactoring
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Terapkan perbaikan keamanan, sintaks modern, atau optimasi sekaligus pada seluruh berkas artefak.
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
              {/* Preset Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  Pilih Aturan Preset Refactor
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => setSelectedPreset('security')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedPreset === 'security'
                        ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200 shadow-md shadow-emerald-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <ShieldCheck className={`w-5 h-5 ${selectedPreset === 'security' ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-200">🛡️ Security Patch</div>
                      <div className="text-[11px] text-slate-400">Sanitasi input, XSS, null checks</div>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedPreset('style')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedPreset === 'style'
                        ? 'bg-purple-950/50 border-purple-500/50 text-purple-200 shadow-md shadow-purple-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <Palette className={`w-5 h-5 ${selectedPreset === 'style' ? 'text-purple-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-200">🎨 Style & Modern Clean</div>
                      <div className="text-[11px] text-slate-400">Tailwind CSS, ES6+, clean code</div>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedPreset('performance')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedPreset === 'performance'
                        ? 'bg-amber-950/50 border-amber-500/50 text-amber-200 shadow-md shadow-amber-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <Zap className={`w-5 h-5 ${selectedPreset === 'performance' ? 'text-amber-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-200">⚡ Performance Optim</div>
                      <div className="text-[11px] text-slate-400">Memoization & rendering efficiency</div>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedPreset('custom')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedPreset === 'custom'
                        ? 'bg-indigo-950/50 border-indigo-500/50 text-indigo-200 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <Code2 className={`w-5 h-5 ${selectedPreset === 'custom' ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-200">✏️ Custom Prompt</div>
                      <div className="text-[11px] text-slate-400">Tentukan instruksi khusus secara bebas</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Custom Prompt Textarea */}
              {selectedPreset === 'custom' && (
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">
                    Instruksi Custom Refactoring
                  </label>
                  <textarea
                    value={customInstruction}
                    onChange={(e) => setCustomInstruction(e.target.value)}
                    placeholder="Contoh: Ubah seluruh warna tombol menjadi teal, tambahkan try-catch pada fungsi async, dan tambahkan komentar dokumentasi JSDoc."
                    className="w-full h-24 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                </div>
              )}

              {/* File Selection List */}
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                    <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
                    Pilih Berkas Target ({selectedFilenames.size}/{artifacts.length})
                  </label>
                  <button
                    onClick={toggleSelectAll}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 font-mono transition-colors"
                  >
                    {selectedFilenames.size === artifacts.length ? 'Batal Semua' : 'Pilih Semua'}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 border border-slate-800/80 rounded-xl p-2 bg-slate-900/40">
                  {artifacts.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500">
                      Tidak ada berkas artefak dalam sesi ini.
                    </div>
                  ) : (
                    artifacts.map((art) => {
                      const fname = art.filename || art.id;
                      const isSelected = selectedFilenames.has(fname);
                      return (
                        <div
                          key={art.id}
                          onClick={() => toggleFile(fname)}
                          className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-slate-800/80 border-indigo-500/40 text-slate-200'
                              : 'bg-slate-900/40 border-slate-800/60 text-slate-500 hover:text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-600 shrink-0" />
                            )}
                            <span className="font-mono text-xs truncate">{fname}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500 px-1.5 py-0.5 rounded bg-slate-950/60 uppercase">
                            {art.language || 'code'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={handleRunBatchRefactor}
                disabled={isLoading || selectedFilenames.size === 0}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses Batch Refactor...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Jalankan Batch Refactor ({selectedFilenames.size} Berkas)</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Result & Code Preview Workspace */}
            <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
              {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="relative mb-4">
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                    <Sparkles className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <h4 className="text-base font-bold text-white mb-1">
                    Sedang Menganalisis & Merefaktor Berkas...
                  </h4>
                  <p className="text-xs text-slate-400 max-w-md">
                    Agen AI sedang memeriksa abstraksi, memperbaiki celah keamanan, dan memodernisasi sintaks pada {selectedFilenames.size} berkas secara pararel.
                  </p>
                </div>
              ) : refactorResults.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                  <FileCode2 className="w-12 h-12 text-slate-700 mb-3" />
                  <h4 className="text-sm font-bold text-slate-400 mb-1">
                    Belum Ada Hasil Refactor
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Pilih preset aturan refactor dan berkas target di sebelah kiri, lalu klik <strong>Jalankan Batch Refactor</strong> untuk melihat perbandingannya.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Result Header & Tabs */}
                  <div className="px-5 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2 overflow-x-auto max-w-xl py-1">
                      {refactorResults.map((res) => {
                        const isActive = res.filename === activeTabFilename;
                        return (
                          <button
                            key={res.filename}
                            onClick={() => setActiveTabFilename(res.filename)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 shrink-0 ${
                              isActive
                                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50 font-bold'
                                : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 border border-slate-800'
                            }`}
                          >
                            <FileCode2 className="w-3.5 h-3.5" />
                            <span>{res.filename}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/80">
                        <button
                          onClick={() => setViewMode('diff')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                            viewMode === 'diff' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Side Diff
                        </button>
                        <button
                          onClick={() => setViewMode('refactored')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                            viewMode === 'refactored' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Hasil Refactor
                        </button>
                        <button
                          onClick={() => setViewMode('original')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                            viewMode === 'original' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Asli
                        </button>
                      </div>

                      <button
                        onClick={handleApplyAll}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Terapkan Semua Ke Workspace</span>
                      </button>
                    </div>
                  </div>

                  {/* Active File Explanation Banner */}
                  {activeResult && (
                    <div className="px-5 py-2.5 bg-indigo-950/30 border-b border-indigo-900/40 flex items-center justify-between text-xs text-indigo-200 shrink-0">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span><strong>Penjelasan Refactor ({activeResult.filename}):</strong> {activeResult.explanation}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        {activeResult.heatmap && activeResult.heatmap.length > 0 && (
                          <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider">
                            <span className="flex items-center gap-1 text-red-400"><span className="w-2 h-2 rounded-full bg-red-500"></span> Breaking</span>
                            <span className="flex items-center gap-1 text-amber-400"><span className="w-2 h-2 rounded-full bg-amber-500"></span> Perf</span>
                            <span className="flex items-center gap-1 text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Feature</span>
                            <span className="flex items-center gap-1 text-blue-400"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Security</span>
                            <span className="flex items-center gap-1 text-purple-400"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Style</span>
                          </div>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-900/60 rounded text-indigo-300">
                          {activeResult.changesSummary}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Code Viewer View Area */}
                  <div className="flex-1 overflow-hidden p-4">
                    {activeResult && (
                      <div className="h-full w-full rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden flex flex-col font-mono text-xs">
                        {viewMode === 'diff' ? (
                          <div className="grid grid-cols-2 h-full divide-x divide-slate-800">
                            {/* Original */}
                            <div className="flex flex-col h-full overflow-hidden">
                              <div className="px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-red-400 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                Kode Asli (Before)
                              </div>
                              <pre className="flex-1 p-4 overflow-auto text-slate-400 selection:bg-slate-800">
                                {activeResult.originalCode}
                              </pre>
                            </div>

                            {/* Refactored */}
                            <div className="flex flex-col h-full overflow-hidden bg-emerald-950/10">
                              <div className="px-3 py-1.5 bg-emerald-950/50 border-b border-emerald-900/50 text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                Hasil Batch Refactor (After)
                              </div>
                              <div className="flex-1 overflow-auto py-2 text-emerald-200 selection:bg-emerald-900/50">
                                {renderCodeWithHeatmap(activeResult.refactoredCode, activeResult.heatmap)}
                              </div>
                            </div>
                          </div>
                        ) : viewMode === 'refactored' ? (
                          <div className="flex flex-col h-full overflow-hidden bg-emerald-950/10">
                            <div className="px-3 py-1.5 bg-emerald-950/50 border-b border-emerald-900/50 text-[11px] font-bold text-emerald-400">
                              Hasil Batch Refactor: {activeResult.filename}
                            </div>
                            <div className="flex-1 overflow-auto py-2 text-emerald-200 selection:bg-emerald-900/50">
                              {renderCodeWithHeatmap(activeResult.refactoredCode, activeResult.heatmap)}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col h-full overflow-hidden">
                            <div className="px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-slate-400">
                              Kode Asli: {activeResult.filename}
                            </div>
                            <pre className="flex-1 p-4 overflow-auto text-slate-400 selection:bg-slate-800">
                              {activeResult.originalCode}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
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
