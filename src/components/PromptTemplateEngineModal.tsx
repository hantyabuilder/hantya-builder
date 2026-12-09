import React, { useState, useMemo, useEffect } from 'react';
import {
  Wand2,
  X,
  Plus,
  Copy,
  Check,
  Trash2,
  Edit2,
  Play,
  Layers,
  Code2,
  Sparkles,
  RefreshCw,
  Bookmark,
  CheckCircle2,
  FileCode,
  Tag,
  Search
} from 'lucide-react';

export interface PromptTemplateItem {
  id: string;
  title: string;
  description: string;
  templateContent: string;
  category: string;
  tags: string[];
  createdAt: number;
}

interface PromptTemplateEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInjectPrompt: (compiledPrompt: string) => void;
}

const DEFAULT_TEMPLATES: PromptTemplateItem[] = [
  {
    id: 'tpl-1',
    title: 'Full-Stack Component Scaffolder',
    description: 'Generate a production-ready React component with Tailwind styling and TypeScript interfaces.',
    templateContent: `Create a fully responsive React functional component named {{component_name}} using TypeScript, Tailwind CSS, and Lucide icons.
Requirements:
- Purpose: {{component_purpose}}
- State/Props: {{state_requirements}}
- Styling theme: {{theme_style}}
Ensure clean modular code and WCAG accessibility.`,
    category: 'Coding',
    tags: ['react', 'tailwind', 'typescript', 'component'],
    createdAt: Date.now() - 86400000 * 3
  },
  {
    id: 'tpl-2',
    title: 'Express API REST Endpoint & Middleware',
    description: 'Generate a robust Express.js API endpoint with validation and error handling.',
    templateContent: `Write a secure Express.js API endpoint for {{endpoint_path}} (method: {{http_method}}).
Context & Data Model: {{data_model}}
Security/Validation: {{security_requirements}}
Include proper error handling, status codes, and input sanitization.`,
    category: 'Backend',
    tags: ['express', 'api', 'backend', 'node'],
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'tpl-3',
    title: 'Code Refactor & Performance Audit',
    description: 'Perform static code analysis, identify bottlenecks, and refactor for cleanliness.',
    templateContent: `Review and refactor {{target_file}} focusing on {{refactor_focus}}.
Specific performance or clean-code goals: {{performance_goals}}.
Provide the refactored code block with detailed explanation of improvements.`,
    category: 'Refactoring',
    tags: ['refactor', 'audit', 'performance'],
    createdAt: Date.now() - 86400000 * 1
  },
  {
    id: 'tpl-4',
    title: 'Comprehensive Unit Test Suite',
    description: 'Create rigorous unit tests and integration tests for a TypeScript module.',
    templateContent: `Write comprehensive Jest/Vitest unit tests for {{module_name}}.
Key test scenarios to cover: {{test_scenarios}}.
Ensure edge cases, error handling, and mock states are robustly handled.`,
    category: 'Testing',
    tags: ['testing', 'jest', 'vitest', 'unit-test'],
    createdAt: Date.now()
  }
];

