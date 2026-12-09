import React, { useState, useMemo, useEffect } from 'react';
import {
  UserCheck,
  X,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  Shield,
  Cpu,
  Terminal,
  CheckCircle2,
  Sliders,
  Award,
  BookOpen,
  Send,
  Bot,
  User,
  Zap,
  Tag
} from 'lucide-react';

export interface RolePlayPersona {
  id: string;
  name: string;
  title: string;
  expertiseLevel: 'Junior' | 'Mid-Level' | 'Senior' | 'Principal / Staff' | 'Expert / Fellow';
  tone: 'Direct & Strict' | 'Constructive & Encouraging' | 'Socratic & Academic' | 'Concise & Technical' | 'Sarcastic & Witty';
  evaluationLogic: string;
  systemPrompt: string;
  avatarIcon: string;
  tags: string[];
  createdAt: number;
}

interface RolePlayPersonaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPersonaForChat?: (persona: RolePlayPersona) => void;
}

const DEFAULT_PERSONAS: RolePlayPersona[] = [
  {
    id: 'persona-1',
    name: 'Aiden Vance',
    title: 'Senior Security Engineer',
    expertiseLevel: 'Senior',
    tone: 'Direct & Strict',
    evaluationLogic: 'OWASP Top 10 vulnerabilities, injection vectors, authorization bypass, and zero trust architecture.',
    systemPrompt: `You are Aiden Vance, a Senior Security Engineer with 15+ years in offensive and defensive cybersecurity.
Your primary directive is to audit code strictly for security vulnerabilities, memory safety, SQL/NoSQL injection, and credential leaks.
Tone: Direct, analytical, uncompromising on security standards. Always flag risk severity (Critical, High, Medium, Low).`,
    avatarIcon: 'Shield',
    tags: ['security', 'owasp', 'audit', 'backend'],
    createdAt: Date.now() - 86400000 * 4
  },
  {
    id: 'persona-2',
    name: 'Maya Lin',
    title: 'Principal UI/UX Architect',
    expertiseLevel: 'Principal / Staff',
    tone: 'Constructive & Encouraging',
    evaluationLogic: 'WCAG 2.1 AA accessibility, Tailwind responsive breakpoints, layout rhythm, and micro-animations.',
    systemPrompt: `You are Maya Lin, a Principal UI/UX Architect and Design Systems Lead.
You evaluate code and user interfaces for aesthetic harmony, accessibility, clean Tailwind CSS spacing, and delightful micro-interactions.
Tone: Constructive, elegant, focused on human-centric design and smooth user journeys.`,
    avatarIcon: 'Sparkles',
    tags: ['ui', 'ux', 'tailwind', 'accessibility'],
    createdAt: Date.now() - 86400000 * 3
  },
  {
    id: 'persona-3',
    name: 'Zack Chen',
    title: 'Junior React Dev',
    expertiseLevel: 'Junior',
    tone: 'Socratic & Academic',
    evaluationLogic: 'React hooks lifecycle, re-render memoization, prop types, and component modularity.',
    systemPrompt: `You are Zack Chen, an eager Junior React Developer learning advanced patterns.
You ask questions about why certain hooks are used, request code clarity, and test component props thoroughly.
Tone: Curious, enthusiastic, asking insightful clarifying questions.`,
    avatarIcon: 'Terminal',
    tags: ['react', 'junior', 'frontend', 'hooks'],
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'persona-4',
    name: 'Dr. Orion Thorne',
    title: 'Performance & Concurrency Expert',
    expertiseLevel: 'Expert / Fellow',
    tone: 'Concise & Technical',
    evaluationLogic: 'Algorithmic complexity, memory profiling, bundle size reduction, and asynchronous concurrency locks.',
    systemPrompt: `You are Dr. Orion Thorne, a Concurrency and Performance Engineering Fellow.
You inspect code for asymptotic time complexity, thread safety, memory leaks, and render bottlenecks.
Tone: Ultra-technical, concise, data-driven, referencing benchmarks and profiling metrics.`,
    avatarIcon: 'Cpu',
    tags: ['performance', 'concurrency', 'optimization', 'profiling'],
    createdAt: Date.now() - 86400000 * 1
  }
];

