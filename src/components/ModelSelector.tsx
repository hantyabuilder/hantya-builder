import React, { useState } from 'react';
import { AIProvider } from '../types';
import { AVAILABLE_MODELS } from '../data/presets';
import { Sparkles, Cpu, Bot, Zap, Globe, ChevronDown, Check } from 'lucide-react';

interface ModelSelectorProps {
  currentProvider: AIProvider;
  currentModel: string;
  onSelect: (provider: AIProvider, model: string) => void;
  llamacppOnline?: boolean;
  llamacppUrl?: string;
  geminiCustomModel?: string;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  currentProvider,
  currentModel,
  onSelect,
  llamacppOnline = false,
  llamacppUrl = 'http://localhost:8080',
  geminiCustomModel = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AIProvider>(currentProvider);

  const getProviderIcon = (provider: AIProvider) => {
    switch (provider) {
      case 'gemini':
        return <Sparkles className="w-4 h-4 text-cyan-400" />;
      case 'llamacpp':
        return <Cpu className={`w-4 h-4 ${llamacppOnline ? 'text-emerald-400' : 'text-amber-400'}`} />;
      case 'openai':
        return <Zap className="w-4 h-4 text-emerald-400" />;
      case 'anthropic':
        return <Bot className="w-4 h-4 text-orange-400" />;
      case 'custom':
        return <Globe className="w-4 h-4 text-indigo-400" />;
    }
  };

  const getProviderLabel = (provider: AIProvider) => {
    switch (provider) {
      case 'gemini':
        return 'Google Gemini';
      case 'llamacpp':
        return `Llama.cpp Local ${llamacppOnline ? '(Connected)' : '(Setup)'}`;
      case 'openai':
        return 'OpenAI';
      case 'anthropic':
        return 'Anthropic';
      case 'custom':
        return 'Custom API';
    }
  };

  let modelsList = AVAILABLE_MODELS[activeTab] || [];
  if (activeTab === 'gemini' && geminiCustomModel) {
    const exists = modelsList.some((m) => m.id === geminiCustomModel);
    if (!exists) {
      modelsList = [
        { id: geminiCustomModel, name: `Custom: ${geminiCustomModel}`, badge: 'Custom' },
        ...modelsList,
      ];
    }
  }

  let currentProviderModels = AVAILABLE_MODELS[currentProvider] || [];
  if (currentProvider === 'gemini' && geminiCustomModel) {
    const exists = currentProviderModels.some((m) => m.id === geminiCustomModel);
    if (!exists) {
      currentProviderModels = [
        { id: geminiCustomModel, name: `Custom: ${geminiCustomModel}`, badge: 'Custom' },
        ...currentProviderModels,
      ];
    }
  }

  const selectedModelObj = (currentProviderModels || []).find((m) => m.id === currentModel);

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-200 transition-all shadow-sm"
      >
        {getProviderIcon(currentProvider)}
        <span className="truncate max-w-[150px] sm:max-w-[200px]">
          {selectedModelObj ? selectedModelObj.name : currentModel}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-80 rounded-xl bg-[#0a0a0a] border border-zinc-800 shadow-2xl z-50 overflow-hidden text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-100">
            {/* Provider Tabs Header */}
            <div className="flex border-b border-zinc-800 bg-[#080808] p-1.5 gap-1 overflow-x-auto scrollbar-none font-mono">
              {(['gemini', 'llamacpp', 'openai', 'anthropic', 'custom'] as AIProvider[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setActiveTab(p)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold tracking-wider transition-all uppercase whitespace-nowrap ${
                    activeTab === p
                      ? 'bg-zinc-200 text-black shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  {getProviderIcon(p)}
                  <span>{p === 'llamacpp' ? 'Llama.cpp' : p}</span>
                </button>
              ))}
            </div>

            {/* Models Selection Body */}
            <div className="p-2 space-y-1 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800">
              <div className="px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 flex justify-between items-center">
                <span>Model {getProviderLabel(activeTab)}</span>
                {activeTab === 'llamacpp' && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] ${llamacppOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {llamacppOnline ? 'Online' : 'Setup Needed'}
                  </span>
                )}
              </div>

              {modelsList.map((m) => {
                const isSelected = currentProvider === activeTab && currentModel === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      onSelect(activeTab, m.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-all border ${
                      isSelected
                        ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                        : 'border-transparent hover:bg-zinc-900 text-zinc-300'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="font-medium text-zinc-100 flex items-center gap-1.5">
                        {m.name}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">{m.id}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-zinc-900 text-zinc-400 border border-zinc-800">
                        {m.badge}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer Notice */}
            <div className="p-2.5 bg-[#080808] border-t border-zinc-800 text-[10px] font-mono text-zinc-500 flex justify-between items-center">
              {activeTab === 'gemini' && <span>Powered by Google GenAI Server</span>}
              {activeTab === 'llamacpp' && <span>Host: {llamacppUrl}</span>}
              {activeTab === 'openai' && <span>Requires OpenAI API Key</span>}
              {activeTab === 'anthropic' && <span>Claude API Compatible</span>}
              {activeTab === 'custom' && <span>Custom OpenAI Format</span>}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
