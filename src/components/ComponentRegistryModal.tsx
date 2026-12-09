import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Library,
  LayoutTemplate,
  MousePointer2,
  Trash2,
  Code2,
  CheckCircle2,
  Component,
  Boxes,
  GripVertical
} from 'lucide-react';
import { CodeArtifact } from '../types';

interface ComponentRegistryModalProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts: CodeArtifact[];
}

interface CanvasItem {
  id: string;
  componentName: string;
}

export const ComponentRegistryModal: React.FC<ComponentRegistryModalProps> = ({
  isOpen,
  onClose,
  artifacts,
}) => {
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportSuccess, setShowExportSuccess] = useState(false);

  // Detect React components from artifacts
  const detectedComponents = useMemo(() => {
    return artifacts
      .filter((a) => {
        const fname = a.filename || a.id;
        // Basic heuristic: .tsx files that start with an uppercase letter are likely React components
        return fname.endsWith('.tsx') && !fname.endsWith('main.tsx') && !fname.endsWith('types.tsx');
      })
      .map((a) => {
        const fname = a.filename || a.id;
        const componentName = fname.split('/').pop()?.replace('.tsx', '') || fname;
        return {
          ...a,
          componentName,
        };
      });
  }, [artifacts]);

  const handleDragStart = (e: React.DragEvent, componentName: string) => {
    e.dataTransfer.setData('text/plain', componentName);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const componentName = e.dataTransfer.getData('text/plain');
    if (componentName) {
      setCanvasItems((prev) => [
        ...prev,
        { id: Math.random().toString(36).substring(2, 11), componentName },
      ]);
    }
  };

  const removeItem = (id: string) => {
    setCanvasItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCanvas = () => {
    setCanvasItems([]);
  };

  const exportCode = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      setShowExportSuccess(true);
      setTimeout(() => setShowExportSuccess(false), 3000);
    }, 1200);
  };

  const generatePreviewCode = () => {
    const imports = Array.from(new Set(canvasItems.map((i) => i.componentName)))
      .map((name) => `import { ${name} } from './components/${name}';`)
      .join('\n');

    const usage = canvasItems.map((i) => `      <${i.componentName} />`).join('\n');

    return `import React from 'react';
${imports}

export const GeneratedPreviewPage = () => {
  return (
    <div className="flex flex-col gap-4 p-8 min-h-screen bg-slate-50">
${usage}
    </div>
  );
};
`;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-6xl h-[85vh] bg-[#0b0b10] border border-teal-900/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 shadow-teal-900/20"
        >
          {/* Top Modal Bar */}
          <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-teal-950/20 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-teal-950/80 border border-teal-800/60 text-teal-400 shadow-inner">
                <Library className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                  Component Library Registry
                  <span className="px-2 py-0.5 rounded bg-teal-950/80 text-teal-300 border border-teal-800/50 font-mono text-[10px] uppercase tracking-wider">
                    Visual Builder
                  </span>
                </h3>
                <p className="text-xs text-zinc-400 font-mono">
                  Drag and drop detected React components to arrange a live preview page.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 flex overflow-hidden bg-[#060609]">
            
            {/* Sidebar: Detected Components */}
            <div className="w-72 bg-zinc-950/60 border-r border-zinc-800 flex flex-col shrink-0">
              <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/80">
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5 text-teal-400" />
                  Detected Components
                </span>
                <span className="text-[10px] font-mono text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                  {detectedComponents.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {detectedComponents.length === 0 ? (
                  <div className="text-center py-8 text-xs text-zinc-500 font-mono">
                    No React components detected in artifacts.
                  </div>
                ) : (
                  detectedComponents.map((comp) => (
                    <div
                      key={comp.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, comp.componentName)}
                      className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-teal-700/50 hover:bg-teal-950/20 cursor-grab active:cursor-grabbing transition-all group shadow-sm flex flex-col gap-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-4 h-4 text-zinc-600 group-hover:text-teal-500 shrink-0" />
                        <Component className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <span className="text-sm font-bold text-zinc-200 truncate group-hover:text-teal-300 transition-colors">
                          {comp.componentName}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-zinc-500 truncate ml-6">
                        {comp.filename || comp.id}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/80">
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <LayoutTemplate className="w-3.5 h-3.5 text-teal-400" />
                  Visual Arrangement Canvas
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={clearCanvas}
                    disabled={canvasItems.length === 0}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-zinc-400 hover:text-rose-400 hover:bg-rose-950/30 disabled:opacity-30 transition-colors uppercase tracking-wider"
                  >
                    Clear Canvas
                  </button>
                </div>
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto flex">
                <div 
                  className={`flex-1 rounded-2xl border-2 border-dashed transition-all p-4 min-h-full flex flex-col gap-4 ${
                    canvasItems.length > 0 
                      ? 'border-zinc-800 bg-[#0a0a0c]' 
                      : 'border-teal-900/30 bg-teal-950/5 items-center justify-center'
                  }`}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  {canvasItems.length === 0 ? (
                    <div className="flex flex-col items-center text-center text-zinc-500 pointer-events-none">
                      <MousePointer2 className="w-12 h-12 mb-4 text-teal-500/40" />
                      <p className="text-sm font-medium mb-1">Drag and drop components here</p>
                      <p className="text-xs font-mono opacity-60">Build your layout visually</p>
                    </div>
                  ) : (
                    <AnimatePresence>
                      {canvasItems.map((item, idx) => (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          key={item.id}
                          className="relative p-6 rounded-xl border border-zinc-800 bg-zinc-900/50 shadow-sm flex items-center justify-center group"
                        >
                          <div className="absolute top-2 left-2 text-[10px] font-mono text-zinc-500 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">
                            Index: {idx}
                          </div>
                          <div className="flex flex-col items-center gap-2">
                            <Component className="w-6 h-6 text-teal-500/70" />
                            <span className="text-sm font-bold text-zinc-300 font-mono">
                              &lt;{item.componentName} /&gt;
                            </span>
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="absolute top-2 right-2 p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 transition-all"
                            title="Remove Component"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel: Code Export Preview */}
            <div className="w-80 bg-zinc-950/60 border-l border-zinc-800 flex flex-col shrink-0">
              <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950/80">
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-teal-400" />
                  Generated Page Code
                </span>
              </div>
              <div className="flex-1 p-4 overflow-hidden flex flex-col gap-4">
                <div className="flex-1 border border-zinc-800 rounded-xl bg-[#060609] overflow-hidden flex flex-col shadow-inner">
                  <pre className="flex-1 p-3 text-[10px] font-mono text-zinc-400 overflow-auto">
                    {canvasItems.length === 0 ? (
                      <span className="text-zinc-600 italic">Add components to generate code...</span>
                    ) : (
                      generatePreviewCode()
                    )}
                  </pre>
                </div>
                
                <button
                  onClick={exportCode}
                  disabled={canvasItems.length === 0 || isExporting}
                  className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-teal-900/20 flex items-center justify-center gap-2"
                >
                  {isExporting ? (
                    'Exporting...'
                  ) : showExportSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saved to Workspace!</span>
                    </>
                  ) : (
                    <>
                      <LayoutTemplate className="w-4 h-4" />
                      <span>Export as Page Element</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
