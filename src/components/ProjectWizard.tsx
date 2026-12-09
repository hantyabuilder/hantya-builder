import React, { useState } from 'react';
import { 
  Plus, 
  X, 
  Layout, 
  Server, 
  Code2, 
  CheckCircle2, 
  ArrowRight,
  Boxes,
  Sparkles,
  Zap,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileSystemOrchestrator } from '../lib/FileSystemOrchestrator';

interface ProjectWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated: (projectName: string) => void;
}

const STACKS = [
  { 
    id: 'react', 
    name: 'React + Vite', 
    icon: Layout, 
    color: 'text-cyan-400', 
    bg: 'bg-cyan-500/10',
    description: 'Modern SPA with TypeScript and HMR' 
  },
  { 
    id: 'nodejs', 
    name: 'Node.js ESM', 
    icon: Server, 
    color: 'text-emerald-400', 
    bg: 'bg-emerald-500/10',
    description: 'Fast backend with native ES Modules' 
  },
  { 
    id: 'go', 
    name: 'Go Binary', 
    icon: Code2, 
    color: 'text-blue-400', 
    bg: 'bg-blue-500/10',
    description: 'High-performance compiled services' 
  }
];

export const ProjectWizard: React.FC<ProjectWizardProps> = ({ isOpen, onClose, onProjectCreated }) => {
  const [step, setStep] = useState(1);
  const [projectName, setProjectName] = useState('');
  const [selectedStack, setSelectedStack] = useState('');
  const [includeBoilerplate, setIncludeBoilerplate] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!projectName || !selectedStack) return;
    setIsCreating(true);
    
    const result = await FileSystemOrchestrator.scaffold(projectName, selectedStack, includeBoilerplate);
    
    if (result) {
      onProjectCreated(result);
      onClose();
    }
    setIsCreating(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-100">Project Wizard</h3>
                <p className="text-xs text-zinc-500">Scaffold your next masterpiece</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-zinc-900 rounded-xl transition-colors">
              <X className="w-5 h-5 text-zinc-500" />
            </button>
          </div>

          <div className="space-y-8">
            {/* Step 1: Name & Stack */}
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Project Identifier</label>
                <input 
                  type="text"
                  placeholder="e.g. quantum-dashboard"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 text-zinc-100 placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all"
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Select Architecture</label>
                <div className="grid grid-cols-1 gap-3">
                  {STACKS.map(stack => (
                    <button
                      key={stack.id}
                      onClick={() => setSelectedStack(stack.id)}
                      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left group ${
                        selectedStack === stack.id 
                          ? 'bg-zinc-900 border-indigo-500/50 shadow-lg shadow-indigo-500/5' 
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${stack.bg}`}>
                        <stack.icon className={`w-6 h-6 ${stack.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-zinc-200">{stack.name}</div>
                        <div className="text-[11px] text-zinc-500">{stack.description}</div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                        selectedStack === stack.id ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-zinc-800 text-transparent'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center justify-between p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <Boxes className="w-5 h-5 text-zinc-500" />
                <div>
                  <div className="text-xs font-bold text-zinc-300">Starter Boilerplate</div>
                  <div className="text-[10px] text-zinc-600">Include standard project structure</div>
                </div>
              </div>
              <button 
                onClick={() => setIncludeBoilerplate(!includeBoilerplate)}
                className={`w-12 h-6 rounded-full transition-all relative ${
                  includeBoilerplate ? 'bg-indigo-600' : 'bg-zinc-800'
                }`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  includeBoilerplate ? 'left-7' : 'left-1'
                }`} />
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 bg-zinc-900/30 border-t border-zinc-800 flex items-center justify-between">
          <div className="text-[10px] text-zinc-500 font-mono">
            {selectedStack && projectName && (
              <span className="flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-amber-500" />
                Scaffolding: projects/{projectName.toLowerCase().replace(/\s+/g, '_')}
              </span>
            )}
          </div>
          <button
            onClick={handleCreate}
            disabled={!projectName || !selectedStack || isCreating}
            className={`flex items-center gap-2 px-8 py-3 rounded-2xl text-[11px] font-bold uppercase tracking-widest transition-all ${
              !projectName || !selectedStack || isCreating
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-500/20'
            }`}
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Initializing...
              </>
            ) : (
              <>
                Construct Project
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
