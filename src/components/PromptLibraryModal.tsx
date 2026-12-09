import React, { useState, useMemo } from 'react';
import { PromptTemplate } from '../types';
import {
  BookOpen,
  Search,
  Plus,
  X,
  Copy,
  Check,
  Trash2,
  Edit2,
  Sparkles,
  CheckCircle2,
  Tag,
  Code2,
  PenTool,
  Cpu,
  Database,
  Globe,
  FileText,
  BarChart3,
  Bookmark,
  Share2,
} from 'lucide-react';

interface PromptLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompts: PromptTemplate[];
  onApplyPrompt: (prompt: PromptTemplate, useSamplePrompt?: boolean) => void;
  onSavePrompt: (prompt: PromptTemplate) => void;
  onDeletePrompt: (promptId: string) => void;
}

export const PromptLibraryModal: React.FC<PromptLibraryModalProps> = ({
  isOpen,
  onClose,
  prompts,
  onApplyPrompt,
  onSavePrompt,
  onDeletePrompt,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<string | null>(null);

  // Form mode for creating / editing custom prompts
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);

  const [formTitle, setFormTitle] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('coding');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formSystemPrompt, setFormSystemPrompt] = useState<string>('');
  const [formSamplePrompt, setFormSamplePrompt] = useState<string>('');
  const [formTags, setFormTags] = useState<string>('');

  const categories = useMemo(() => {
    return [
      { id: 'all', label: 'All Library Prompts' },
      { id: 'coding', label: 'Coding & Arch' },
      { id: 'design', label: 'UI/UX & Design' },
      { id: 'refactoring', label: 'Audit & Refactor' },
      { id: 'database', label: 'SQL & DB' },
      { id: 'indonesian', label: 'Bahasa Indonesia' },
      { id: 'writing', label: 'Tech Writing' },
      { id: 'data', label: 'Data Science' },
      { id: 'custom', label: 'Saved Custom' },
    ];
  }, []);

  const filteredPrompts = useMemo(() => {
    return prompts.filter((p) => {
      const matchesCategory =
        selectedCategory === 'all'
          ? true
          : selectedCategory === 'custom'
          ? p.isCustom
          : p.category.toLowerCase() === selectedCategory.toLowerCase();

      const query = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.systemPrompt.toLowerCase().includes(query) ||
        (p.tags && p.tags.some((t) => t.toLowerCase().includes(query)));

      return matchesCategory && matchesQuery;
    });
  }, [prompts, selectedCategory, searchQuery]);

  const handleCopy = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleApply = (prompt: PromptTemplate, useSample: boolean = false) => {
    onApplyPrompt(prompt, useSample);
    setAppliedId(prompt.id);
    setTimeout(() => {
      setAppliedId(null);
      onClose();
    }, 600);
  };

  const handleOpenCreateForm = () => {
    setEditingPromptId(null);
    setFormTitle('');
    setFormCategory('coding');
    setFormDescription('');
    setFormSystemPrompt('');
    setFormSamplePrompt('');
    setFormTags('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (prompt: PromptTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPromptId(prompt.id);
    setFormTitle(prompt.title);
    setFormCategory(prompt.category);
    setFormDescription(prompt.description);
    setFormSystemPrompt(prompt.systemPrompt);
    setFormSamplePrompt(prompt.samplePrompt || '');
    setFormTags((prompt.tags || []).join(', '));
    setIsFormOpen(true);
  };

  const handleSaveFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formSystemPrompt.trim()) return;

    const tagsArray = formTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const newPrompt: PromptTemplate = {
      id: editingPromptId || `custom_${Date.now()}`,
      title: formTitle.trim(),
      category: formCategory,
      description: formDescription.trim() || 'Custom user prompt persona',
      systemPrompt: formSystemPrompt.trim(),
      samplePrompt: formSamplePrompt.trim(),
      tags: tagsArray.length > 0 ? tagsArray : ['Custom'],
      isCustom: true,
      createdAt: Date.now(),
    };

    onSavePrompt(newPrompt);
    setIsFormOpen(false);
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'coding':
        return <Code2 className="w-4 h-4 text-indigo-400" />;
      case 'design':
        return <PenTool className="w-4 h-4 text-emerald-400" />;
      case 'refactoring':
        return <Cpu className="w-4 h-4 text-amber-400" />;
      case 'database':
        return <Database className="w-4 h-4 text-cyan-400" />;
      case 'indonesian':
        return <Globe className="w-4 h-4 text-rose-400" />;
      case 'writing':
        return <FileText className="w-4 h-4 text-violet-400" />;
      case 'data':
        return <BarChart3 className="w-4 h-4 text-blue-400" />;
      default:
        return <Bookmark className="w-4 h-4 text-indigo-400" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0a0a0c] border border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-zinc-200 font-sans">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800/80 bg-[#0d0d10] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-zinc-100 flex items-center gap-2">
                <span>Prompt Library & Agent Personas</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {prompts.length} Saved
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                Pilih atau simpan instruksi sistem dan persona agen AI yang siap dipakai kapan saja.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isFormOpen && (
              <button
                onClick={handleOpenCreateForm}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>New Prompt</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors"
              title="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Content */}
        {isFormOpen ? (
          /* FORM VIEW FOR CREATING / EDITING PROMPT */
          <form onSubmit={handleSaveFormSubmit} className="p-6 overflow-y-auto space-y-4 font-sans text-xs flex-1">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>{editingPromptId ? 'Edit Prompt Persona' : 'Create Custom Prompt Persona'}</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-200 underline"
              >
                Back to Library
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Persona Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Senior Frontend Refactoring Expert"
                  className="w-full px-3 py-2 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="coding">Coding & Architecture</option>
                  <option value="design">UI/UX & Tailwind Design</option>
                  <option value="refactoring">Audit & Refactoring</option>
                  <option value="database">Database & SQL</option>
                  <option value="indonesian">Bahasa Indonesia</option>
                  <option value="writing">Technical Writing</option>
                  <option value="data">Data Science & Analysis</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Short Description
              </label>
              <input
                type="text"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Penjelasan singkat kegunaan persona ini..."
                className="w-full px-3 py-2 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 flex items-center justify-between">
                <span>System Instruction / Persona Prompt *</span>
                <span className="text-[10px] text-zinc-500">How the AI agent should act</span>
              </label>
              <textarea
                required
                rows={6}
                value={formSystemPrompt}
                onChange={(e) => setFormSystemPrompt(e.target.value)}
                placeholder="You are a Senior Architect... When writing code, follow these guidelines..."
                className="w-full p-3 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Sample Prompt (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formSamplePrompt}
                  onChange={(e) => setFormSamplePrompt(e.target.value)}
                  placeholder="Contoh pertanyaan/perintah awal..."
                  className="w-full p-2.5 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Tags (Comma separated)
                </label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="React, TypeScript, Clean Code"
                  className="w-full px-3 py-2 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800/80 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg transition-all"
              >
                Save Prompt to Library
              </button>
            </div>
          </form>
        ) : (
          /* LIBRARY LIST & BROWSER VIEW */
          <div className="flex-1 overflow-hidden flex flex-col p-5 space-y-4">
            {/* Search and Category Filter Toolbar */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari prompt berdasarkan judul, kategori, atau keyword..."
                  className="w-full pl-10 pr-10 py-2.5 bg-[#050505] border border-zinc-800 rounded-xl text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 font-sans shadow-inner"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-zinc-800 text-zinc-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
                      selectedCategory === cat.id
                        ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 font-semibold shadow-sm'
                        : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Cards Grid */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3 scrollbar-thin scrollbar-thumb-zinc-800">
              {filteredPrompts.length === 0 ? (
                <div className="text-center py-12 px-4 text-xs text-zinc-500 space-y-2">
                  <BookOpen className="w-8 h-8 mx-auto opacity-30 text-indigo-400" />
                  <p>Tidak ada prompt yang cocok dengan pencarian.</p>
                  <button
                    onClick={handleOpenCreateForm}
                    className="text-indigo-400 hover:underline font-mono text-xs"
                  >
                    + Buat Prompt Baru
                  </button>
                </div>
              ) : (
                filteredPrompts.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/70 transition-all space-y-3 group"
                  >
                    {/* Card Title Bar */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-zinc-800/90 border border-zinc-700/60 shrink-0">
                          {getCategoryIcon(p.category)}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-zinc-100 group-hover:text-indigo-300 transition-colors flex items-center gap-2">
                            <span>{p.title}</span>
                            {p.isCustom && (
                              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Custom
                              </span>
                            )}
                          </h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">{p.description}</p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.isCustom && (
                          <>
                            <button
                              onClick={(e) => handleOpenEditForm(p, e)}
                              className="p-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
                              title="Edit Prompt"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeletePrompt(p.id);
                              }}
                              className="p-1.5 rounded-lg bg-zinc-800/80 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors"
                              title="Delete Prompt"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          onClick={(e) => handleCopy(p.id, p.systemPrompt, e)}
                          className="p-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors text-xs flex items-center gap-1"
                          title="Copy System Prompt Text"
                        >
                          {copiedId === p.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={() => handleApply(p, false)}
                          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-all flex items-center gap-1.5 ${
                            appliedId === p.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                          }`}
                        >
                          {appliedId === p.id ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Applied</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Use Persona</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* System Prompt Code Box */}
                    <div className="p-3 rounded-lg bg-[#050505] border border-zinc-800/80 font-mono text-[11px] text-zinc-300 leading-relaxed max-h-24 overflow-y-auto scrollbar-thin">
                      <pre className="whitespace-pre-wrap">{p.systemPrompt}</pre>
                    </div>

                    {/* Sample Prompt & Tags Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-500 pt-1 font-mono">
                      {p.samplePrompt && (
                        <button
                          onClick={() => handleApply(p, true)}
                          className="text-indigo-400 hover:underline flex items-center gap-1 text-left line-clamp-1 max-w-[70%]"
                          title="Apply system persona and load sample prompt"
                        >
                          <span>Sample Query:</span>
                          <span className="text-zinc-400 italic">"{p.samplePrompt}"</span>
                        </button>
                      )}

                      {p.tags && p.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 ml-auto">
                          <Tag className="w-3 h-3 text-zinc-500" />
                          {p.tags.map((tag, idx) => (
                            <span key={idx} className="px-1.5 py-0.5 rounded bg-zinc-800/60 text-zinc-400">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-4 border-t border-zinc-800/80 bg-[#0d0d10] text-xs text-zinc-500 flex justify-between items-center">
          <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
            Prompt Library Engine • Offline Local Persistence
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors font-medium text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
