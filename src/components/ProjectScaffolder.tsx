import React, { useState, useEffect } from 'react';
import { FolderPlus, CheckCircle2, AlertCircle, Loader2, HardDrive } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const ProjectScaffolder: React.FC<{
  onSelectProject?: (name: string) => void;
  selectedProject?: string;
}> = ({ onSelectProject, selectedProject }) => {
  const [projectName, setProjectName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [existingProjects, setExistingProjects] = useState<string[]>([]);

  const TEMPLATES = [
    { id: 'nextjs', name: 'Next.js App Router', icon: '⚛️', desc: 'React + TypeScript + Next.js 13+' },
    { id: 'golang_gin', name: 'Golang Gin API', icon: '🐹', desc: 'Go Web Framework + REST API' },
    { id: 'cpp_cmake', name: 'C++ Desktop App', icon: '⚙️', desc: 'Modern C++17 + CMake' },
    { id: 'react_vite', name: 'React + Vite', icon: '⚡', desc: 'Ultra-fast React frontend' }
  ];

  const fetchExistingProjects = async () => {
    try {
      const res = await fetch('/api/stdio/list-projects');
      const data = await res.json();
      if (data.success) setExistingProjects(data.projects);
    } catch (err) {
      console.error('Failed to load projects');
    }
  };

  useEffect(() => {
    fetchExistingProjects();
  }, []);

  const handleScaffold = async () => {
    if (!projectName.trim()) return;
    
    setStatus('loading');
    try {
      const res = await fetch('/api/project/scaffold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          projectName, 
          template: selectedTemplate 
        })
      });
      
      const data = await res.json();
      if (data.success) {
        setStatus('success');
        setMessage(`Project created at: ${data.path}`);
        setProjectName('');
        setSelectedTemplate(null);
        fetchExistingProjects();
        if (onSelectProject) {
          const safeName = projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
          onSelectProject(safeName);
        }
      } else {
        setStatus('error');
        setMessage(data.error || 'Failed to create project');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Network error during scaffolding');
    }
  };

  return (
    <div className="bg-[#080808] border border-zinc-800 rounded-xl p-6 space-y-6 max-w-md mx-auto shadow-2xl overflow-y-auto max-h-[500px] custom-scrollbar">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-lg">
            <HardDrive className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-zinc-100 font-bold tracking-tight">Disk Scaffolder</h2>
            <p className="text-[10px] text-zinc-500 font-mono uppercase">Directory Persistence</p>
          </div>
        </div>
        <button 
          onClick={fetchExistingProjects}
          className="p-1.5 text-zinc-500 hover:text-zinc-300 transition-colors"
          title="Refresh List"
        >
          <Loader2 className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="space-y-4">
        {/* Template Library */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Template Library</label>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedTemplate(selectedTemplate === t.id ? null : t.id)}
                className={`p-3 rounded-lg border text-left transition-all group ${
                  selectedTemplate === t.id 
                    ? 'bg-indigo-500/10 border-indigo-500/50' 
                    : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm">{t.icon}</span>
                  <span className={`text-[10px] font-bold tracking-tight ${selectedTemplate === t.id ? 'text-indigo-300' : 'text-zinc-300'}`}>
                    {t.name}
                  </span>
                </div>
                <p className="text-[8px] text-zinc-500 leading-tight truncate">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Project List */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Existing Projects</label>
          <div className="grid grid-cols-1 gap-1.5 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
            {existingProjects.length === 0 ? (
              <div className="text-[10px] text-zinc-700 italic p-2 border border-dashed border-zinc-900 rounded">No projects found in /projects</div>
            ) : (
              existingProjects.map(p => (
                <div 
                  key={p} 
                  className={`flex items-center gap-2 p-2 bg-zinc-900/50 border rounded text-[10px] group transition-all ${
                    selectedProject === p ? 'border-indigo-500 text-indigo-300' : 'border-zinc-800 text-zinc-400'
                  }`}
                >
                  <FolderPlus className={`w-3 h-3 ${selectedProject === p ? 'text-indigo-400' : 'text-indigo-500/50'}`} />
                  <span className="flex-1 font-mono uppercase tracking-tighter truncate">{p}</span>
                  {onSelectProject && (
                    <button
                      onClick={() => onSelectProject(p)}
                      className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-tighter transition-all ${
                        selectedProject === p 
                          ? 'bg-indigo-600 text-white' 
                          : 'bg-zinc-800 text-zinc-500 hover:text-white hover:bg-zinc-700'
                      }`}
                    >
                      {selectedProject === p ? 'ACTIVE' : 'SELECT'}
                    </button>
                  )}
                  <div className={`w-1.5 h-1.5 rounded-full ${selectedProject === p ? 'bg-indigo-400' : 'bg-emerald-500/50'}`} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">New Project Name</label>
          <div className="relative">
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. ecommerce-backend"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-zinc-200 text-sm focus:border-indigo-500/50 outline-none transition-all placeholder:text-zinc-700"
            />
          </div>
        </div>

        <button
          onClick={handleScaffold}
          disabled={status === 'loading' || !projectName.trim()}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/10"
        >
          {status === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FolderPlus className="w-4 h-4" />
          )}
          {status === 'loading' ? 'PROVISIONING...' : 'INITIALIZE FOLDER'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {status !== 'idle' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-3 rounded-lg border text-[11px] font-mono flex items-start gap-3 ${
              status === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
              status === 'error' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' :
              'bg-zinc-900 border-zinc-800 text-zinc-400'
            }`}
          >
            {status === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span className="break-all">{message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pt-4 border-t border-zinc-900">
        <div className="flex items-center justify-between text-[9px] text-zinc-600 font-mono">
          <span>FS_TYPE: EXT4/EPHEMERAL</span>
          <span>MOUNT: /projects</span>
        </div>
      </div>
    </div>
  );
};