export const PromptTemplateEngineModal: React.FC<PromptTemplateEngineModalProps> = ({
  isOpen,
  onClose,
  onInjectPrompt,
}) => {
  const [templates, setTemplates] = useState<PromptTemplateItem[]>(() => {
    try {
      const saved = localStorage.getItem('semantin_prompt_templates');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return DEFAULT_TEMPLATES;
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTemplateId, setActiveTemplateId] = useState<string>(DEFAULT_TEMPLATES[0].id);

  // Variable values mapping { variableName: value }
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});

  // Form mode for creating/editing templates
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDesc, setFormDesc] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('Coding');
  const [formContent, setFormContent] = useState<string>('');
  const [formTags, setFormTags] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [injectedNotification, setInjectedNotification] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('semantin_prompt_templates', JSON.stringify(templates));
    } catch {
      // ignore
    }
  }, [templates]);

  const activeTemplate = useMemo(() => {
    return templates.find((t) => t.id === activeTemplateId) || templates[0];
  }, [templates, activeTemplateId]);

  // Extract all {{variable_name}} placeholders from active template content
  const detectedVariables = useMemo(() => {
    if (!activeTemplate?.templateContent) return [];
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = new Set<string>();
    let match;
    while ((match = regex.exec(activeTemplate.templateContent)) !== null) {
      matches.add(match[1].trim());
    }
    return Array.from(matches);
  }, [activeTemplate]);

  const getDefaultSampleValue = (varName: string): string => {
    const lower = varName.toLowerCase();
    if (lower.includes('component')) return 'UserProfileCard';
    if (lower.includes('purpose')) return 'Display user avatar, stats, and quick actions';
    if (lower.includes('state')) return 'User object state with loading and edit toggle';
    if (lower.includes('theme')) return 'Dark sleek glassmorphism with emerald accents';
    if (lower.includes('endpoint')) return '/api/users/:id/settings';
    if (lower.includes('method')) return 'PUT';
    if (lower.includes('model')) return 'MongoDB user schema with notification preferences';
    if (lower.includes('security')) return 'JWT bearer token verification and rate limiting';
    if (lower.includes('file')) return 'src/components/ChatWorkspace.tsx';
    if (lower.includes('focus')) return 'state management and re-render memoization';
    if (lower.includes('goal')) return 'Reduce unnecessary re-renders and clean up useEffect hooks';
    if (lower.includes('module')) return 'FileSystemOrchestrator.ts';
    if (lower.includes('scenario')) return 'Invalid path inputs, missing files, and successful creation';
    return `Sample ${varName.replace(/_/g, ' ')}`;
  };

  // Initialize or reset variable values when active template changes
  useEffect(() => {
    if (activeTemplate) {
      const initial: Record<string, string> = {};
      const regex = /\{\{([^}]+)\}\}/g;
      let match;
      while ((match = regex.exec(activeTemplate.templateContent)) !== null) {
        const varName = match[1].trim();
        if (!initial[varName]) {
          initial[varName] = variableValues[varName] || getDefaultSampleValue(varName);
        }
      }
      setVariableValues(initial);
    }
  }, [activeTemplateId]);

  const compiledPromptText = useMemo(() => {
    if (!activeTemplate?.templateContent) return '';
    let result = activeTemplate.templateContent;
    Object.entries(variableValues).forEach(([key, val]) => {
      const placeholder = `{{${key}}}`;
      result = result.split(placeholder).join(val || `{{${key}}}`);
    });
    return result;
  }, [activeTemplate, variableValues]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    templates.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const matchCat = selectedCategory === 'All' || t.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.templateContent.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [templates, selectedCategory, searchQuery]);

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) return;

    const tagsArray = formTags
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (editingId) {
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
                ...t,
                title: formTitle,
                description: formDesc,
                category: formCategory,
                templateContent: formContent,
                tags: tagsArray.length > 0 ? tagsArray : t.tags,
              }
            : t
        )
      );
    } else {
      const newTpl: PromptTemplateItem = {
        id: `tpl-${Date.now()}`,
        title: formTitle,
        description: formDesc || 'Custom reusable prompt template',
        templateContent: formContent,
        category: formCategory || 'Custom',
        tags: tagsArray,
        createdAt: Date.now(),
      };
      setTemplates((prev) => [newTpl, ...prev]);
      setActiveTemplateId(newTpl.id);
    }

    setIsEditing(false);
    setEditingId(null);
    setFormTitle('');
    setFormDesc('');
    setFormContent('');
    setFormTags('');
  };

  const handleStartEdit = (tpl: PromptTemplateItem) => {
    setEditingId(tpl.id);
    setFormTitle(tpl.title);
    setFormDesc(tpl.description);
    setFormCategory(tpl.category);
    setFormContent(tpl.templateContent);
    setFormTags(tpl.tags.join(', '));
    setIsEditing(true);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (templates.length <= 1) return;
    const nextList = templates.filter((t) => t.id !== id);
    setTemplates(nextList);
    if (activeTemplateId === id && nextList.length > 0) {
      setActiveTemplateId(nextList[0].id);
    }
  };

  const handleCopyCompiled = () => {
    navigator.clipboard.writeText(compiledPromptText);
    setCopiedId(activeTemplate.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleInject = () => {
    onInjectPrompt(compiledPromptText);
    setInjectedNotification(true);
    setTimeout(() => {
      setInjectedNotification(false);
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-zinc-800/80 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-950/80 border border-purple-800/60 text-purple-400 shadow-inner">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Dynamic Prompt Template Engine
                <span className="px-2 py-0.5 rounded bg-fuchsia-950/80 text-fuchsia-300 border border-fuchsia-800/50 font-mono text-[10px] uppercase">
                  v2.0 Variable Binding
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Create reusable prompt blocks with <code className="text-purple-300">{"{{variable_name}}"}</code> placeholders and inject into chat instantly.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!isEditing && (
              <button
                onClick={() => {
                  setEditingId(null);
                  setFormTitle('');
                  setFormDesc('');
                  setFormCategory('Coding');
                  setFormContent('Create a {{feature_name}} using {{tech_stack}} with {{special_requirements}}.');
                  setFormTags('custom, prompt');
                  setIsEditing(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-semibold transition-all shadow-sm shadow-purple-900/40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Template</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Close Engine"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: Template Catalog */}
          <div className="w-80 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col shrink-0">
            {/* Search & Category filter */}
            <div className="p-3.5 border-b border-zinc-800/60 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates & tags..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500/80 transition-all"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Template List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
              {filteredTemplates.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 font-mono text-xs">
                  No templates found matching your query.
                </div>
              ) : (
                filteredTemplates.map((tpl) => {
                  const isActive = activeTemplateId === tpl.id && !isEditing;
                  return (
                    <div
                      key={tpl.id}
                      onClick={() => {
                        setIsEditing(false);
                        setActiveTemplateId(tpl.id);
                      }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                        isActive
                          ? 'bg-purple-950/40 border-purple-600/80 shadow-sm shadow-purple-950/50'
                          : 'bg-zinc-900/40 border-zinc-800/80 hover:bg-zinc-900/80 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-purple-300 font-bold uppercase tracking-wider">
                            {tpl.category}
                          </span>
                          <h4 className="text-xs font-bold text-zinc-200 truncate mt-1">{tpl.title}</h4>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEdit(tpl);
                            }}
                            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                            title="Edit Template"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          {templates.length > 1 && (
                            <button
                              onClick={(e) => handleDelete(tpl.id, e)}
                              className="p-1 rounded bg-zinc-800 hover:bg-red-900/40 text-red-400"
                              title="Delete Template"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed font-sans">
                        {tpl.description}
                      </p>
                      {tpl.tags.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-2">
                          {tpl.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="text-[9px] font-mono text-zinc-500 bg-zinc-950 px-1.5 py-0.2 rounded border border-zinc-800/50">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Area: Template Editor / Variable Binding & Preview */}
          <div className="flex-1 flex flex-col bg-[#060609] overflow-hidden">
            {isEditing ? (
              /* Form Creator / Editor */
              <form onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <h3 className="text-sm font-bold text-zinc-100 font-mono uppercase tracking-wider">
                    {editingId ? 'Edit Prompt Template' : 'Create New Prompt Template'}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-xs font-mono"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold shadow-sm"
                    >
                      Save Template
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Template Title</label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g. Next.js API Route Generator"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Category</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500"
                    >
                      <option value="Coding">Coding</option>
                      <option value="Backend">Backend</option>
                      <option value="Refactoring">Refactoring</option>
                      <option value="Testing">Testing</option>
                      <option value="UI/UX Design">UI/UX Design</option>
                      <option value="Documentation">Documentation</option>
                      <option value="Custom">Custom</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">Description</label>
                  <input
                    type="text"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder="Brief description of what this template accomplishes..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono text-zinc-400">Template Content (Use <code className="text-purple-400">{"{{variable_name}}"}</code> for placeholders)</label>
                    <span className="text-[10px] text-zinc-500 font-mono">Placeholders will auto-generate interactive input fields</span>
                  </div>
                  <textarea
                    required
                    rows={8}
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="Write your prompt template here with {{variable_name}} placeholders..."
                    className="w-full p-4 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500 custom-scrollbar resize-none"
                    spellCheck={false}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="react, api, typescript, tailwind"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </form>
            ) : (
              /* Variable Binding & Live Preview Mode */
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Top Info Banner */}
                <div className="p-5 border-b border-zinc-800/80 bg-zinc-950/40 shrink-0 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-800/50 font-mono text-[10px] uppercase font-bold">
                        {activeTemplate.category}
                      </span>
                      <h3 className="text-sm font-bold text-zinc-100">{activeTemplate.title}</h3>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">{activeTemplate.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEdit(activeTemplate)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono flex items-center gap-1.5 border border-zinc-800"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-purple-400" />
                      <span>Edit Template</span>
                    </button>
                  </div>
                </div>

                {/* Variable Binding Inputs & Compiled Output Split */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                  {/* Left: Dynamic Variable Inputs */}
                  <div className="w-full md:w-1/2 p-5 border-r border-zinc-800/80 overflow-y-auto space-y-4 scrollbar-thin">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-purple-400" />
                        <span>Detected Variables ({detectedVariables.length})</span>
                      </h4>
                      <span className="text-[10px] text-zinc-500 font-mono">Fill in placeholder values</span>
                    </div>

                    {detectedVariables.length === 0 ? (
                      <div className="text-center py-10 text-zinc-500 font-mono text-xs bg-zinc-900/30 rounded-xl border border-zinc-800/60 p-4">
                        No <code className="text-purple-300">{"{{variable}}"}</code> placeholders detected in this template.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {detectedVariables.map((varName) => (
                          <div key={varName} className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3.5 space-y-1.5 shadow-sm">
                            <label className="text-xs font-mono text-purple-300 font-bold flex items-center justify-between">
                              <span>{"{{"} {varName} {"}}"}</span>
                              <span className="text-[9px] text-zinc-500 uppercase tracking-wider">Placeholder</span>
                            </label>
                            <input
                              type="text"
                              value={variableValues[varName] || ''}
                              onChange={(e) =>
                                setVariableValues((prev) => ({
                                  ...prev,
                                  [varName]: e.target.value,
                                }))
                              }
                              placeholder={`Enter value for ${varName}...`}
                              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-purple-500 transition-all"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Compiled Prompt Preview & Action */}
                  <div className="w-full md:w-1/2 p-5 flex flex-col bg-zinc-950/60 overflow-hidden">
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                        <span>Compiled Prompt Result</span>
                      </h4>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCopyCompiled}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono flex items-center gap-1.5 border border-zinc-800 transition-colors"
                        >
                          {copiedId === activeTemplate.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === activeTemplate.id ? 'Copied!' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 overflow-y-auto font-mono text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed custom-scrollbar selection:bg-purple-500/30">
                      {compiledPromptText}
                    </div>

                    {/* Inject Button */}
                    <div className="mt-4 shrink-0">
                      <button
                        onClick={handleInject}
                        className={`w-full py-3 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer ${
                          injectedNotification
                            ? 'bg-emerald-600 text-white shadow-emerald-900/50'
                            : 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-purple-950/50'
                        }`}
                      >
                        {injectedNotification ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Injected Successfully into Chat!</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>Inject into Chat Context</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
