import React, { useState } from 'react';
import { ModelConfig, CustomProviderConfig, EnvVar, ChatSession } from '../types';
import { Settings, X, Sliders, Key, Globe, Shield, Search, Cpu, Sparkles, Terminal, Archive, Download, Trash2, RefreshCw, HardDrive, Palette } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ModelConfig;
  onChangeConfig: (cfg: ModelConfig) => void;
  customConfig: CustomProviderConfig;
  onChangeCustomConfig: (cfg: CustomProviderConfig) => void;
  systemPrompt: string;
  onChangeSystemPrompt: (prompt: string) => void;
  llamacppUrl: string;
  onChangeLlamacppUrl: (url: string) => void;
  geminiApiKey: string;
  onChangeGeminiApiKey: (key: string) => void;
  geminiCustomModel: string;
  onChangeGeminiCustomModel: (model: string) => void;
  envVars: EnvVar[];
  onChangeEnvVars: (vars: EnvVar[]) => void;
  archivedSessions: ChatSession[];
  onArchiveOldSessions: (days: number) => number;
  onRestoreSession: (id: string) => void;
  onDeleteArchivedSession: (id: string) => void;
  onDownloadArchive: () => void;
  onPurgeArchive: () => void;
  workingDirectory: string;
  onChangeWorkingDirectory: (dir: string) => void;
  agenticThrottlingEnabled: boolean;
  onChangeAgenticThrottlingEnabled: (enabled: boolean) => void;
  predictiveBranchingEnabled?: boolean;
  onChangePredictiveBranchingEnabled?: (enabled: boolean) => void;
  heuristicTuning?: number;
  onChangeHeuristicTuning?: (val: number) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  customConfig,
  onChangeCustomConfig,
  systemPrompt,
  onChangeSystemPrompt,
  llamacppUrl,
  onChangeLlamacppUrl,
  geminiApiKey,
  onChangeGeminiApiKey,
  geminiCustomModel,
  onChangeGeminiCustomModel,
  envVars,
  onChangeEnvVars,
  archivedSessions,
  onArchiveOldSessions,
  onRestoreSession,
  onDeleteArchivedSession,
  onDownloadArchive,
  onPurgeArchive,
  workingDirectory,
  onChangeWorkingDirectory,
  agenticThrottlingEnabled,
  onChangeAgenticThrottlingEnabled,
  predictiveBranchingEnabled = false,
  onChangePredictiveBranchingEnabled,
  heuristicTuning = 50,
  onChangeHeuristicTuning,
}) => {
  const { currentTheme, setTheme, themes } = useTheme();
  const [activeTab, setActiveTab] = useState<'parameters' | 'custom-api' | 'vault' | 'storage' | 'appearance' | 'directory' | 'performance'>('parameters');
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [archiveDays, setArchiveDays] = useState(30);
  const [archiveSuccess, setArchiveSuccess] = useState<number | null>(null);
  const [testStatus, setTestStatus] = useState<{ loading: boolean; message: string; success: boolean | null }>({
    loading: false,
    message: '',
    success: null
  });

  const testGeminiConnection = async () => {
    setTestStatus({ loading: true, message: 'Menghubungkan ke Gemini...', success: null });
    try {
      const res = await fetch('/api/ai/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geminiApiKey })
      });
      const data = await res.json();
      if (data.success) {
        setTestStatus({ loading: false, message: data.message, success: true });
      } else {
        setTestStatus({ loading: false, message: data.error, success: false });
      }
    } catch (err: any) {
      setTestStatus({ loading: false, message: 'Gagal terhubung ke server.', success: false });
    }
  };

  if (!isOpen) return null;

  const addEnvVar = () => {
    if (newKey && newValue) {
      onChangeEnvVars([...envVars, { key: newKey, value: newValue }]);
      setNewKey('');
      setNewValue('');
    }
  };

  const removeEnvVar = (index: number) => {
    onChangeEnvVars(envVars.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 font-sans">
      <div className="w-full max-w-lg bg-[#0a0a0a] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800/60 bg-[#080808]">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-zinc-300" />
            <h3 className="font-semibold text-zinc-100 text-sm">Agent Configuration & API Endpoints</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-zinc-800/60 bg-[#080808] p-1.5 gap-1 font-mono text-xs">
          <button
            onClick={() => setActiveTab('parameters')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'parameters'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Model Parameters
          </button>
          <button
            onClick={() => setActiveTab('custom-api')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'custom-api'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Custom Endpoint & Keys
          </button>
          <button
            onClick={() => setActiveTab('vault')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'vault'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Environment Vault
          </button>
          <button
            onClick={() => setActiveTab('appearance')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'appearance'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Appearance
          </button>
          <button
            onClick={() => setActiveTab('storage')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'storage'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Session Archiver
          </button>
          <button
            onClick={() => setActiveTab('directory')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'directory'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Directory
          </button>
          <button
            onClick={() => setActiveTab('performance')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'performance'
                ? 'bg-zinc-200 text-black shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Performance
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs overflow-y-auto max-h-[70vh]">
          {activeTab === 'performance' ? (
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-indigo-400" />
                  Agentic Throttling & Performance
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Kontrol bagaimana task latar belakang agentic memengaruhi responsivitas antarmuka Anda.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between p-4 rounded-xl border transition-all cursor-pointer bg-zinc-900/40 border-zinc-800 hover:border-indigo-500/50"
                  onClick={() => onChangeAgenticThrottlingEnabled(!agenticThrottlingEnabled)}
                >
                  <div className="space-y-1 max-w-[80%]">
                    <div className="text-sm font-semibold text-zinc-100">
                      Enable Agentic Throttling
                    </div>
                    <div className="text-xs text-zinc-400 leading-relaxed">
                      Secara cerdas menghentikan sementara proses non-kritis (seperti *suggestion fetching*, *background scans*) saat Anda sedang mengetik. Prioritaskan *zero-latency UI responsiveness*.
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer mt-1">
                    <div className={`w-11 h-6 rounded-full transition-colors ${agenticThrottlingEnabled ? 'bg-indigo-600' : 'bg-zinc-700'}`}>
                      <div className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform ${agenticThrottlingEnabled ? 'translate-x-5' : ''}`} />
                    </div>
                  </div>
                </div>

                <div className="flex items-start justify-between p-4 rounded-xl border transition-all cursor-pointer bg-zinc-900/40 border-zinc-800 hover:border-indigo-500/50"
                  onClick={() => onChangePredictiveBranchingEnabled && onChangePredictiveBranchingEnabled(!predictiveBranchingEnabled)}
                >
                  <div className="space-y-1 max-w-[80%]">
                    <div className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Predictive Branching (Experimental)
                    </div>
                    <div className="text-xs text-zinc-400 leading-relaxed">
                      Secara otomatis menyarankan dan membuat *branch* baru saat AI mendeteksi perubahan arsitektur mayor (*major architectural refactor*), guna mempertahankan versi komponen asli secara utuh.
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer mt-1">
                    <div className={`w-11 h-6 rounded-full transition-colors ${predictiveBranchingEnabled ? 'bg-emerald-600' : 'bg-zinc-700'}`}>
                      <div className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform ${predictiveBranchingEnabled ? 'translate-x-5' : ''}`} />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-zinc-800/60 mt-6">
                  <h3 className="font-serif text-sm font-bold text-white mb-2">Maintenance</h3>
                  <button
                    onClick={() => {
                      const keysToRemove = Object.keys(localStorage).filter(key => 
                        key.startsWith('cache_') || 
                        key.startsWith('temp_') || 
                        key.startsWith('artifact_') ||
                        key === 'ai_suggestions'
                      );
                      keysToRemove.forEach(key => localStorage.removeItem(key));
                      alert(`Cleared ${keysToRemove.length} temporary cache items.`);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-700 hover:border-rose-500/50 hover:bg-rose-950/20 rounded-lg text-zinc-300 hover:text-rose-400 text-xs transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear Local Cache (Temporary Data)
                  </button>
                  <p className="text-[10px] text-zinc-500 mt-2 font-mono">
                    Menghapus data sementara (suggestions, artifacts) tanpa menyentuh arsip sesi utama.
                  </p>
                </div>
              </div>
            </div>
          ) : activeTab === 'directory' ? (
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-lg font-bold text-white">Konfigurasi Direktori Kerja (Working Directory)</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Tentukan jalur (path) direktori kerja proyek Anda secara spesifik. Anda bebas memilih direktori target untuk penyimpanan dan eksekusi kode sesuai kebutuhan Anda.
                </p>
              </div>

              <div className="space-y-3">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Jalur Direktori Kerja Aktif</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={workingDirectory}
                    onChange={(e) => onChangeWorkingDirectory(e.target.value)}
                    placeholder="/app/applet atau /home/user/project"
                    className="flex-1 p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    onClick={() => onChangeWorkingDirectory('/app/applet')}
                    className="px-4 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded-xl transition-all"
                  >
                    Reset Default
                  </button>
                </div>
                <p className="text-[10px] text-zinc-500 font-mono">
                  Contoh preset: <code className="text-indigo-400">/app/applet</code>, <code className="text-indigo-400">/app/applet/src</code>, atau jalur kustom pilihan Anda.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                <div className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Status Direktori Terpilih:
                </div>
                <div className="font-mono text-xs text-indigo-300 bg-black/40 p-2.5 rounded-lg border border-zinc-800/80">
                  {workingDirectory || '/app/applet'}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Seluruh operasi agen, file explorer, dan manajemen artefak kini terarah pada direktori aktif yang Anda tentukan di atas.
                </p>
              </div>
            </div>
          ) : activeTab === 'appearance' ? (
            <div className="space-y-6">
              <div className="space-y-4">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Workspace Themes</label>
                <div className="grid grid-cols-2 gap-3">
                  {themes.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setTheme(t)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        currentTheme.id === t.id 
                          ? 'bg-indigo-500/10 border-indigo-500/50' 
                          : 'bg-[#050505] border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.colors.accent }} />
                        <span className={`font-bold text-xs ${currentTheme.id === t.id ? 'text-indigo-300' : 'text-zinc-300'}`}>{t.name}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <div className="w-full h-8 rounded-md" style={{ backgroundColor: t.colors.background }} />
                        <div className="w-full h-8 rounded-md" style={{ backgroundColor: t.colors.terminalBg }} />
                        <div className="w-full h-8 rounded-md" style={{ backgroundColor: t.colors.accent }} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-800/60 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Custom CSS Variables</label>
                  <Palette className="w-3.5 h-3.5 text-zinc-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(currentTheme.colors).map(([key, value]) => (
                    <div key={key} className="space-y-1.5">
                      <label className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">{key.replace(/([A-Z])/g, ' $1')}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={value}
                          onChange={(e) => {
                            setTheme({
                              ...currentTheme,
                              id: 'custom',
                              name: 'Custom Theme',
                              colors: { ...currentTheme.colors, [key]: e.target.value },
                              isCustom: true
                            });
                          }}
                          className="w-8 h-8 rounded border border-zinc-800 bg-transparent cursor-pointer"
                        />
                        <input
                          type="text"
                          value={value}
                          onChange={(e) => {
                            setTheme({
                              ...currentTheme,
                              id: 'custom',
                              name: 'Custom Theme',
                              colors: { ...currentTheme.colors, [key]: e.target.value },
                              isCustom: true
                            });
                          }}
                          className="flex-1 p-2 bg-[#050505] border border-zinc-800 rounded-lg text-[10px] font-mono text-zinc-300 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : activeTab === 'parameters' ? (
            <div className="space-y-4">
              {/* System Prompt */}
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">System Instructions</label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => onChangeSystemPrompt(e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 font-mono"
                />
              </div>

              {/* Agentic Heuristic Presets Selector */}
              <div className="p-4 rounded-xl bg-[#050505] border border-indigo-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-zinc-100 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      <span>Agentic Heuristic Presets</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 font-mono">
                      Simultaneously adjusts refactoring aggressiveness, context relevance simulation, and security scan frequencies.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <button
                    onClick={() => {
                      if (onChangeHeuristicTuning) onChangeHeuristicTuning(30);
                    }}
                    className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-indigo-500/50 text-left space-y-1 transition-all cursor-pointer group"
                  >
                    <div className="font-bold text-indigo-300 flex items-center justify-between">
                      <span>Research Focused</span>
                      <Search className="w-3.5 h-3.5 text-indigo-400 group-hover:scale-110 transition-transform" />
                    </div>
                    <p className="text-[10px] text-zinc-400 font-sans leading-tight">
                      Maximizes RAG depth & web grounding; gentle refactoring.
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      if (onChangeHeuristicTuning) onChangeHeuristicTuning(75);
                    }}
                    className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-amber-500/50 text-left space-y-1 transition-all cursor-pointer group"
                  >
                    <div className="font-bold text-amber-300 flex items-center justify-between">
                      <span>Code Performance</span>
                      <Cpu className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                    </div>
                    <p className="text-[10px] text-zinc-400 font-sans leading-tight">
                      Boosts aggressiveness & AST diffing; prunes stale context.
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      if (onChangeHeuristicTuning) onChangeHeuristicTuning(90);
                    }}
                    className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-emerald-500/50 text-left space-y-1 transition-all cursor-pointer group"
                  >
                    <div className="font-bold text-emerald-300 flex items-center justify-between">
                      <span>Security Hardening</span>
                      <Shield className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                    </div>
                    <p className="text-[10px] text-zinc-400 font-sans leading-tight">
                      Frequent zero-trust import vulnerability scans.
                    </p>
                  </button>
                </div>
              </div>

              {/* Temperature */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-zinc-300 font-mono text-xs">
                  <span>TEMPERATURE</span>
                  <span className="font-mono text-indigo-400 font-bold">{config.temperature}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={config.temperature}
                  onChange={(e) =>
                    onChangeConfig({ ...config, temperature: parseFloat(e.target.value) })
                  }
                  className="w-full accent-zinc-200 bg-zinc-800 h-1.5 rounded-lg cursor-pointer"
                />
              </div>

              {/* Search Grounding */}
              <div className="p-4 rounded-xl bg-[#050505] border border-zinc-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-medium text-zinc-200 flex items-center gap-2">
                    <Search className="w-4 h-4 text-cyan-400" />
                    <span>Google Search Grounding</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 font-mono">Allow Gemini to execute live real-time web grounding queries</p>
                </div>
                <input
                  type="checkbox"
                  checked={config.googleSearch}
                  onChange={(e) => onChangeConfig({ ...config, googleSearch: e.target.checked })}
                  className="w-4 h-4 accent-zinc-200 rounded cursor-pointer"
                />
              </div>
            </div>
          ) : activeTab === 'vault' ? (
            <div className="space-y-4">
              <div className="text-[11px] text-zinc-500 font-mono">
                Store sensitive environment variables for agent execution.
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Key (e.g. OPENAI_API_KEY)"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="w-full p-2 bg-[#050505] border border-zinc-800 rounded-lg text-xs text-zinc-100"
                />
                <input
                  type="password"
                  placeholder="Value"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="w-full p-2 bg-[#050505] border border-zinc-800 rounded-lg text-xs text-zinc-100"
                />
                <button
                  onClick={addEnvVar}
                  className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold"
                >
                  Add Variable
                </button>
              </div>
              <div className="space-y-2">
                {envVars.map((v, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                    <span className="text-xs font-mono text-zinc-300">{v.key}</span>
                    <button onClick={() => removeEnvVar(i)} className="text-zinc-500 hover:text-rose-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'storage' ? (
            <div className="space-y-6">
              {/* Cold Storage Header */}
              <div className="flex items-center justify-between p-4 bg-[#050505] border border-zinc-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-lg">
                    <HardDrive className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-zinc-100">Cold Storage</h4>
                    <p className="text-[10px] text-zinc-500 font-mono">{archivedSessions.length} archived sessions found</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={onDownloadArchive}
                    disabled={archivedSessions.length === 0}
                    className="p-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-zinc-300 transition-colors"
                    title="Download JSON Backup"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onPurgeArchive}
                    disabled={archivedSessions.length === 0}
                    className="p-2 bg-rose-950/30 hover:bg-rose-900/50 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-rose-400 transition-colors border border-rose-500/20"
                    title="Purge Cold Storage"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Archive Trigger */}
              <div className="space-y-3 p-4 bg-zinc-900/50 border border-zinc-800/50 rounded-xl">
                <div className="flex items-center gap-2 text-amber-400">
                  <Archive className="w-4 h-4" />
                  <span className="font-mono text-[10px] uppercase tracking-wider font-bold">Optimization Engine</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Move sessions that haven't been updated in over <span className="text-zinc-100 font-bold">{archiveDays} days</span> to cold storage to keep the primary UI responsive.
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1"
                    max="90"
                    value={archiveDays}
                    onChange={(e) => setArchiveDays(parseInt(e.target.value))}
                    className="flex-1 accent-amber-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
                  />
                  <button
                    onClick={() => {
                      const count = onArchiveOldSessions(archiveDays);
                      setArchiveSuccess(count);
                      setTimeout(() => setArchiveSuccess(null), 3000);
                    }}
                    className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-bold uppercase rounded-lg transition-all"
                  >
                    Archive Now
                  </button>
                </div>
                {archiveSuccess !== null && (
                  <div className="text-center text-[10px] text-emerald-400 font-mono animate-in slide-in-from-bottom-1">
                    {archiveSuccess > 0 ? `Successfully archived ${archiveSuccess} sessions.` : 'No sessions match criteria.'}
                  </div>
                )}
              </div>

              {/* Archived Session List */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 px-1">
                  Archived Logs
                </div>
                <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                  {archivedSessions.length === 0 ? (
                    <div className="text-center py-8 text-zinc-600 font-mono italic text-[11px] border border-dashed border-zinc-800 rounded-xl">
                      Cold storage is empty
                    </div>
                  ) : (
                    archivedSessions.sort((a, b) => b.updatedAt - a.updatedAt).map((sess) => (
                      <div key={sess.id} className="group p-3 bg-zinc-950 border border-zinc-800 rounded-xl hover:border-zinc-600 transition-all flex items-center justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-medium text-zinc-200 truncate">{sess.title}</div>
                          <div className="text-[9px] text-zinc-500 font-mono">
                            {new Date(sess.updatedAt).toLocaleDateString()} • {sess.messages.length} messages
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => onRestoreSession(sess.id)}
                            className="p-1.5 hover:bg-zinc-800 rounded-lg text-emerald-400"
                            title="Restore to Primary"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteArchivedSession(sess.id)}
                            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-rose-400"
                            title="Delete Permanently"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-[11px] leading-relaxed font-mono">
                Configuration below applies to <strong>OpenAI</strong>, <strong>Claude</strong>, or any <strong>Custom OpenAI-Compatible Endpoint</strong>.
              </div>

              {/* Custom Base URL */}
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Custom API Base URL</span>
                </label>
                <input
                  type="text"
                  value={customConfig.baseUrl}
                  onChange={(e) =>
                    onChangeCustomConfig({ ...customConfig, baseUrl: e.target.value })
                  }
                  placeholder="https://api.openai.com/v1"
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 font-mono"
                />
              </div>

              {/* Custom API Key */}
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span>Custom API Key / Secret Token</span>
                </label>
                <input
                  type="password"
                  value={customConfig.apiKey}
                  onChange={(e) =>
                    onChangeCustomConfig({ ...customConfig, apiKey: e.target.value })
                  }
                  placeholder="sk-..."
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 font-mono"
                />
              </div>

              {/* Llama.cpp Local Server URL */}
              <div className="space-y-1.5 pt-3 border-t border-zinc-800/60">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-amber-400" />
                  <span>Llama.cpp API URL & Port</span>
                </label>
                <input
                  type="text"
                  value={llamacppUrl}
                  onChange={(e) => onChangeLlamacppUrl(e.target.value)}
                  placeholder="http://localhost:8080"
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 font-mono"
                />
                <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
                  Tentukan alamat host dan port custom server Llama.cpp Anda secara fleksibel (misal: <code className="text-zinc-400">http://localhost:8080</code>, <code className="text-zinc-400">http://127.0.0.1:5000</code>, atau domain internal lainnya).
                </p>
              </div>

              {/* Custom Gemini API Key Form */}
              <div className="space-y-1.5 pt-3 border-t border-zinc-800/60">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Google Gemini Custom API Key</span>
                </label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => {
                    onChangeGeminiApiKey(e.target.value);
                    setTestStatus({ loading: false, message: '', success: null });
                  }}
                  placeholder="AIzaSy... (kosongkan untuk menggunakan API Key bawaan)"
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-zinc-500 font-mono leading-relaxed max-w-[70%]">
                    Kosongkan kolom ini jika Anda ingin kembali menggunakan API Key bawaan sistem yang aman secara otomatis.
                  </p>
                  <button
                    onClick={testGeminiConnection}
                    disabled={testStatus.loading}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all border ${
                      testStatus.success === true ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/5' :
                      testStatus.success === false ? 'border-rose-500/50 text-rose-400 bg-rose-500/5' :
                      'border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {testStatus.loading ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      'TEST CONNECTION'
                    )}
                  </button>
                </div>
                {testStatus.message && (
                  <div className={`p-2 rounded-lg text-[10px] font-mono border animate-in slide-in-from-top-1 ${
                    testStatus.success ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/5 border-rose-500/20 text-rose-400'
                  }`}>
                    {testStatus.success ? '✅ ' : '❌ '} {testStatus.message}
                  </div>
                )}
              </div>

              {/* Custom Gemini Model ID Form */}
              <div className="space-y-1.5 pt-3 border-t border-zinc-800/60">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Google Gemini Custom Model ID</span>
                </label>
                <input
                  type="text"
                  value={geminiCustomModel}
                  onChange={(e) => onChangeGeminiCustomModel(e.target.value)}
                  placeholder="e.g. gemini-3.7-flash, gemini-3.1-pro-preview"
                  className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
                <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
                  Kosongkan kolom ini untuk menggunakan model preset standar. Jika diisi, model custom ini akan otomatis ditambahkan ke daftar pilihan model Gemini Anda.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800/60 bg-[#080808] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-200 hover:bg-white text-black font-mono uppercase tracking-wider text-xs font-bold rounded-lg transition-all shadow-md"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
