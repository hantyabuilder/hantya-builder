import React, { useState } from 'react';
import {
  X,
  Package,
  FileCode,
  FileJson,
  Settings,
  Download,
  CheckCircle2,
  Box,
  Zap,
  Archive,
  RefreshCw,
  FileText
} from 'lucide-react';

interface AssetBundlerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FileItem {
  id: string;
  name: string;
  path: string;
  type: 'typescript' | 'css' | 'html' | 'json';
  size: string;
}

const MOCK_FILES: FileItem[] = [
  { id: 'f1', name: 'index.html', path: '/index.html', type: 'html', size: '1.2 KB' },
  { id: 'f2', name: 'main.tsx', path: '/src/main.tsx', type: 'typescript', size: '450 B' },
  { id: 'f3', name: 'App.tsx', path: '/src/App.tsx', type: 'typescript', size: '8.4 KB' },
  { id: 'f4', name: 'styles.css', path: '/src/index.css', type: 'css', size: '2.1 KB' },
  { id: 'f5', name: 'utils.ts', path: '/src/lib/utils.ts', type: 'typescript', size: '1.1 KB' },
  { id: 'f6', name: 'package.json', path: '/package.json', type: 'json', size: '800 B' },
];

export const AssetBundlerModal: React.FC<AssetBundlerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(
    new Set(MOCK_FILES.map((f) => f.id))
  );
  const [config, setConfig] = useState({
    minifyJs: true,
    minifyCss: true,
    sourceMaps: false,
    treeshaking: true,
  });

  const [isBundling, setIsBundling] = useState(false);
  const [bundleResult, setBundleResult] = useState<{
    size: string;
    fileCount: number;
    compressionRatio: string;
  } | null>(null);

  const handleToggleFile = (id: string) => {
    const next = new Set(selectedFiles);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedFiles(next);
  };

  const handleSelectAll = () => {
    if (selectedFiles.size === MOCK_FILES.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(MOCK_FILES.map((f) => f.id)));
    }
  };

  const handleStartBundling = () => {
    if (selectedFiles.size === 0) return;
    setIsBundling(true);
    setBundleResult(null);

    // Simulate build process
    setTimeout(() => {
      setIsBundling(false);
      setBundleResult({
        size: config.minifyJs ? '3.4 KB' : '14.2 KB',
        fileCount: selectedFiles.size,
        compressionRatio: config.minifyJs ? '76%' : '12%',
      });
    }, 2000);
  };

  const handleDownload = () => {
    // In a real app, this would trigger a download of the generated zip/bundle
    alert('Downloading production_bundle.zip...');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-zinc-800/80 rounded-2xl w-full max-w-4xl h-[80vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 shadow-inner">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Asset Bundler & Minifier
                <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/50 font-mono text-[10px] uppercase">
                  Production Build
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Stage artifacts, configure output, and generate a downloadable production package.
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

        {/* Body */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left: File Selection */}
          <div className="w-1/2 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col shrink-0">
            <div className="p-4 border-b border-zinc-800/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-200 font-mono uppercase tracking-wider flex items-center gap-2">
                <Archive className="w-4 h-4 text-emerald-500" />
                Staged Artifacts
              </h3>
              <button
                onClick={handleSelectAll}
                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-mono uppercase tracking-wider px-2 py-1 bg-emerald-950/30 rounded border border-emerald-900/50"
              >
                {selectedFiles.size === MOCK_FILES.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
              {MOCK_FILES.map((file) => {
                const isSelected = selectedFiles.has(file.id);
                return (
                  <div
                    key={file.id}
                    onClick={() => handleToggleFile(file.id)}
                    className={`flex items-center gap-3 p-3 mx-2 my-1 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/20 border-emerald-800/50'
                        : 'bg-zinc-900/40 border-zinc-800/50 hover:bg-zinc-900/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-center shrink-0">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                        isSelected ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-600'
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                      </div>
                    </div>
                    <div className={`p-1.5 rounded-lg shrink-0 ${isSelected ? 'bg-emerald-900/50 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      {file.type === 'typescript' ? <FileCode className="w-3.5 h-3.5" /> : 
                       file.type === 'json' ? <FileJson className="w-3.5 h-3.5" /> : 
                       <FileText className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-mono truncate ${isSelected ? 'text-zinc-200' : 'text-zinc-400'}`}>
                        {file.path}
                      </p>
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                      {file.size}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Build Configuration & Action */}
          <div className="w-1/2 flex flex-col bg-[#060609]">
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              
              <div>
                <h3 className="text-xs font-bold text-zinc-200 font-mono uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-emerald-500" />
                  Build Configuration
                </h3>
                
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 cursor-pointer hover:bg-zinc-900/80 transition-colors">
                    <div className="space-y-0.5">
                      <div className="text-sm text-zinc-200 font-medium">Minify JavaScript</div>
                      <div className="text-xs text-zinc-500 font-mono">Compress and obfuscate JS files</div>
                    </div>
                    <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${config.minifyJs ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                         onClick={() => setConfig(p => ({ ...p, minifyJs: !p.minifyJs }))}>
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${config.minifyJs ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 cursor-pointer hover:bg-zinc-900/80 transition-colors">
                    <div className="space-y-0.5">
                      <div className="text-sm text-zinc-200 font-medium">Minify CSS</div>
                      <div className="text-xs text-zinc-500 font-mono">Optimize styles and remove unused rules</div>
                    </div>
                    <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${config.minifyCss ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                         onClick={() => setConfig(p => ({ ...p, minifyCss: !p.minifyCss }))}>
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${config.minifyCss ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 cursor-pointer hover:bg-zinc-900/80 transition-colors">
                    <div className="space-y-0.5">
                      <div className="text-sm text-zinc-200 font-medium">Generate Source Maps</div>
                      <div className="text-xs text-zinc-500 font-mono">Include .map files for debugging</div>
                    </div>
                    <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${config.sourceMaps ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                         onClick={() => setConfig(p => ({ ...p, sourceMaps: !p.sourceMaps }))}>
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${config.sourceMaps ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </label>
                  
                  <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 cursor-pointer hover:bg-zinc-900/80 transition-colors">
                    <div className="space-y-0.5">
                      <div className="text-sm text-zinc-200 font-medium">Tree Shaking</div>
                      <div className="text-xs text-zinc-500 font-mono">Remove dead code from bundle</div>
                    </div>
                    <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${config.treeshaking ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                         onClick={() => setConfig(p => ({ ...p, treeshaking: !p.treeshaking }))}>
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${config.treeshaking ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </label>
                </div>
              </div>

              {/* Build Output / Status */}
              <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-5 relative overflow-hidden">
                {isBundling && (
                  <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                    <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin mb-3" />
                    <span className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-widest">
                      Compiling Bundle...
                    </span>
                  </div>
                )}
                
                {bundleResult ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-950/80 border border-emerald-800/50 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-400">Build Successful</h4>
                        <p className="text-xs text-zinc-400 font-mono">production_bundle.zip is ready.</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-3 text-center">
                        <div className="text-xs text-zinc-500 font-mono mb-1">Total Size</div>
                        <div className="text-sm font-bold text-zinc-200">{bundleResult.size}</div>
                      </div>
                      <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-3 text-center">
                        <div className="text-xs text-zinc-500 font-mono mb-1">Files</div>
                        <div className="text-sm font-bold text-zinc-200">{bundleResult.fileCount}</div>
                      </div>
                      <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-3 text-center">
                        <div className="text-xs text-zinc-500 font-mono mb-1">Compression</div>
                        <div className="text-sm font-bold text-emerald-400">-{bundleResult.compressionRatio}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Box className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
                    <p className="text-xs text-zinc-500 font-mono">
                      Ready to bundle {selectedFiles.size} selected artifact(s).
                    </p>
                  </div>
                )}
              </div>

            </div>

            {/* Footer Action */}
            <div className="p-5 border-t border-zinc-800/80 bg-zinc-950/40 shrink-0">
              {bundleResult ? (
                <button
                  onClick={handleDownload}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download production_bundle.zip</span>
                </button>
              ) : (
                <button
                  onClick={handleStartBundling}
                  disabled={selectedFiles.size === 0 || isBundling}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>Merge to Main & Generate Bundle</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
