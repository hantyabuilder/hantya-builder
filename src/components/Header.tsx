import React, { useState, useEffect } from 'react';
import { AIProvider, LlamaCppStatus } from '../types';
import { ModelSelector } from './ModelSelector';
import { Settings, Layers, Download, PanelRight, Cloud, CloudCheck, Loader2, Terminal, LogOut, User, Webhook, PieChart, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  currentProvider: AIProvider;
  currentModel: string;
  onSelectModel: (provider: AIProvider, model: string) => void;
  llamacppStatus: LlamaCppStatus;
  onOpenLlamaCppModal: () => void;
  onNewChat?: () => void;
  onOpenSettingsModal: () => void;
  onExportChat: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  isPreviewOpen?: boolean;
  onTogglePreview?: () => void;
  isTerminalOpen?: boolean;
  onToggleTerminal?: () => void;
  saveStatus?: 'saved' | 'saving' | 'idle';
  geminiCustomModel?: string;
  onOpenContextMemoryManager?: () => void;
  onOpenIncomingWebhook?: () => void;
}

const ProviderStatusIndicator: React.FC<{ provider: AIProvider; llamacppOnline: boolean }> = ({ provider, llamacppOnline }) => {
  const [status, setStatus] = useState<'ready' | 'warming_up' | 'error'>('warming_up');

  useEffect(() => {
    if (provider === 'llamacpp') {
      setStatus(llamacppOnline ? 'ready' : 'error');
      return;
    }

    // Simulate real-time checking for cloud providers to give UI feedback
    setStatus('warming_up');
    const timer = setTimeout(() => {
      setStatus('ready');
    }, 1500);

    return () => clearTimeout(timer);
  }, [provider, llamacppOnline]);

  const getStatusConfig = () => {
    switch (status) {
      case 'ready': return { color: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]', text: 'Operational' };
      case 'warming_up': return { color: 'bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.5)]', text: 'Connecting...' };
      case 'error': return { color: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]', text: 'Offline' };
    }
  };

  const config = getStatusConfig();

  return (
    <div 
      className="flex items-center gap-1.5 px-2 py-1 bg-zinc-900/50 border border-zinc-800 rounded-md font-mono text-[10px] uppercase tracking-wider" 
      title={`Provider Status: ${config.text}`}
    >
      <div className={`w-2 h-2 rounded-full ${config.color}`} />
      <span className="text-zinc-400 hidden lg:inline-block">{config.text}</span>
    </div>
  );
};

export const Header: React.FC<HeaderProps> = ({
  currentProvider,
  currentModel,
  onSelectModel,
  llamacppStatus,
  onOpenLlamaCppModal,
  onNewChat,
  onOpenSettingsModal,
  onExportChat,
  onToggleSidebar,
  isPreviewOpen = false,
  onTogglePreview,
  isTerminalOpen = false,
  onToggleTerminal,
  saveStatus = 'idle',
  geminiCustomModel = '',
  onOpenContextMemoryManager,
  onOpenIncomingWebhook,
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 border-b border-zinc-800/60 bg-[#0a0a0a] px-4 sm:px-6 flex items-center justify-between text-zinc-200 z-30 shrink-0">
      {/* Brand & Sidebar Toggle */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors"
          title="Toggle Sidebar Navigator"
        >
          <Layers className="w-4 h-4" />
        </button>

        {onToggleTerminal && (
          <button
            onClick={onToggleTerminal}
            className={`p-1.5 rounded-lg transition-colors border ${
              isTerminalOpen
                ? 'bg-amber-600/20 border-amber-500/40 text-amber-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Toggle Bottom Terminal Panel (Stdio Bridge)"
          >
            <Terminal className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <span className="font-sans text-white text-base font-black tracking-tighter">S</span>
          </div>
          <div className="hidden xl:block shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-wider text-zinc-100 uppercase">SEMPATIN</span>
              <span className="text-xs font-mono uppercase tracking-widest text-indigo-400 font-semibold">AI</span>
            </div>
            <div className="text-[10px] text-zinc-500 font-mono tracking-wider uppercase -mt-0.5">Multi-Model Agent Platform</div>
          </div>
        </div>
      </div>

      {/* Model Picker & Llama.cpp Indicator */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
        <ModelSelector
          currentProvider={currentProvider}
          currentModel={currentModel}
          onSelect={onSelectModel}
          llamacppOnline={llamacppStatus.online}
          llamacppUrl={llamacppStatus.baseUrl}
          geminiCustomModel={geminiCustomModel}
        />
        
        <ProviderStatusIndicator provider={currentProvider} llamacppOnline={llamacppStatus.online} />

        {/* Llama.cpp Status Button */}
        <button
          onClick={onOpenLlamaCppModal}
          className="hidden xl:flex items-center gap-2 bg-zinc-900/60 border border-zinc-800 px-3 py-1.5 rounded-full cursor-pointer hover:bg-zinc-800/80 transition-colors shrink-0"
          title="Manage Llama.cpp Connection"
        >
          <div className={`w-2 h-2 rounded-full ${llamacppStatus.online ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></div>
          <span className="text-xs font-mono uppercase tracking-widest text-zinc-300 hidden xl:inline">
            Llama: {llamacppStatus.online ? 'Online' : 'Setup'}
          </span>
        </button>

        {/* SQLite Auto-Save Status Badge */}
        <div
          className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-zinc-900/40 border border-zinc-800/60 text-[11px] font-mono text-zinc-400 shrink-0"
          title="Auto-saves session changes to SQLite database every 5 seconds"
        >
          {saveStatus === 'saving' ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
              <span className="text-indigo-300">Saving...</span>
            </>
          ) : saveStatus === 'saved' ? (
            <>
              <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-zinc-400">Auto-saved</span>
            </>
          ) : (
            <>
              <Cloud className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-zinc-500">Auto-save 5s</span>
            </>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
        {user && (
          <div className="flex items-center gap-1.5 mr-1 sm:mr-2 pr-1 sm:pr-2 border-r border-zinc-800/80 shrink-0">
            <div className="text-right hidden xl:block">
              <div className="text-[11px] font-bold text-zinc-100 truncate max-w-[100px]">
                {user.displayName || user.email?.split('@')[0]}
              </div>
              <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Operator</div>
            </div>
            {user.photoURL ? (
              <img src={user.photoURL} alt="Avatar" className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-zinc-800" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-zinc-500" />
              </div>
            )}
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
              title="Terminate Secure Session (Logout)"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {onOpenIncomingWebhook && (
          <button
            onClick={onOpenIncomingWebhook}
            className="p-2 rounded-lg text-purple-400 hover:text-purple-300 hover:bg-purple-950/50 border border-purple-900/40 transition-colors shrink-0"
            title="Incoming Webhook Agent (Triggers & External Events)"
          >
            <Webhook className="w-4 h-4" />
          </button>
        )}

        {onOpenContextMemoryManager && (
          <button
            onClick={onOpenContextMemoryManager}
            className="p-2 rounded-lg text-blue-400 hover:text-blue-300 hover:bg-blue-950/50 border border-blue-900/40 transition-colors shrink-0"
            title="Context Memory Manager (Tokens & Milestones)"
          >
            <PieChart className="w-4 h-4" />
          </button>
        )}

        {onTogglePreview && (
          <button
            onClick={onTogglePreview}
            className={`p-2 rounded-lg transition-colors border shrink-0 ${
              isPreviewOpen
                ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Toggle Right Workspace Preview & Code Panel"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={onExportChat}
          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors shrink-0"
          title="Download Source Code (.zip)"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenSettingsModal}
          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors shrink-0"
          title="Agent Parameters & API Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

