import React, { useState, useEffect } from 'react';
import { LlamaCppStatus } from '../types';
import { Cpu, CheckCircle2, AlertTriangle, RefreshCw, Terminal, Copy, Check, ExternalLink, X, BookOpen, Layers, Shield, Sparkles, Code, Activity } from 'lucide-react';
import { LlamaDiagnosticMonitor } from './LlamaDiagnosticMonitor';
import { AgenticOrchestrationDashboard } from './AgenticOrchestrationDashboard';

interface LlamaCppModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: LlamaCppStatus;
  onTestConnection: (baseUrl: string) => Promise<void>;
  onSelectModel: (modelName: string) => void;
  sessionTitle?: string;
}

export const LlamaCppModal: React.FC<LlamaCppModalProps> = ({
  isOpen,
  onClose,
  status,
  onTestConnection,
  onSelectModel,
  sessionTitle,
}) => {
  const [urlInput, setUrlInput] = useState(status.baseUrl || 'http://localhost:8080');
  const [testing, setTesting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'monitor' | 'agentStack' | 'orchestration'>('monitor');

  useEffect(() => {
    if (isOpen) {
      setUrlInput(status.baseUrl || 'http://localhost:8080');
    }
  }, [isOpen, status.baseUrl]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    await onTestConnection(urlInput);
    setTesting(false);
  };

  const handleSaveOnly = () => {
    onTestConnection(urlInput); // Updates parent state & saves to localStorage instantly
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(label);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const commandRun = './llama-server -m models/llama-3-8b-instruct.Q4_K_M.gguf -c 4096 --port 8080 --host 0.0.0.0';
  const commandSimple = 'llama-server -m your_model.gguf --port 8080';
  const commandHelp = 'llama-server --help';
  const commandQwen = 'llama-server --model qwen2.5-coder-7b-instruct.gguf --ctx-size 32768 --port 8080 --cors';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 font-sans">
      <div className="w-full max-w-3xl bg-[#0a0a0a] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800/60 bg-[#080808]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100 text-sm">Llama.cpp Local Server Settings</h3>
              <p className="text-xs text-zinc-400">Connect to your local llama.cpp server with custom port and zero-knowledge data privacy</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-800/60 bg-[#080808] px-5 gap-1 shrink-0 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('monitor')}
            className={`py-3 px-4 text-xs font-mono uppercase tracking-wider border-b-2 font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'monitor'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Diagnostics & Inference</span>
          </button>
          <button
            onClick={() => setActiveTab('agentStack')}
            className={`py-3 px-4 text-xs font-mono uppercase tracking-wider border-b-2 font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'agentStack'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Local Agent Stack (Antigravity-level)</span>
          </button>
          <button
            onClick={() => setActiveTab('orchestration')}
            className={`py-3 px-4 text-xs font-mono uppercase tracking-wider border-b-2 font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'orchestration'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
            <span>Agentic Orchestration</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {activeTab === 'monitor' && (
            <>
              {/* Host Input & Test */}
              <div className="space-y-2">
                <label className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Llama.cpp Server Base URL</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="http://localhost:8080"
                    className="flex-1 px-3 py-2 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveOnly}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold uppercase tracking-wider rounded-xl text-xs transition-all shadow-md"
                      title="Simpan URL tanpa menunggu tes koneksi selesai"
                    >
                      {saveSuccess ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>{saveSuccess ? 'Saved!' : 'Save URL'}</span>
                    </button>
                    <button
                      onClick={handleTest}
                      disabled={testing}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-zinc-200 hover:bg-white text-black font-bold uppercase tracking-wider rounded-xl text-xs transition-all shadow-md disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                      <span>{testing ? 'Testing...' : 'Test Connection'}</span>
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 font-mono">
                  * Bebas menggunakan port atau domain apa saja (contoh: http://localhost:8080, http://127.0.0.1:5000, http://llama.local). Sistem akan menyimpannya secara otomatis ke penyimpanan lokal browser Anda.
                </p>
              </div>

              {/* Status Banner */}
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  status.online
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                {status.online ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-semibold text-sm">
                    {status.online ? 'Connected to Local Llama.cpp Server' : 'Unable to reach Llama.cpp host'}
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-300 font-mono">
                    {status.online
                      ? `Active connection verified on ${status.baseUrl}. Server is ready for local inference.`
                      : status.error || 'Ensure your Llama.cpp server is running and accessible (check --host and port config).'}
                  </p>
                </div>
              </div>

              {/* Diagnostic Monitor Panel */}
              <LlamaDiagnosticMonitor online={status.online} baseUrl={status.baseUrl || urlInput} />

              {/* Installed Models List */}
              {status.online && status.models.length > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-zinc-300 font-medium">
                    <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider">Loaded Models / Slots:</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{status.models.length} Active</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {status.models.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          onSelectModel(m.id);
                          onClose();
                        }}
                        className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/40 border border-zinc-800 hover:border-amber-500/50 hover:bg-zinc-900 text-left transition-all group"
                      >
                        <div className="truncate">
                          <div className="font-mono text-xs text-zinc-200 truncate group-hover:text-amber-300">
                            {m.id}
                          </div>
                          <div className="text-[10px] text-zinc-500 font-mono">
                            {m.owned_by || 'llama.cpp'}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 group-hover:bg-zinc-200 group-hover:text-black transition-colors uppercase">
                          Select
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Guide to setup Llama.cpp */}
              <div className="p-4 bg-[#050505] border border-zinc-800 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-zinc-300">
                  <Terminal className="w-4 h-4 text-amber-400" />
                  <span>Llama.cpp Server Startup Guide:</span>
                </div>

                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Jalankan Llama.cpp server di localhost Anda dengan perintah berikut. Pastikan bind host diset ke <code className="text-zinc-200 font-mono">0.0.0.0</code> agar dapat diakses dari kontainer development browser ini:
                </p>

                <div className="space-y-2 text-xs">
                  {/* Command 1: Full Server Launch */}
                  <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800 flex items-center justify-between font-mono text-[11px] text-zinc-300">
                    <span className="truncate">{commandRun}</span>
                    <button
                      onClick={() => copyToClipboard(commandRun, 'run')}
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                      title="Copy Command"
                    >
                      {copiedCmd === 'run' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Command 2: Simple Server */}
                  <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800 flex items-center justify-between font-mono text-[11px] text-zinc-300">
                    <span className="truncate">{commandSimple}</span>
                    <button
                      onClick={() => copyToClipboard(commandSimple, 'simple')}
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                      title="Copy Command"
                    >
                      {copiedCmd === 'simple' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Command 3: Help */}
                  <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800 flex items-center justify-between font-mono text-[11px] text-zinc-300">
                    <span className="truncate">{commandHelp}</span>
                    <button
                      onClick={() => copyToClipboard(commandHelp, 'help')}
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                      title="Copy Command"
                    >
                      {copiedCmd === 'help' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-[11px] font-mono">
                  <a
                    href="https://github.com/ggerganov/llama.cpp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>Kunjungi GitHub Llama.cpp</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </>
          )}

          {activeTab === 'agentStack' && (
            <div className="space-y-6 font-sans">
              {/* Top Intro Banner */}
              <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-300 text-xs">
                <div className="flex items-center gap-2 font-semibold text-zinc-100 mb-1">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span>Membangun Agen AI Lokal Setingkat Google Antigravity</span>
                </div>
                <p className="leading-relaxed text-zinc-300 text-[11px]">
                  llama.cpp sendiri hanyalah sebuah mesin inferensi (text generator). Agar bisa memiliki kemampuan agentic (bisa melakukan coding, merencanakan sub-tugas, eksekusi sandbox, dan self-correcting debugging), Anda perlu merakit <strong>Local Agent Stack</strong> di bawah ini.
                </p>
              </div>

              {/* 5 Stack Components Grid */}
              <div className="space-y-4">
                {/* 1. Model Spesialis Coding */}
                <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-amber-400 font-mono text-[10px] font-bold">01</div>
                      <h4 className="font-semibold text-xs text-zinc-200">Model Spesialis Coding & Agentic (GGUF)</h4>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">Crucial</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Gunakan model dengan kemampuan memanggil alat (Function Calling) yang kuat dan Context Window besar (32k–64k token) agar bisa menganalisis kode yang panjang.
                  </p>
                  <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80 space-y-2">
                    <div className="text-[11px] font-medium text-zinc-300">Rekomendasi Utama:</div>
                    <ul className="list-disc pl-4 text-[11px] text-zinc-400 space-y-1">
                      <li><strong>Qwen-2.5-Coder-7B-Instruct</strong> atau <strong>14B</strong> (Sangat responsif & akurat)</li>
                      <li><strong>DeepSeek-Coder-V2-Lite-Instruct</strong> (Mendukung context window raksasa)</li>
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Perintah Start Server Optimal (Aktifkan CORS):</div>
                    <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-850 flex items-center justify-between font-mono text-[11px] text-zinc-300">
                      <span className="truncate">{commandQwen}</span>
                      <button
                        onClick={() => copyToClipboard(commandQwen, 'qwen')}
                        className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors shrink-0 ml-2"
                        title="Salin Perintah"
                      >
                        {copiedCmd === 'qwen' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[9px] text-zinc-500 font-mono italic">
                      * Flag `--cors` sangat wajib dinyalakan agar browser Anda diizinkan untuk menghubungkan server lokal langsung ke antarmuka web.
                    </p>
                  </div>
                </div>

                {/* 2. Orchestration Layer */}
                <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-amber-400 font-mono text-[10px] font-bold">02</div>
                      <h4 className="font-semibold text-xs text-zinc-200">Orchestration Layer (Otak Perencana)</h4>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">Framework</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Meniru kemampuan Antigravity dalam memecah chat menjadi puluhan sub-tugas dan melakukan perbaikan otomatis (looping) jika eksekusi kode mengalami error.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80">
                      <div className="font-semibold text-zinc-300 flex items-center gap-1.5 mb-1">
                        <Layers className="w-3.5 h-3.5 text-amber-400" />
                        <span>LangGraph (Python/JS)</span>
                      </div>
                      <p className="text-zinc-400 text-[10px] leading-relaxed">
                        Sangat krusial untuk membuat alur kerja memutar (cyclic graph) yang memungkinkan agen melakukan debug otomatis berulang kali sampai berhasil.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80">
                      <div className="font-semibold text-zinc-300 flex items-center gap-1.5 mb-1">
                        <Code className="w-3.5 h-3.5 text-amber-400" />
                        <span>llama-cpp-agent</span>
                      </div>
                      <p className="text-zinc-400 text-[10px] leading-relaxed">
                        Framework Python ringan yang didesain khusus untuk llama.cpp untuk mempermudah function calling, chat templates, dan penanganan status server.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Eksekusi Alat & Terminal */}
                <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-amber-400 font-mono text-[10px] font-bold">03</div>
                      <h4 className="font-semibold text-xs text-zinc-200">Eksekusi Alat & Terminal (MCP / Custom Tools)</h4>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">Tools</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Membekali agen lokal Anda dengan "tangan digital" untuk memanipulasi file, menjelajah web, atau menguji script secara otonom.
                  </p>
                  <ul className="list-disc pl-4 text-[11px] text-zinc-400 space-y-1">
                    <li>
                      <strong>Model Context Protocol (MCP):</strong> Jalankan server MCP lokal (seperti filesystem, GitHub, atau web search) agar agen memiliki protokol standar dalam mengakses resource PC Anda.
                    </li>
                    <li>
                      <strong>Guided Sampling (GBNF Grammar):</strong> Manfaatkan fitur GBNF Grammar bawaan llama.cpp. Ini akan memaksa model lokal mengeluarkan format JSON terstruktur yang 100% valid saat memanggil tools, sehingga mencegah crash akibat salah format output.
                    </li>
                  </ul>
                </div>

                {/* 4. Sandbox Aman */}
                <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 bg-rose-500/10 border border-rose-500/20 rounded text-rose-400 font-mono text-[10px] font-bold">04</div>
                      <h4 className="font-semibold text-xs text-zinc-200">Sandbox Aman (Safety Environment)</h4>
                    </div>
                    <span className="text-[10px] font-mono text-rose-400 font-bold uppercase tracking-wide">Penting!</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Demi keamanan, <strong>jangan biarkan agen lokal Anda mengeksekusi terminal mentah langsung di sistem operasi utama Anda</strong>.
                  </p>
                  <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg text-[11px] text-zinc-300 leading-relaxed">
                    Gunakan kontainer <strong>Docker</strong> atau sandbox terisolasi seperti <strong>gVisor/WASM</strong> sebagai lingkungan tempat agen menulis, menguji, dan mengeksekusi kodenya. Hal ini mencegah script berbahaya merusak file pribadi Anda secara tidak sengaja.
                  </div>
                </div>

                {/* 5. Antarmuka / Coding Harness */}
                <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-amber-400 font-mono text-[10px] font-bold">05</div>
                      <h4 className="font-semibold text-xs text-zinc-200">Antarmuka / Coding Harness (VS Code & OS Tools)</h4>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">Interface</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Jika Anda tidak ingin membangun UI sendiri dari nol, Anda bisa mengintegrasikan server llama.cpp lokal Anda ke aplikasi coding otonom yang sudah matang:
                  </p>
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80 text-[11px]">
                      <span className="font-semibold text-zinc-300">Continue.dev atau Aide (VS Code Extension):</span>
                      <p className="text-zinc-400 text-[10px] mt-0.5">
                        Dapat dipasang langsung di VS Code Anda. Konfigurasikan ke host llama.cpp lokal Anda agar asisten bisa membaca dan menulis file di seluruh workspace proyek aktif Anda secara cerdas.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80 text-[11px]">
                      <span className="font-semibold text-zinc-300">OpenCode / PI Agent (Open Source Framework):</span>
                      <p className="text-zinc-400 text-[10px] mt-0.5">
                        Alat coding otonom gratis khusus yang siap dipasangkan langsung dengan llama.cpp untuk menyelesaikan tugas rekayasa perangkat lunak secara otomatis melalui loop otonom.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orchestration' && (
            <AgenticOrchestrationDashboard 
              online={status.online} 
              baseUrl={status.baseUrl || urlInput} 
              sessionTitle={sessionTitle}
            />
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800/60 bg-[#080808] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono uppercase tracking-wider rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
