import React, { useState } from 'react';
import { Search, Globe, Compass, ExternalLink, CheckCircle2, Loader2, Sparkles, X, FileText, Copy, ArrowRight, ShieldCheck } from 'lucide-react';
import Markdown from 'react-markdown';
import { DeepResearchReport, GroundingSource } from '../types';

interface DeepResearchAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInjectToChat?: (content: string, groundingSources: GroundingSource[]) => void;
  geminiApiKey?: string;
}

const SAMPLE_TOPICS = [
  'Benchmark Performa Gemini 3.7 Flash vs Claude 3.5 Sonnet 2026',
  'Best Practices Arsitektur Micro-frontends dengan Vite & Module Federation',
  'Implementasi OAuth 2.0 PKCE & Session Security pada Aplikasi Fullstack',
  'Strategi Optimasi Query PostgreSQL vs Firestore untuk Skala 1J+ Users',
];

export const DeepResearchAgentModal: React.FC<DeepResearchAgentModalProps> = ({
  isOpen,
  onClose,
  onInjectToChat,
  geminiApiKey,
}) => {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentReport, setCurrentReport] = useState<DeepResearchReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleStartResearch = async (selectedTopic?: string) => {
    const researchTopic = selectedTopic || topic;
    if (!researchTopic.trim()) return;

    setIsLoading(true);
    setError(null);
    setCurrentReport(null);
    setActiveStep(1);

    try {
      const response = await fetch('/api/ai/deep-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: researchTopic,
          depth: 'deep',
          geminiApiKey,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Terjadi kesalahan saat menjalankan Deep Research.');
      }

      setCurrentReport(data.report);
      setActiveStep(3);
    } catch (err: any) {
      setError(err.message || 'Gagal terhubung ke Deep Research Agent.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyReport = () => {
    if (!currentReport) return;
    navigator.clipboard.writeText(currentReport.reportContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInject = () => {
    if (!currentReport || !onInjectToChat) return;
    onInjectToChat(currentReport.reportContent, currentReport.sources);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Compass className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-100">Antigravity Deep Research Agent</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800">
                  Google Search Grounding Live
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Agen otonom yang memindai web, memverifikasi fakta secara real-time, dan menyusun laporan berbasis data teruji.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Query Input Box */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
            <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
              Topik / Pertanyaan Riset Mendalam
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleStartResearch()}
                  placeholder="Contoh: Perbandingan performa Next.js vs Vite React SPA untuk skala enterprise..."
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                  disabled={isLoading}
                />
              </div>
              <button
                onClick={() => handleStartResearch()}
                disabled={isLoading || !topic.trim()}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition-all flex items-center gap-2 shrink-0 shadow-lg shadow-indigo-600/20"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mereset Web...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Mulai Deep Research</span>
                  </>
                )}
              </button>
            </div>

            {/* Sample Topics */}
            <div className="mt-3">
              <p className="text-[11px] text-slate-500 mb-1.5">Rekomendasi Topik Riset:</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_TOPICS.map((t, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setTopic(t);
                      handleStartResearch(t);
                    }}
                    disabled={isLoading}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-300 transition-all text-left truncate max-w-xs"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
              <X className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Progress Indicators */}
          {isLoading && (
            <div className="bg-slate-950 border border-indigo-900/50 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-indigo-400">
                <span className="flex items-center gap-2">
                  <Compass className="w-4 h-4 animate-spin text-indigo-400" />
                  AGENCY PROGRESS: Menjalankan Google Search Grounded Agent...
                </span>
                <span>Proses Multistep</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className={`p-3 rounded-lg border transition-all ${activeStep >= 1 ? 'bg-indigo-950/40 border-indigo-700 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    {activeStep > 1 ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />}
                    <span>1. Plan & Query Expansion</span>
                  </div>
                  <p className="text-[11px] opacity-80">Menganalisis topik & membuat 3 kueri penelusuran fakta spesifik.</p>
                </div>

                <div className={`p-3 rounded-lg border transition-all ${activeStep >= 2 ? 'bg-indigo-950/40 border-indigo-700 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    {activeStep > 2 ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Globe className="w-4 h-4 animate-pulse text-cyan-400" />}
                    <span>2. Web Search Grounding</span>
                  </div>
                  <p className="text-[11px] opacity-80">Menghubungkan indeks Google Search live & memverifikasi rujukan web.</p>
                </div>

                <div className={`p-3 rounded-lg border transition-all ${activeStep >= 3 ? 'bg-indigo-950/40 border-indigo-700 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>3. Report Synthesis</span>
                  </div>
                  <p className="text-[11px] opacity-80">Mengompilasi temuan ke laporan riset komprehensif.</p>
                </div>
              </div>
            </div>
          )}

          {/* Generated Research Report Display */}
          {currentReport && (
            <div className="space-y-6">
              {/* Summary Bar & Sources */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-semibold text-slate-200">Hasil Riset Terverifikasi Grounding</span>
                  </div>
                  <p className="text-xs text-slate-400">{currentReport.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopyReport}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all flex items-center gap-1.5 border border-slate-700"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Tersalin!' : 'Salin Markdown'}</span>
                  </button>

                  {onInjectToChat && (
                    <button
                      onClick={handleInject}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>Kirim ke Workspace Chat</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Verified Sources Pill List */}
              {currentReport.sources.length > 0 && (
                <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-2.5">
                    <Globe className="w-3.5 h-3.5" />
                    <span>SUMBER FAKTA WEB GROUNDED ({currentReport.sources.length}):</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentReport.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-800/50 text-cyan-300 text-xs flex items-center gap-1.5 transition-all truncate max-w-xs"
                      >
                        <span className="font-mono text-[10px] text-cyan-500">[{idx + 1}]</span>
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Main Report Markdown Output */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-slate-200 prose prose-invert prose-sm max-w-none">
                <Markdown>{currentReport.reportContent}</Markdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