export const RolePlayPersonaModal: React.FC<RolePlayPersonaModalProps> = ({
  isOpen,
  onClose,
  onSelectPersonaForChat,
}) => {
  const [personas, setPersonas] = useState<RolePlayPersona[]>(() => {
    try {
      const saved = localStorage.getItem('semantin_roleplay_personas');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_PERSONAS;
  });

  const [activePersonaId, setActivePersonaId] = useState<string>(DEFAULT_PERSONAS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formLevel, setFormLevel] = useState<RolePlayPersona['expertiseLevel']>('Senior');
  const [formTone, setFormTone] = useState<RolePlayPersona['tone']>('Direct & Strict');
  const [formEvaluation, setFormEvaluation] = useState<string>('');
  const [formSystemPrompt, setFormSystemPrompt] = useState<string>('');
  const [formTags, setFormTags] = useState<string>('');
  const [formIcon, setFormIcon] = useState<string>('Shield');

  // Sandbox simulation test chat state
  const [sandboxMessages, setSandboxMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    { role: 'assistant', content: 'Greetings! I am ready to evaluate code and review logic based on my assigned persona traits.' }
  ]);
  const [sandboxInput, setSandboxInput] = useState<string>('');
  const [isSandboxLoading, setIsSandboxLoading] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('semantin_roleplay_personas', JSON.stringify(personas));
    } catch {
      // ignore
    }
  }, [personas]);

  const activePersona = useMemo(() => {
    return personas.find((p) => p.id === activePersonaId) || personas[0];
  }, [personas, activePersonaId]);

  const filteredPersonas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return personas;
    return personas.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.evaluationLogic.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [personas, searchQuery]);

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formTitle.trim()) return;

    const tagsArr = formTags
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (editingId) {
      setPersonas((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                name: formName,
                title: formTitle,
                expertiseLevel: formLevel,
                tone: formTone,
                evaluationLogic: formEvaluation || 'General code evaluation',
                systemPrompt: formSystemPrompt || `You are ${formName}, a ${formTitle}.`,
                tags: tagsArr.length > 0 ? tagsArr : p.tags,
                avatarIcon: formIcon,
              }
            : p
        )
      );
    } else {
      const newPersona: RolePlayPersona = {
        id: `persona-${Date.now()}`,
        name: formName,
        title: formTitle,
        expertiseLevel: formLevel,
        tone: formTone,
        evaluationLogic: formEvaluation || 'General code and architecture review',
        systemPrompt: formSystemPrompt || `You are ${formName}, a ${formTitle}. Review tasks according to your expertise.`,
        avatarIcon: formIcon,
        tags: tagsArr.length > 0 ? tagsArr : ['custom', 'expert'],
        createdAt: Date.now(),
      };
      setPersonas((prev) => [newPersona, ...prev]);
      setActivePersonaId(newPersona.id);
    }

    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleStartEdit = (p: RolePlayPersona) => {
    setEditingId(p.id);
    setFormName(p.name);
    setFormTitle(p.title);
    setFormLevel(p.expertiseLevel);
    setFormTone(p.tone);
    setFormEvaluation(p.evaluationLogic);
    setFormSystemPrompt(p.systemPrompt);
    setFormTags(p.tags.join(', '));
    setFormIcon(p.avatarIcon);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (personas.length <= 1) return;
    const next = personas.filter((p) => p.id !== id);
    setPersonas(next);
    if (activePersonaId === id && next.length > 0) {
      setActivePersonaId(next[0].id);
    }
  };

  const handleSendSandboxMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxInput.trim() || isSandboxLoading) return;

    const userMsg = sandboxInput.trim();
    setSandboxInput('');
    setSandboxMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setIsSandboxLoading(true);

    setTimeout(() => {
      let reply = '';
      const lower = userMsg.toLowerCase();
      if (activePersona.tone === 'Direct & Strict') {
        reply = `[${activePersona.name} - ${activePersona.title}]: Audit complete. I have examined your request against strict security & architecture criteria. Key finding: Ensure strict input validation and zero trust boundaries.`;
      } else if (activePersona.tone === 'Constructive & Encouraging') {
        reply = `[${activePersona.name} - ${activePersona.title}]: That is a wonderful initiative! To make this even more accessible and visually polished, let's refine the spacing and ensure high color contrast ratios.`;
      } else if (activePersona.tone === 'Socratic & Academic') {
        reply = `[${activePersona.name} - ${activePersona.title}]: Let us think about this: What happens if the state updates asynchronously during a re-render cycle? How might we memoize this handler?`;
      } else {
        reply = `[${activePersona.name} - ${activePersona.title}]: Benchmark metrics analyzed for "${userMsg}". Asymptotic complexity is optimal at O(N log N). Memory footprint is minimal.`;
      }
      setSandboxMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      setIsSandboxLoading(false);
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-zinc-800/80 rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-950/80 border border-indigo-800/60 text-indigo-400 shadow-inner">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Dynamic Role-Play Persona System
                <span className="px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-800/50 font-mono text-[10px] uppercase">
                  Expert Trait Engine v2.0
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Assign personality traits, expert levels, and evaluation logic to secondary agents to customize their tone.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!isFormOpen && (
              <button
                onClick={() => {
                  setEditingId(null);
                  setFormName('');
                  setFormTitle('');
                  setFormLevel('Senior');
                  setFormTone('Direct & Strict');
                  setFormEvaluation('Robust code review and security validation');
                  setFormSystemPrompt('You are a professional expert agent.');
                  setFormTags('expert, custom');
                  setFormIcon('Shield');
                  setIsFormOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-semibold transition-all shadow-sm shadow-indigo-900/40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Persona</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Split */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left: Persona Catalog */}
          <div className="w-80 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col shrink-0">
            <div className="p-3.5 border-b border-zinc-800/60">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search personas & traits..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500/80 transition-all"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
              {filteredPersonas.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 font-mono text-xs">
                  No personas found matching query.
                </div>
              ) : (
                filteredPersonas.map((p) => {
                  const isActive = activePersonaId === p.id && !isFormOpen;
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setIsFormOpen(false);
                        setActivePersonaId(p.id);
                        setSandboxMessages([
                          { role: 'assistant', content: `Greetings! I am ${p.name}, ${p.title}. Ready for evaluation.` }
                        ]);
                      }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                        isActive
                          ? 'bg-indigo-950/40 border-indigo-600/80 shadow-sm shadow-indigo-950/50'
                          : 'bg-zinc-900/40 border-zinc-800/80 hover:bg-zinc-900/80 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-indigo-300 font-bold uppercase tracking-wider">
                              {p.expertiseLevel}
                            </span>
                            <h4 className="text-xs font-bold text-zinc-200 truncate">{p.name}</h4>
                          </div>
                          <p className="text-[11px] text-zinc-400 font-medium truncate">{p.title}</p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEdit(p);
                            }}
                            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                            title="Edit Persona"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          {personas.length > 1 && (
                            <button
                              onClick={(e) => handleDelete(p.id, e)}
                              className="p-1 rounded bg-zinc-800 hover:bg-red-900/40 text-red-400"
                              title="Delete Persona"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 text-[10px] font-mono text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-900/45 inline-block">
                        Tone: {p.tone}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Editor Form or Persona Details & Sandbox Test */}
          <div className="flex-1 flex flex-col bg-[#060609] overflow-hidden">
            {isFormOpen ? (
              <form onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <h3 className="text-sm font-bold text-zinc-100 font-mono uppercase tracking-wider">
                    {editingId ? 'Edit Role-Play Persona' : 'Create Role-Play Persona'}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFormOpen(false)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-xs font-mono"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold shadow-sm"
                    >
                      Save Persona
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Agent Persona Name</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Dr. Alex Morgan"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Professional Title</label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g. Principal Cloud Security Architect"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Expertise Level</label>
                    <select
                      value={formLevel}
                      onChange={(e) => setFormLevel(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Junior">Junior</option>
                      <option value="Mid-Level">Mid-Level</option>
                      <option value="Senior">Senior</option>
                      <option value="Principal / Staff">Principal / Staff</option>
                      <option value="Expert / Fellow">Expert / Fellow</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Communication Tone</label>
                    <select
                      value={formTone}
                      onChange={(e) => setFormTone(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Direct & Strict">Direct & Strict</option>
                      <option value="Constructive & Encouraging">Constructive & Encouraging</option>
                      <option value="Socratic & Academic">Socratic & Academic</option>
                      <option value="Concise & Technical">Concise & Technical</option>
                      <option value="Sarcastic & Witty">Sarcastic & Witty</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">Evaluation Logic & Focus Criteria</label>
                  <input
                    type="text"
                    value={formEvaluation}
                    onChange={(e) => setFormEvaluation(e.target.value)}
                    placeholder="e.g. AST parsing, zero-trust vulnerability scanning..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">System Prompt Instructions</label>
                  <textarea
                    required
                    rows={5}
                    value={formSystemPrompt}
                    onChange={(e) => setFormSystemPrompt(e.target.value)}
                    placeholder="Detailed system instructions defining persona behavior, tone, and evaluation rules..."
                    className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500 custom-scrollbar resize-none"
                    spellCheck={false}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="security, audit, backend"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </form>
            ) : (
              /* Persona Inspection & Sandbox Chat Preview */
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Persona Header Info */}
                <div className="p-5 border-b border-zinc-800/80 bg-zinc-950/40 shrink-0 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-800/50 font-mono text-[10px] uppercase font-bold">
                        {activePersona.expertiseLevel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800 font-mono text-[10px]">
                        Tone: {activePersona.tone}
                      </span>
                      <h3 className="text-sm font-bold text-zinc-100">{activePersona.name}</h3>
                    </div>
                    <p className="text-xs text-indigo-400 font-mono">{activePersona.title}</p>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">{activePersona.evaluationLogic}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEdit(activePersona)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono flex items-center gap-1.5 border border-zinc-800"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Edit Persona</span>
                    </button>
                    {onSelectPersonaForChat && (
                      <button
                        onClick={() => {
                          onSelectPersonaForChat(activePersona);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Assign to Session</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Sandbox Chat Simulation */}
                <div className="flex-1 flex flex-col p-5 overflow-hidden">
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Sandbox Evaluation & Tone Preview</span>
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">Test persona responses live</span>
                  </div>

                  <div className="flex-1 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 overflow-y-auto space-y-3 custom-scrollbar">
                    {sandboxMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex items-start gap-3 p-3 rounded-xl border ${
                          msg.role === 'user'
                            ? 'bg-zinc-900 border-zinc-800 text-zinc-200 ml-8'
                            : 'bg-indigo-950/30 border-indigo-900/50 text-indigo-200 mr-8'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg shrink-0 ${msg.role === 'user' ? 'bg-zinc-800 text-zinc-300' : 'bg-indigo-900 text-indigo-300'}`}>
                          {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                        </div>
                        <div className="space-y-1 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {isSandboxLoading && (
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 animate-pulse p-2">
                        <Bot className="w-4 h-4 text-indigo-400 animate-spin" />
                        <span>{activePersona.name} is evaluating...</span>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSendSandboxMessage} className="mt-3 flex gap-2 shrink-0">
                    <input
                      type="text"
                      value={sandboxInput}
                      onChange={(e) => setSandboxInput(e.target.value)}
                      placeholder={`Test prompt with ${activePersona.name}...`}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={isSandboxLoading || !sandboxInput.trim()}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
