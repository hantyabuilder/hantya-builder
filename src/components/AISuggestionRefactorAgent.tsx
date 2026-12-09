import React, { useState } from 'react';
import {
  X,
  Wand2,
  Sparkles,
  FileCode,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Code2,
  Layers,
  ShieldCheck,
  Zap,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CodeArtifact, AISuggestionItem } from '../types';

interface AISuggestionRefactorAgentProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts: CodeArtifact[];
  onUpdateArtifact: (filename: string, code: string, explanation: string, isCommit?: boolean) => void;
  geminiApiKey?: string;
  initialSuggestion?: AISuggestionItem | null;
}

export const AISuggestionRefactorAgent: React.FC<AISuggestionRefactorAgentProps> = ({
  isOpen,
  onClose,
  artifacts = [],
  onUpdateArtifact,
  geminiApiKey,
  initialSuggestion,
}) => {
  const [selectedFilename, setSelectedFilename] = useState<string>(
    initialSuggestion?.targetArtifact || artifacts[0]?.filename || 'src/App.tsx'
  );
  const [customInstruction, setCustomInstruction] = useState<string>(
    initialSuggestion?.prompt || 'Refactor and optimize code structure'
  );
  const [isRefactoring, setIsRefactoring] = useState<boolean>(false);
  const [refactoredCodeResult, setRefactoredCodeResult] = useState<string | null>(null);
  const [explanationResult, setExplanationResult] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const targetArtifact = artifacts.find((a) => a.filename === selectedFilename) || artifacts[0];
  const originalCode = targetArtifact?.code || '';

  const handleExecuteRefactor = async () => {
    if (!targetArtifact) {
      showToast('Pilih file artifact terlebih dahulu.');
      return;
    }

    setIsRefactoring(true);
    setRefactoredCodeResult(null);
    setExplanationResult(null);

    try {
      const res = await fetch('/api/ai/refactor-suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: targetArtifact.code,
          filename: targetArtifact.filename,
          suggestion: customInstruction,
          geminiApiKey,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setRefactoredCodeResult(data.refactoredCode);
        setExplanationResult(data.explanation);
        showToast('Refactoring berhasil diselesaikan oleh AI Suggestion Agent!');
      } else {
        showToast('Gagal melakukan refactor.');
      }
    } catch (err: any) {
      showToast(`Error: ${err.message || 'Network error'}`);
    } finally {
      setIsRefactoring(false);
    }
  };

  const handleApplyToCode = () => {
    if (!refactoredCodeResult || !targetArtifact) return;
    onUpdateArtifact(
      targetArtifact.filename,
      refactoredCodeResult,
      `Refactored by AI Suggestion Agent: ${customInstruction}`,
      true
    );
    showToast(`Perubahan berhasil diterapkan ke file ${targetArtifact.filename}!`);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[90vh] bg-[#0c0c14] border border-indigo-900/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-emerald-900/90 border border-emerald-500/80 text-emerald-100 text-xs font-mono rounded-lg shadow-xl flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-center justify-between bg-[#0a0a10]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-white">AI Suggestion Refactoring Agent</h2>
                <span className="px-2 py-0.5 rounded-full bg-purple-950/80 border border-purple-700/60 text-[10px] font-mono text-purple-300 font-bold">
                  Gemini 3.5 Flash Lite
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Menerapkan saran task secara otomatis ke file artifact pilihan Anda dengan refactoring cerdas.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Controls Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#090910] border border-zinc-800">
            {/* Target File Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-zinc-400 font-semibold block">Target Artifact File</label>
              <select
                value={selectedFilename}
                onChange={(e) => setSelectedFilename(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-indigo-500"
              >
                {artifacts.map((art) => (
                  <option key={art.id} value={art.filename}>
                    {art.filename} ({art.language})
                  </option>
                ))}
              </select>
            </div>

            {/* Instruction / Task Input */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-mono text-zinc-400 font-semibold block">Refactoring Task / Suggestion Prompt</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInstruction}
                  onChange={(e) => setCustomInstruction(e.target.value)}
                  placeholder="Contoh: Pisahkan komponen besar, tambahkan tipe TypeScript, atau optimalkan state..."
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleExecuteRefactor}
                  disabled={isRefactoring}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-mono font-medium flex items-center gap-2 transition-all shadow-md shadow-purple-600/20 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isRefactoring ? 'animate-spin' : ''}`} />
                  <span>{isRefactoring ? 'Menganalisis...' : 'Jalankan Agent'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Diff Preview / Results */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Original Code */}
            <div className="flex flex-col rounded-xl bg-[#08080c] border border-zinc-800 overflow-hidden">
              <div className="p-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Asli: {targetArtifact?.filename || 'File'}</span>
                </span>
                <span>{originalCode.split('\n').length} lines</span>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-300 max-h-[420px] leading-relaxed">
                <code>{originalCode}</code>
              </pre>
            </div>

            {/* Refactored Result */}
            <div className="flex flex-col rounded-xl bg-[#08080c] border border-purple-900/50 overflow-hidden">
              <div className="p-3 bg-purple-950/40 border-b border-purple-900/60 flex items-center justify-between text-xs font-mono text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>Hasil Refactor Agent AI</span>
                </span>
                {refactoredCodeResult && (
                  <button
                    onClick={handleApplyToCode}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold transition-all shadow-xs cursor-pointer"
                  >
                    Terapkan Perubahan
                  </button>
                )}
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-200 max-h-[420px] leading-relaxed">
                <code>
                  {isRefactoring
                    ? '// Agent sedang menganalisis dan merefaktor kode...'
                    : refactoredCodeResult || '// Klik "Jalankan Agent" untuk memulai proses refactoring cerdas.'}
                </code>
              </pre>
            </div>
          </div>

          {explanationResult && (
            <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-900/40 space-y-1 text-xs font-mono">
              <span className="text-purple-300 font-bold block">Penjelasan Refactor:</span>
              <p className="text-zinc-300 leading-relaxed">{explanationResult}</p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-zinc-800 bg-[#0a0a10] flex items-center justify-between text-xs font-mono text-zinc-500">
          <div>Didukung oleh Gemini 3.5 Flash Lite & AI Suggestion Engine</div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
