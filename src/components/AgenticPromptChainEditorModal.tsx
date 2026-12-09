import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  GitBranch,
  Play,
  PlayCircle,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Download,
  Upload,
  Check,
  ArrowRight,
  ArrowDown,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Layers,
  Code2,
  Zap,
  Bug,
  BarChart3,
  Compass,
  Globe,
  Sliders,
  BookOpen,
  Wand2,
  Terminal,
  Clock,
  Cpu,
  CornerDownRight,
  HelpCircle,
  FileText,
  Send,
  Loader2,
  Split
} from 'lucide-react';
import {
  PromptChain,
  PromptChainStep,
  ChainBranchCondition,
  ChainExecutionRun,
  ChainStepExecutionResult,
  AIProvider,
  CodeArtifact,
  ChatMessage
} from '../types';
import { DEFAULT_PROMPT_CHAINS } from '../data/defaultChains';

interface AgenticPromptChainEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  geminiApiKey?: string;
  activeArtifacts?: CodeArtifact[];
  activeSessionMessages?: ChatMessage[];
  onApplyChainOutputToChat?: (output: string, chainName: string) => void;
  onCreateArtifactFromOutput?: (filename: string, code: string, language: string) => void;
}

const STORAGE_KEY_CUSTOM_CHAINS = 'antigravity_custom_prompt_chains_v1';

export const AgenticPromptChainEditorModal: React.FC<AgenticPromptChainEditorModalProps> = ({
  isOpen,
  onClose,
  geminiApiKey,
  activeArtifacts = [],
  activeSessionMessages = [],
  onApplyChainOutputToChat,
  onCreateArtifactFromOutput,
}) => {
  // --- STATE ---
  const [chains, setChains] = useState<PromptChain[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_CHAINS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading custom prompt chains:', e);
    }
    return DEFAULT_PROMPT_CHAINS;
  });

  const [selectedChainId, setSelectedChainId] = useState<string>(
    chains[0]?.id || DEFAULT_PROMPT_CHAINS[0].id
  );

  const selectedChain = useMemo(() => {
    return chains.find((c) => c.id === selectedChainId) || chains[0] || DEFAULT_PROMPT_CHAINS[0];
  }, [chains, selectedChainId]);

  const [activeTab, setActiveTab] = useState<'visual_flow' | 'step_editor' | 'execution_debugger'>('visual_flow');
  const [selectedStepId, setSelectedStepId] = useState<string>(
    selectedChain?.steps[0]?.id || 'step_1'
  );

  // When selectedChain changes, keep selectedStepId valid
  useEffect(() => {
    if (selectedChain && !selectedChain.steps.some((s) => s.id === selectedStepId)) {
      setSelectedStepId(selectedChain.steps[0]?.id || '');
    }
  }, [selectedChain, selectedStepId]);

  // Persist chains to localStorage and SQLite DB
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_CHAINS, JSON.stringify(chains));
    } catch (e) {
      console.error('Error saving prompt chains:', e);
    }

    fetch('/api/db/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'antigravity_custom_prompt_chains', value: JSON.stringify(chains) }),
    }).catch(() => {});
  }, [chains]);

  // Load from SQLite DB on mount
  useEffect(() => {
    fetch('/api/db/settings/antigravity_custom_prompt_chains')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.value) {
          const parsed = JSON.parse(data.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setChains(parsed);
          }
        }
      })
      .catch(() => {});
  }, []);

  // --- EXECUTION RUN STATE ---
  const [inputPayload, setInputPayload] = useState<string>(selectedChain?.defaultInput || '');
  const [executionRun, setExecutionRun] = useState<ChainExecutionRun | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [copiedOutputStepId, setCopiedOutputStepId] = useState<string | null>(null);
  const [appliedToChatNotice, setAppliedToChatNotice] = useState<boolean>(false);

  // Sync default input when chain selection changes
  useEffect(() => {
    if (selectedChain?.defaultInput && (!executionRun || executionRun.status === 'idle')) {
      setInputPayload(selectedChain.defaultInput);
    }
  }, [selectedChainId]);

  // --- VARIABLE INTERPOLATION HELPER ---
  const interpolatePrompt = (
    template: string,
    initialInput: string,
    stepResults: Record<string, ChainStepExecutionResult>
  ): string => {
    let result = template;
    // 1. Initial user payload
    result = result.replace(/\{\{\s*input\s*\}\}/gi, initialInput);

    // 2. Specific step output: {{step_id.output}}
    result = result.replace(/\{\{\s*([a-zA-Z0-9_-]+)\.output\s*\}\}/gi, (_match, stepId) => {
      if (stepResults[stepId]?.rawOutput) {
        return stepResults[stepId].rawOutput;
      }
      return `[Hasil dari '${stepId}' belum dijalankan]`;
    });

    // 3. Specific step score: {{step_id.score}}
    result = result.replace(/\{\{\s*([a-zA-Z0-9_-]+)\.score\s*\}\}/gi, (_match, stepId) => {
      const output = stepResults[stepId]?.rawOutput || '';
      const matchScore = output.match(/SCORE:\s*(\d+)/i) || output.match(/(\d+)\/100/);
      return matchScore ? matchScore[1] : 'N/A';
    });

    // 4. All previous outputs consolidated: {{all_previous}}
    if (result.includes('{{all_previous}}')) {
      const allPrev = Object.values(stepResults)
        .filter((r) => r.status === 'completed')
        .map((r) => `--- [STEP: ${r.stepName} (${r.stepId})] ---\n${r.rawOutput}`)
        .join('\n\n');
      result = result.replace(/\{\{\s*all_previous\s*\}\}/gi, allPrev || '[Belum ada langkah sebelumnya yang selesai]');
    }

    return result;
  };

  // --- CONDITION EVALUATION ENGINE ---
  const evaluateCondition = (
    output: string,
    condition: ChainBranchCondition
  ): { met: boolean; summary: string } => {
    const { criterionType, targetValue, operator } = condition;
    const cleanOutput = output || '';

    if (criterionType === 'contains') {
      const met = cleanOutput.toLowerCase().includes(targetValue.toLowerCase().trim());
      return {
        met,
        summary: met
          ? `Output terdeteksi memuat keyword '${targetValue}'`
          : `Output TIDAK memuat keyword '${targetValue}'`,
      };
    }

    if (criterionType === 'not_contains') {
      const met = !cleanOutput.toLowerCase().includes(targetValue.toLowerCase().trim());
      return {
        met,
        summary: met
          ? `Output bersih (tidak memuat '${targetValue}')`
          : `Output terdeteksi memuat kata terlarang '${targetValue}'`,
      };
    }

    if (criterionType === 'regex_match') {
      try {
        const regex = new RegExp(targetValue, 'i');
        const met = regex.test(cleanOutput);
        return {
          met,
          summary: met
            ? `Output cocok dengan pola regex /${targetValue}/`
            : `Output tidak sesuai dengan pola regex /${targetValue}/`,
        };
      } catch (e: any) {
        return { met: false, summary: `Error pada pola regex: ${e?.message || 'Invalid regex'}` };
      }
    }

    if (criterionType === 'numeric_score') {
      const match = cleanOutput.match(/SCORE:\s*(\d+(?:\.\d+)?)/i) || cleanOutput.match(/(\d+(?:\.\d+)?)\s*(?:\/|out of)\s*100/i) || cleanOutput.match(/(\d+(?:\.\d+)?)/);
      const score = match ? parseFloat(match[1]) : null;
      const target = parseFloat(targetValue) || 0;

      if (score === null) {
        return { met: false, summary: `Nilai numerik tidak ditemukan dalam output untuk mengevaluasi '${targetValue}'` };
      }

      let met = false;
      const op = operator || '>=';
      if (op === '>=') met = score >= target;
      else if (op === '<=') met = score <= target;
      else if (op === '==') met = score === target;
      else if (op === '!=') met = score !== target;

      return {
        met,
        summary: `Skor terdeteksi: ${score} (Kriteria: ${op} ${target}) -> ${met ? 'MEMENUHI (TRUE)' : 'TIDAK MEMENUHI (FALSE)'}`,
      };
    }

    // Default fallback
    const met = cleanOutput.toLowerCase().includes(targetValue.toLowerCase().trim());
    return {
      met,
      summary: met ? `Kondisi '${targetValue}' terpenuhi` : `Kondisi '${targetValue}' tidak terpenuhi`,
    };
  };

  // --- CHAIN EXECUTION ENGINE ---
  const handleExecuteFullChain = async () => {
    if (!inputPayload.trim() || !selectedChain || selectedChain.steps.length === 0) return;

    setIsRunning(true);
    setActiveTab('execution_debugger');

    const runId = `run_${Date.now()}`;
    const initialRun: ChainExecutionRun = {
      id: runId,
      chainId: selectedChain.id,
      chainName: selectedChain.name,
      status: 'running',
      initialInput: inputPayload,
      stepResults: {},
      executionPath: [],
      startedAt: Date.now(),
    };

    setExecutionRun(initialRun);

    const stepResults: Record<string, ChainStepExecutionResult> = {};
    const executionPath: string[] = [];
    let currentStepIndex = 0;
    let currentStep: PromptChainStep | undefined = selectedChain.steps[0];
    let totalLatency = 0;
    let totalTokens = 0;
    let chainFinalOutput = '';

    while (currentStep && isRunning !== false) {
      const stepId = currentStep.id;
      executionPath.push(stepId);

      // Interpolate prompt template with user input and prior step outputs
      const interpolatedPrompt = interpolatePrompt(
        currentStep.promptTemplate,
        inputPayload,
        stepResults
      );

      // Mark step as running in state
      stepResults[stepId] = {
        stepId,
        stepName: currentStep.name,
        status: 'running',
        inputPrompt: interpolatedPrompt,
        rawOutput: '',
        timestamp: Date.now(),
      };

      setExecutionRun((prev) =>
        prev
          ? {
              ...prev,
              currentStepId: stepId,
              executionPath: [...executionPath],
              stepResults: { ...stepResults },
            }
          : null
      );

      const stepStartTime = Date.now();

      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: currentStep.provider || 'gemini',
            model: currentStep.model || 'gemini-2.5-flash',
            systemInstruction: currentStep.systemInstruction || 'Anda adalah asisten AI yang cerdas.',
            temperature: currentStep.temperature ?? 0.3,
            messages: [{ role: 'user', content: interpolatedPrompt }],
            geminiApiKey: geminiApiKey || undefined,
          }),
        });

        const stepLatency = Date.now() - stepStartTime;
        totalLatency += stepLatency;

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP error ${response.status}`);
        }

        const data = await response.json();
        const rawOutput = data.content || 'Hasil eksekusi langkah kosong.';
        const tokensEstimate = Math.round((interpolatedPrompt.length + rawOutput.length) / 4);
        totalTokens += tokensEstimate;
        chainFinalOutput = rawOutput;

        // Evaluate Branching Conditions if defined
        let evaluatedConditionId: string | undefined;
        let conditionMet: boolean | undefined;
        let branchDecisionSummary: string | undefined;
        let nextStepToJump: string | null = null;
        let terminateChain = false;

        if (currentStep.conditions && currentStep.conditions.length > 0) {
          const cond = currentStep.conditions[0];
          evaluatedConditionId = cond.id;
          const evalResult = evaluateCondition(rawOutput, cond);
          conditionMet = evalResult.met;

          const action = conditionMet ? cond.onTrueAction : cond.onFalseAction;
          const targetStepId = conditionMet ? cond.onTrueTargetStepId : cond.onFalseTargetStepId;

          branchDecisionSummary = `[Kondisi: ${cond.name}] -> ${evalResult.summary} -> Aksi: ${action}${
            targetStepId ? ` (Menuju: ${targetStepId})` : ''
          }`;

          if (action === 'jump_to_step' && targetStepId) {
            nextStepToJump = targetStepId;
          } else if (action === 'terminate_success' || action === 'terminate_fail') {
            terminateChain = true;
          }
        }

        // Save step result
        stepResults[stepId] = {
          stepId,
          stepName: currentStep.name,
          status: 'completed',
          inputPrompt: interpolatedPrompt,
          rawOutput,
          evaluatedConditionId,
          conditionMet,
          branchDecisionSummary,
          latencyMs: stepLatency,
          tokensUsed: tokensEstimate,
          timestamp: Date.now(),
        };

        setExecutionRun((prev) =>
          prev
            ? {
                ...prev,
                stepResults: { ...stepResults },
                totalLatencyMs: totalLatency,
                totalTokensUsed: totalTokens,
                finalOutput: chainFinalOutput,
              }
            : null
        );

        if (terminateChain) {
          break;
        }

        // Determine next step
        if (nextStepToJump) {
          const foundTarget = selectedChain.steps.find((s) => s.id === nextStepToJump);
          if (foundTarget) {
            currentStep = foundTarget;
          } else {
            console.warn(`Target step '${nextStepToJump}' not found. Moving to next sequential step.`);
            currentStepIndex += 1;
            currentStep = selectedChain.steps[currentStepIndex];
          }
        } else {
          // Normal sequential execution to next step in chain
          currentStepIndex = selectedChain.steps.findIndex((s) => s.id === stepId) + 1;
          currentStep = selectedChain.steps[currentStepIndex];
        }
      } catch (err: any) {
        console.error(`Error executing chain step ${stepId}:`, err);
        stepResults[stepId] = {
          stepId,
          stepName: currentStep.name,
          status: 'failed',
          inputPrompt: interpolatedPrompt,
          rawOutput: '',
          error: err?.message || 'Gagal menjalankan langkah AI prompt.',
          latencyMs: Date.now() - stepStartTime,
          timestamp: Date.now(),
        };

        setExecutionRun((prev) =>
          prev
            ? {
                ...prev,
                status: 'failed',
                stepResults: { ...stepResults },
                finishedAt: Date.now(),
              }
            : null
        );
        setIsRunning(false);
        return;
      }
    }

    setExecutionRun((prev) =>
      prev
        ? {
            ...prev,
            status: 'completed',
            finishedAt: Date.now(),
            totalLatencyMs: totalLatency,
            totalTokensUsed: totalTokens,
            finalOutput: chainFinalOutput,
          }
        : null
    );
    setIsRunning(false);
  };

  // --- CHAIN MANAGEMENT HANDLERS ---
  const handleCreateNewChain = () => {
    const newId = `chain_custom_${Date.now()}`;
    const newChain: PromptChain = {
      id: newId,
      name: 'Custom Agentic Prompt Chain',
      description: 'Rantai prompt kustom bertingkat dengan logika percabangan otomatis.',
      category: 'custom',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      defaultInput: 'Masukkan kode atau teks awal di sini...',
      steps: [
        {
          id: 'step_1',
          name: '1. Langkah Pertama (Analisis)',
          description: 'Langkah pemrosesan awal',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          icon: 'Layers',
          colorTheme: 'indigo',
          temperature: 0.3,
          outputFormat: 'raw_text',
          systemInstruction: 'Anda adalah asisten AI analis arsitektur.',
          promptTemplate: 'Analisis input berikut secara komprehensif:\n\n{{input}}',
        },
        {
          id: 'step_2',
          name: '2. Langkah Kedua (Evaluasi & Cabang)',
          description: 'Mengevaluasi hasil langkah 1 dan bercabang otomatis',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          icon: 'ShieldCheck',
          colorTheme: 'purple',
          temperature: 0.2,
          outputFormat: 'raw_text',
          systemInstruction: 'Evaluasi hasil langkah 1. Tuliskan "STATUS: APPROVED" atau "STATUS: REJECTED" di akhir.',
          promptTemplate: 'Tinjau hasil langkah sebelumnya:\n\n{{step_1.output}}\n\nBerikan penilaian dan status di baris akhir.',
          conditions: [
            {
              id: 'cond_status',
              name: 'Pemeriksaan Status Approval',
              criterionType: 'contains',
              targetValue: 'STATUS: APPROVED',
              onTrueAction: 'jump_to_step',
              onTrueTargetStepId: 'step_3a',
              onFalseAction: 'jump_to_step',
              onFalseTargetStepId: 'step_3b',
            },
          ],
        },
        {
          id: 'step_3a',
          name: '3A. Langkah Final (Approved)',
          description: 'Jalur jika status approved',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          icon: 'Zap',
          colorTheme: 'emerald',
          temperature: 0.3,
          outputFormat: 'code_blocks',
          systemInstruction: 'Hasilkan artefak final berkualitas tinggi.',
          promptTemplate: 'Lolos evaluasi! Susun versi final berdasarkan:\n\n{{step_1.output}}',
        },
        {
          id: 'step_3b',
          name: '3B. Langkah Perbaikan (Rejected)',
          description: 'Jalur jika status rejected',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          icon: 'Wand2',
          colorTheme: 'rose',
          temperature: 0.2,
          outputFormat: 'code_blocks',
          systemInstruction: 'Lakukan perbaikan menyeluruh atas kelemahan yang ditemukan.',
          promptTemplate: 'Perbaiki kelemahan berikut:\n\n{{step_2.output}}',
        },
      ],
    };

    setChains((prev) => [newChain, ...prev]);
    setSelectedChainId(newId);
    setSelectedStepId(newChain.steps[0].id);
    setActiveTab('step_editor');
  };

  const handleDuplicateChain = () => {
    if (!selectedChain) return;
    const duplicated: PromptChain = {
      ...selectedChain,
      id: `chain_copy_${Date.now()}`,
      name: `${selectedChain.name} (Salinan)`,
      isPreset: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setChains((prev) => [duplicated, ...prev]);
    setSelectedChainId(duplicated.id);
  };

  const handleDeleteChain = (chainId: string) => {
    if (chains.length <= 1) {
      alert('Minimal harus ada 1 rantai prompt aktif.');
      return;
    }
    if (confirm('Apakah Anda yakin ingin menghapus rantai prompt ini?')) {
      const updated = chains.filter((c) => c.id !== chainId);
      setChains(updated);
      setSelectedChainId(updated[0].id);
    }
  };

  const handleResetToPresets = () => {
    if (confirm('Kembalikan semua rantai prompt ke template default sistem? Kustomisasi Anda akan direset.')) {
      setChains(DEFAULT_PROMPT_CHAINS);
      setSelectedChainId(DEFAULT_PROMPT_CHAINS[0].id);
      localStorage.removeItem(STORAGE_KEY_CUSTOM_CHAINS);
    }
  };

  // --- STEP CRUD HANDLERS ---
  const handleUpdateStep = (stepId: string, updates: Partial<PromptChainStep>) => {
    setChains((prevChains) =>
      prevChains.map((c) => {
        if (c.id !== selectedChainId) return c;
        const updatedSteps = c.steps.map((s) => (s.id === stepId ? { ...s, ...updates } : s));
        return { ...c, steps: updatedSteps, updatedAt: Date.now() };
      })
    );
  };

  const handleAddStepToChain = () => {
    const stepCount = (selectedChain?.steps.length || 0) + 1;
    const newStepId = `step_${stepCount}_${Date.now().toString().slice(-4)}`;
    const newStep: PromptChainStep = {
      id: newStepId,
      name: `${stepCount}. Langkah Baru (${newStepId})`,
      description: 'Langkah pemrosesan AI baru',
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      icon: 'Sparkles',
      colorTheme: 'indigo',
      temperature: 0.3,
      outputFormat: 'raw_text',
      systemInstruction: 'Anda adalah asisten AI profesional.',
      promptTemplate: `Proses data dari langkah sebelumnya:\n\n{{input}}`,
    };

    setChains((prevChains) =>
      prevChains.map((c) => {
        if (c.id !== selectedChainId) return c;
        return { ...c, steps: [...c.steps, newStep], updatedAt: Date.now() };
      })
    );
    setSelectedStepId(newStepId);
    setActiveTab('step_editor');
  };

  const handleDeleteStep = (stepId: string) => {
    if ((selectedChain?.steps.length || 0) <= 1) {
      alert('Rantai harus memiliki minimal 1 langkah prompt.');
      return;
    }
    if (confirm('Hapus langkah prompt ini dari rantai?')) {
      setChains((prevChains) =>
        prevChains.map((c) => {
          if (c.id !== selectedChainId) return c;
          const filtered = c.steps.filter((s) => s.id !== stepId);
          return { ...c, steps: filtered, updatedAt: Date.now() };
        })
      );
      const remaining = selectedChain.steps.filter((s) => s.id !== stepId);
      if (remaining[0]) setSelectedStepId(remaining[0].id);
    }
  };

  const handleMoveStep = (stepId: string, direction: 'up' | 'down') => {
    if (!selectedChain) return;
    const index = selectedChain.steps.findIndex((s) => s.id === stepId);
    if (index < 0) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === selectedChain.steps.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const newSteps = [...selectedChain.steps];
    const [moved] = newSteps.splice(index, 1);
    newSteps.splice(targetIndex, 0, moved);

    setChains((prevChains) =>
      prevChains.map((c) => (c.id === selectedChainId ? { ...c, steps: newSteps, updatedAt: Date.now() } : c))
    );
  };

  // Variable insertion at cursor in Prompt Template Textarea
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const handleInsertVariable = (varSnippet: string) => {
    if (!promptTextareaRef.current || !selectedStep) return;
    const textarea = promptTextareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const prevText = selectedStep.promptTemplate || '';
    const newText = prevText.substring(0, start) + varSnippet + prevText.substring(end);

    handleUpdateStep(selectedStep.id, { promptTemplate: newText });

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + varSnippet.length, start + varSnippet.length);
    }, 50);
  };

  // Export / Import JSON
  const handleExportChainJSON = () => {
    const blob = new Blob([JSON.stringify(selectedChain, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedChain.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_chain.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportChainJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && parsed.steps && Array.isArray(parsed.steps)) {
          const importedChain: PromptChain = {
            ...parsed,
            id: `chain_import_${Date.now()}`,
            name: `${parsed.name || 'Imported Chain'} (Imported)`,
            isPreset: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          setChains((prev) => [importedChain, ...prev]);
          setSelectedChainId(importedChain.id);
          alert('Rantai prompt berhasil diimpor!');
        } else {
          alert('Format JSON file tidak valid untuk Prompt Chain.');
        }
      } catch (err) {
        alert('Gagal membaca file JSON: format tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedStep = useMemo(() => {
    return selectedChain?.steps.find((s) => s.id === selectedStepId) || selectedChain?.steps[0];
  }, [selectedChain, selectedStepId]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-hidden font-sans">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-7xl h-[92vh] max-h-[950px] bg-[#0c0c12] border border-purple-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-200 relative"
        >
          {/* TOP BAR HEADER */}
          <div className="h-16 border-b border-zinc-800/80 bg-[#101018] px-4 sm:px-6 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/20 shrink-0">
                <GitBranch className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-zinc-100 tracking-wide truncate">
                    Agentic Prompt Chain Editor
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 border border-purple-500/40 text-purple-300 uppercase tracking-widest shrink-0">
                    DAG & Branching Gates
                  </span>
                </div>
                <p className="text-xs text-zinc-400 truncate hidden sm:block">
                  Rancang sekuens inferensi AI multi-tahap dengan passing konteks dinamis <code className="text-purple-400 font-mono text-[11px] font-bold">{'{{step.output}}'}</code> & percabangan bersyarat.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Run Full Chain Button */}
              <button
                onClick={handleExecuteFullChain}
                disabled={isRunning}
                className="px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-md shadow-purple-600/25 flex items-center gap-1.5 transition-all active:scale-95"
                title="Jalankan seluruh langkah rantai prompt dari awal hingga akhir"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Eksekusi Rantai...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Jalankan Rantai</span>
                  </>
                )}
              </button>

              <button
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors"
                title="Tutup Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* CHAIN SELECTOR & TOOLBAR STRIP */}
          <div className="border-b border-zinc-800/60 bg-[#09090e] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="text-zinc-500 font-mono uppercase text-[10px] tracking-wider shrink-0">Rantai Aktif:</span>
              <select
                value={selectedChainId}
                onChange={(e) => {
                  setSelectedChainId(e.target.value);
                  const found = chains.find((c) => c.id === e.target.value);
                  if (found && found.steps[0]) {
                    setSelectedStepId(found.steps[0].id);
                  }
                }}
                className="bg-zinc-900 border border-zinc-700/80 hover:border-purple-500/60 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-medium focus:outline-none focus:border-purple-500 max-w-[280px] truncate"
              >
                {chains.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.isPreset ? '⭐ ' : '🔧 '} {c.name} ({c.steps.length} Langkah)
                  </option>
                ))}
              </select>

              <button
                onClick={handleCreateNewChain}
                className="p-1.5 px-2.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center gap-1 transition-colors text-[11px] font-semibold"
                title="Buat Rantai Prompt Baru"
              >
                <Plus className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden md:inline">Rantai Baru</span>
              </button>

              <button
                onClick={handleDuplicateChain}
                className="p-1.5 px-2.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center gap-1 transition-colors text-[11px]"
                title="Duplikat Rantai Ini"
              >
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden md:inline">Duplikat</span>
              </button>

              <button
                onClick={handleExportChainJSON}
                className="p-1.5 px-2 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
                title="Ekspor ke File JSON"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              <label className="p-1.5 px-2 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer" title="Impor Rantai dari JSON">
                <Upload className="w-3.5 h-3.5" />
                <input type="file" accept=".json" onChange={handleImportChainJSON} className="hidden" />
              </label>

              {!selectedChain.isPreset && (
                <button
                  onClick={() => handleDeleteChain(selectedChainId)}
                  className="p-1.5 px-2 rounded-lg bg-rose-950/40 border border-rose-900/60 text-rose-300 hover:bg-rose-900/60 transition-colors"
                  title="Hapus Rantai Kustom Ini"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* TAB SWITCHER */}
            <div className="flex items-center p-0.5 rounded-xl bg-zinc-900 border border-zinc-800/80">
              <button
                onClick={() => setActiveTab('visual_flow')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'visual_flow'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Alur Visual (DAG)</span>
              </button>

              <button
                onClick={() => setActiveTab('step_editor')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'step_editor'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Editor Parameter</span>
              </button>

              <button
                onClick={() => setActiveTab('execution_debugger')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'execution_debugger'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Live Run & Debugger</span>
                {executionRun?.status === 'running' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            </div>
          </div>

          {/* MAIN BODY AREA */}
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-[#08080c]">
            {/* TAB 1: VISUAL FLOW (DAG / PIPELINE GRAPH) */}
            {activeTab === 'visual_flow' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Chain Info Banner */}
                <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-purple-200">{selectedChain.name}</span>
                      <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400 uppercase">
                        {selectedChain.steps.length} Langkah
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-3xl">
                      {selectedChain.description}
                    </p>
                  </div>
                  <button
                    onClick={handleAddStepToChain}
                    className="px-3 py-1.5 bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/50 text-purple-200 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Langkah Prompt</span>
                  </button>
                </div>

                {/* VISUAL PIPELINE STEPS GRAPH */}
                <div className="space-y-4 max-w-4xl mx-auto py-2">
                  {/* Initial Input Pill */}
                  <div className="flex flex-col items-center">
                    <div className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs font-mono text-zinc-300 shadow-md flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Input Awal Pengguna <code className="text-purple-400 font-bold">{'{{input}}'}</code></span>
                    </div>
                    <ArrowDown className="w-4 h-4 text-purple-500/60 my-1.5 stroke-[2.5]" />
                  </div>

                  {/* Steps Loop */}
                  {selectedChain.steps.map((step, idx) => {
                    const isSelected = selectedStepId === step.id;
                    const hasConditions = step.conditions && step.conditions.length > 0;
                    const result = executionRun?.stepResults[step.id];

                    return (
                      <div key={step.id} className="relative flex flex-col items-center">
                        <div
                          onClick={() => {
                            setSelectedStepId(step.id);
                            setActiveTab('step_editor');
                          }}
                          className={`w-full p-4 rounded-xl border transition-all cursor-pointer shadow-lg group relative ${
                            isSelected
                              ? 'bg-purple-950/40 border-purple-500 shadow-purple-500/20'
                              : 'bg-zinc-900/60 border-zinc-800 hover:border-purple-500/50 hover:bg-zinc-900'
                          }`}
                        >
                          {/* Step Header */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-zinc-800/90 border border-zinc-700 flex items-center justify-center font-bold text-xs text-purple-300 shrink-0">
                                {idx + 1}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-sm font-bold text-zinc-100 group-hover:text-purple-300 transition-colors truncate">
                                    {step.name}
                                  </h3>
                                  <span className="px-2 py-0.5 rounded bg-zinc-800/90 text-purple-400 text-[10px] font-mono border border-zinc-700">
                                    var: <strong className="text-purple-300">{`{{${step.id}.output}}`}</strong>
                                  </span>
                                </div>
                                <p className="text-xs text-zinc-400 truncate mt-0.5">
                                  {step.description || 'Langkah inferensi AI'}
                                </p>
                              </div>
                            </div>

                            {/* Actions & Badge */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-1 rounded-md bg-zinc-800/80 text-[10px] font-mono text-zinc-300 border border-zinc-700 uppercase">
                                {step.provider} • {step.model}
                              </span>

                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveStep(step.id, 'up');
                                  }}
                                  disabled={idx === 0}
                                  className="p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                                  title="Pindah ke Atas"
                                >
                                  ↑
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveStep(step.id, 'down');
                                  }}
                                  disabled={idx === selectedChain.steps.length - 1}
                                  className="p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                                  title="Pindah ke Bawah"
                                >
                                  ↓
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteStep(step.id);
                                  }}
                                  className="p-1 text-zinc-400 hover:text-rose-400 transition-colors"
                                  title="Hapus Langkah"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Prompt Template Snippet */}
                          <div className="mt-3 p-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800/80 text-xs font-mono text-zinc-300 line-clamp-2">
                            {step.promptTemplate}
                          </div>

                          {/* Branching Condition Indicator */}
                          {hasConditions && (
                            <div className="mt-3 p-2.5 rounded-lg bg-purple-950/30 border border-purple-800/40 text-xs space-y-1.5">
                              <div className="flex items-center gap-1.5 text-purple-300 font-bold text-[11px] uppercase tracking-wider">
                                <Split className="w-3.5 h-3.5" />
                                <span>Gerbang Percabangan Evaluasi (Evaluation Gate):</span>
                              </div>
                              {step.conditions!.map((c) => (
                                <div key={c.id} className="text-xs text-zinc-300 flex flex-wrap items-center gap-2">
                                  <span>Kriteria: <strong>{c.criterionType}</strong> (<code>{c.targetValue}</code>)</span>
                                  <span className="text-emerald-400 flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Jika True: Menuju <strong>{c.onTrueTargetStepId || 'Next'}</strong>
                                  </span>
                                  <span className="text-rose-400 flex items-center gap-1">
                                    <X className="w-3 h-3" /> Jika False: Menuju <strong>{c.onFalseTargetStepId || 'Next'}</strong>
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Live Status if Available */}
                          {result && (
                            <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono pt-2 border-t border-zinc-800/80">
                              <div className="flex items-center gap-1.5">
                                {result.status === 'completed' ? (
                                  <span className="text-emerald-400 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Selesai ({result.latencyMs}ms)
                                  </span>
                                ) : result.status === 'running' ? (
                                  <span className="text-purple-400 flex items-center gap-1">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Berjalan...
                                  </span>
                                ) : (
                                  <span className="text-rose-400 flex items-center gap-1">
                                    <XCircle className="w-3 h-3" /> Gagal
                                  </span>
                                )}
                              </div>
                              {result.branchDecisionSummary && (
                                <span className="text-purple-300 truncate max-w-md text-[10px]">
                                  {result.branchDecisionSummary}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Connector Down Arrow */}
                        {idx < selectedChain.steps.length - 1 && (
                          <div className="flex flex-col items-center my-1.5">
                            <ArrowDown className="w-4 h-4 text-purple-500/60 stroke-[2.5]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: STEP EDITOR (DETAILED FORM & DYNAMIC VARIABLES) */}
            {activeTab === 'step_editor' && selectedStep && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-zinc-100">
                        Edit Langkah: {selectedStep.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800 text-purple-300 font-mono text-xs">
                        ID: {selectedStep.id}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Konfigurasikan model AI, system instruction, template prompt dinamis, dan kriteria percabangan gate.
                    </p>
                  </div>

                  {/* Step Navigator Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">Pilih Langkah:</span>
                    <select
                      value={selectedStepId}
                      onChange={(e) => setSelectedStepId(e.target.value)}
                      className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-200"
                    >
                      {selectedChain.steps.map((s, idx) => (
                        <option key={s.id} value={s.id}>
                          {idx + 1}. {s.name} ({s.id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* LEFT COLUMN: IDENTITY & MODEL SETTINGS */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">Nama Langkah</label>
                      <input
                        type="text"
                        value={selectedStep.name}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { name: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-750 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">Variable Identifier (ID)</label>
                      <input
                        type="text"
                        value={selectedStep.id}
                        onChange={(e) => {
                          const cleanId = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
                          handleUpdateStep(selectedStep.id, { id: cleanId });
                          setSelectedStepId(cleanId);
                        }}
                        className="w-full bg-zinc-900 border border-zinc-750 rounded-lg px-3 py-2 text-xs font-mono text-purple-300 focus:outline-none focus:border-purple-500"
                      />
                      <span className="text-[10px] text-zinc-500 block">
                        Dapat dipanggil di langkah lain sebagai <code className="text-purple-400 font-bold">{`{{${selectedStep.id}.output}}`}</code>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">Provider AI</label>
                        <select
                          value={selectedStep.provider}
                          onChange={(e) => handleUpdateStep(selectedStep.id, { provider: e.target.value as AIProvider })}
                          className="w-full bg-zinc-900 border border-zinc-750 rounded-lg px-2.5 py-2 text-xs text-zinc-100"
                        >
                          <option value="gemini">Google Gemini</option>
                          <option value="llamacpp">Llama.cpp Local</option>
                          <option value="openai">OpenAI</option>
                          <option value="anthropic">Anthropic Claude</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">Model AI</label>
                        <input
                          type="text"
                          value={selectedStep.model}
                          onChange={(e) => handleUpdateStep(selectedStep.id, { model: e.target.value })}
                          className="w-full bg-zinc-900 border border-zinc-750 rounded-lg px-2.5 py-2 text-xs text-zinc-100 font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                        <span>Temperature</span>
                        <span className="text-purple-400 font-bold">{selectedStep.temperature ?? 0.3}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={selectedStep.temperature ?? 0.3}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { temperature: parseFloat(e.target.value) })}
                        className="w-full accent-purple-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">System Instruction (Persona)</label>
                      <textarea
                        value={selectedStep.systemInstruction || ''}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { systemInstruction: e.target.value })}
                        rows={4}
                        placeholder="Instruksikan persona AI untuk langkah ini..."
                        className="w-full bg-zinc-900 border border-zinc-750 rounded-lg p-2.5 text-xs text-zinc-200 focus:outline-none focus:border-purple-500 font-sans resize-none"
                      />
                    </div>
                  </div>

                  {/* CENTER & RIGHT COLUMN: PROMPT TEMPLATE & BRANCHING GATES */}
                  <div className="lg:col-span-2 space-y-5">
                    {/* Prompt Template Box with Helper Chips */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-bold">
                          Prompt Template (Dukungan Variabel Dinamis)
                        </label>
                        <span className="text-[11px] text-purple-400 font-mono">
                          Klik chip variabel di bawah untuk menyisipkan ke prompt:
                        </span>
                      </div>

                      {/* Variable Quick Insert Chips */}
                      <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-zinc-900/90 border border-zinc-800">
                        <button
                          type="button"
                          onClick={() => handleInsertVariable('{{input}}')}
                          className="px-2 py-1 rounded bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-purple-200 text-xs font-mono flex items-center gap-1 transition-colors"
                          title="Sisipkan input awal user"
                        >
                          <Plus className="w-3 h-3 text-purple-400" />
                          <span>{`{{input}}`}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleInsertVariable('{{all_previous}}')}
                          className="px-2 py-1 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-200 text-xs font-mono flex items-center gap-1 transition-colors"
                          title="Sisipkan seluruh output langkah yang telah selesai"
                        >
                          <Plus className="w-3 h-3 text-indigo-400" />
                          <span>{`{{all_previous}}`}</span>
                        </button>

                        {selectedChain.steps
                          .filter((s) => s.id !== selectedStep.id)
                          .map((otherStep) => (
                            <button
                              key={otherStep.id}
                              type="button"
                              onClick={() => handleInsertVariable(`{{${otherStep.id}.output}}`)}
                              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-mono flex items-center gap-1 transition-colors"
                              title={`Sisipkan output dari langkah: ${otherStep.name}`}
                            >
                              <Plus className="w-3 h-3 text-emerald-400" />
                              <span>{`{{${otherStep.id}.output}}`}</span>
                            </button>
                          ))}
                      </div>

                      <textarea
                        ref={promptTextareaRef}
                        value={selectedStep.promptTemplate}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { promptTemplate: e.target.value })}
                        rows={7}
                        placeholder="Tuliskan prompt untuk langkah ini. Gunakan {{input}} atau {{step_1.output}} untuk menghubungkan hasil."
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-purple-500 rounded-xl p-3.5 text-xs text-zinc-100 font-mono focus:outline-none focus:ring-1 focus:ring-purple-500/30 leading-relaxed resize-y"
                      />
                    </div>

                    {/* EVALUATION CRITERIA & BRANCHING GATE BUILDER */}
                    <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-800/40 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Split className="w-4 h-4 text-purple-400" />
                          <h4 className="text-xs font-bold text-purple-200 uppercase tracking-wider">
                            Gerbang Evaluasi & Percabangan Otomatis (Branching Gate)
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newCond: ChainBranchCondition = {
                              id: `cond_${Date.now()}`,
                              name: 'Aturan Evaluasi Output',
                              criterionType: 'contains',
                              targetValue: 'STATUS: APPROVED',
                              onTrueAction: 'jump_to_step',
                              onTrueTargetStepId: selectedChain.steps.find((s) => s.id !== selectedStep.id)?.id,
                              onFalseAction: 'jump_to_step',
                              onFalseTargetStepId: selectedChain.steps.find((s) => s.id !== selectedStep.id)?.id,
                            };
                            const existing = selectedStep.conditions || [];
                            handleUpdateStep(selectedStep.id, { conditions: [...existing, newCond] });
                          }}
                          className="px-2.5 py-1 rounded bg-purple-600/40 hover:bg-purple-600/60 border border-purple-500/50 text-purple-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tambah Kriteria Gate</span>
                        </button>
                      </div>

                      {(!selectedStep.conditions || selectedStep.conditions.length === 0) ? (
                        <div className="text-center py-4 bg-zinc-900/40 border border-zinc-850 rounded-lg text-xs text-zinc-500 italic">
                          Langkah ini mengalir sekuensial normal ke langkah berikutnya. Klik "Tambah Kriteria Gate" jika ingin membuat cabang kondisi otomatis.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {selectedStep.conditions.map((cond, cIdx) => (
                            <div key={cond.id} className="p-3 bg-zinc-900/80 border border-purple-900/50 rounded-xl space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-purple-300">
                                  Kondisi #{cIdx + 1}: {cond.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = selectedStep.conditions!.filter((c) => c.id !== cond.id);
                                    handleUpdateStep(selectedStep.id, { conditions: updated });
                                  }}
                                  className="text-zinc-500 hover:text-rose-400 transition-colors"
                                  title="Hapus Kondisi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label className="text-[10px] font-mono text-zinc-400 block mb-1">Tipe Evaluator</label>
                                  <select
                                    value={cond.criterionType}
                                    onChange={(e) => {
                                      const updated = selectedStep.conditions!.map((c) =>
                                        c.id === cond.id ? { ...c, criterionType: e.target.value as any } : c
                                      );
                                      handleUpdateStep(selectedStep.id, { conditions: updated });
                                    }}
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-xs text-zinc-200"
                                  >
                                    <option value="contains">Teks Mengandung (Contains)</option>
                                    <option value="not_contains">Bebas Dari (Not Contains)</option>
                                    <option value="regex_match">Pencocokan Regex</option>
                                    <option value="numeric_score">Ambang Skor Angka (Score)</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="text-[10px] font-mono text-zinc-400 block mb-1">Nilai Target Evaluasi</label>
                                  <input
                                    type="text"
                                    value={cond.targetValue}
                                    onChange={(e) => {
                                      const updated = selectedStep.conditions!.map((c) =>
                                        c.id === cond.id ? { ...c, targetValue: e.target.value } : c
                                      );
                                      handleUpdateStep(selectedStep.id, { conditions: updated });
                                    }}
                                    placeholder="misal: SECURITY_STATUS: SECURE atau 80"
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-xs text-zinc-200 font-mono"
                                  />
                                </div>

                                {cond.criterionType === 'numeric_score' && (
                                  <div>
                                    <label className="text-[10px] font-mono text-zinc-400 block mb-1">Operator</label>
                                    <select
                                      value={cond.operator || '>='}
                                      onChange={(e) => {
                                        const updated = selectedStep.conditions!.map((c) =>
                                          c.id === cond.id ? { ...c, operator: e.target.value as any } : c
                                        );
                                        handleUpdateStep(selectedStep.id, { conditions: updated });
                                      }}
                                      className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-xs text-zinc-200"
                                    >
                                      <option value=">=">&gt;= (Lebih besar sama dengan)</option>
                                      <option value="<=">&lt;= (Lebih kecil sama dengan)</option>
                                      <option value="==">== (Sama persis)</option>
                                      <option value="!=">!= (Tidak sama)</option>
                                    </select>
                                  </div>
                                )}
                              </div>

                              {/* Branching Actions Route */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-zinc-800/60 text-xs">
                                <div className="p-2 bg-emerald-950/30 border border-emerald-800/40 rounded-lg space-y-1.5">
                                  <span className="text-emerald-300 font-bold flex items-center gap-1">
                                    <Check className="w-3.5 h-3.5" /> Jika Evaluasi TRUE (Lolos)
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={cond.onTrueAction}
                                      onChange={(e) => {
                                        const updated = selectedStep.conditions!.map((c) =>
                                          c.id === cond.id ? { ...c, onTrueAction: e.target.value as any } : c
                                        );
                                        handleUpdateStep(selectedStep.id, { conditions: updated });
                                      }}
                                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200"
                                    >
                                      <option value="jump_to_step">Lompat ke Langkah Khusus</option>
                                      <option value="next">Lanjut ke Langkah Berikutnya</option>
                                      <option value="terminate_success">Selesai (Sukses Berhenti)</option>
                                    </select>

                                    {cond.onTrueAction === 'jump_to_step' && (
                                      <select
                                        value={cond.onTrueTargetStepId || ''}
                                        onChange={(e) => {
                                          const updated = selectedStep.conditions!.map((c) =>
                                            c.id === cond.id ? { ...c, onTrueTargetStepId: e.target.value } : c
                                          );
                                          handleUpdateStep(selectedStep.id, { conditions: updated });
                                        }}
                                        className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-emerald-300 font-mono"
                                      >
                                        <option value="">-- Pilih Langkah --</option>
                                        {selectedChain.steps.map((s) => (
                                          <option key={s.id} value={s.id}>
                                            {s.name} ({s.id})
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                </div>

                                <div className="p-2 bg-rose-950/30 border border-rose-800/40 rounded-lg space-y-1.5">
                                  <span className="text-rose-300 font-bold flex items-center gap-1">
                                    <X className="w-3.5 h-3.5" /> Jika Evaluasi FALSE (Gagal / Berbeda)
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={cond.onFalseAction}
                                      onChange={(e) => {
                                        const updated = selectedStep.conditions!.map((c) =>
                                          c.id === cond.id ? { ...c, onFalseAction: e.target.value as any } : c
                                        );
                                        handleUpdateStep(selectedStep.id, { conditions: updated });
                                      }}
                                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200"
                                    >
                                      <option value="jump_to_step">Lompat ke Langkah Khusus</option>
                                      <option value="next">Lanjut ke Langkah Berikutnya</option>
                                      <option value="terminate_fail">Hentikan Rantai (Gagal)</option>
                                    </select>

                                    {cond.onFalseAction === 'jump_to_step' && (
                                      <select
                                        value={cond.onFalseTargetStepId || ''}
                                        onChange={(e) => {
                                          const updated = selectedStep.conditions!.map((c) =>
                                            c.id === cond.id ? { ...c, onFalseTargetStepId: e.target.value } : c
                                          );
                                          handleUpdateStep(selectedStep.id, { conditions: updated });
                                        }}
                                        className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-rose-300 font-mono"
                                      >
                                        <option value="">-- Pilih Langkah --</option>
                                        {selectedChain.steps.map((s) => (
                                          <option key={s.id} value={s.id}>
                                            {s.name} ({s.id})
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: LIVE RUN & STEP DEBUGGER */}
            {activeTab === 'execution_debugger' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Input Payload Bar */}
                <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-bold flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-purple-400" />
                      <span>Input Payload Awal</span>
                    </label>

                    {/* Quick Load Buttons */}
                    <div className="flex items-center gap-1.5">
                      {activeArtifacts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const code = activeArtifacts[0]?.code || '';
                            if (code) setInputPayload(code);
                          }}
                          className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono transition-colors"
                          title="Muat kode dari Artifact yang aktif di editor"
                        >
                          + Kode Artifact ({activeArtifacts[0]?.filename || 'File'})
                        </button>
                      )}

                      {activeSessionMessages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const lastUserMsg = [...activeSessionMessages].reverse().find((m) => m.role === 'user');
                            if (lastUserMsg?.content) setInputPayload(lastUserMsg.content);
                          }}
                          className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono transition-colors"
                          title="Muat pesan user terakhir dari chat"
                        >
                          + Pesan Chat Terakhir
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setInputPayload(selectedChain.defaultInput || '')}
                        className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono transition-colors"
                      >
                        Reset Preset
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={inputPayload}
                    onChange={(e) => setInputPayload(e.target.value)}
                    rows={4}
                    placeholder="Masukkan data, prompt, atau kode awal yang akan diproses oleh rantai..."
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-purple-500 rounded-xl p-3 text-xs text-zinc-100 font-mono focus:outline-none resize-y"
                  />

                  {/* Execution Control Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleExecuteFullChain}
                        disabled={isRunning || !inputPayload.trim()}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-md flex items-center gap-2 transition-all active:scale-95"
                      >
                        {isRunning ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Menjalankan Rantai...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>Mulai Eksekusi Rantai</span>
                          </>
                        )}
                      </button>

                      {executionRun && (
                        <button
                          onClick={() => setExecutionRun(null)}
                          className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                          title="Reset Log Eksekusi"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Log</span>
                        </button>
                      )}
                    </div>

                    {executionRun && (
                      <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                        <span>Total Latensi: <strong className="text-purple-300">{executionRun.totalLatencyMs || 0}ms</strong></span>
                        <span>Estimasi Token: <strong className="text-emerald-300">{executionRun.totalTokensUsed || 0}</strong></span>
                        <span>Langkah: <strong className="text-indigo-300">{executionRun.executionPath.length}</strong></span>
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP-BY-STEP EXECUTION RESULTS */}
                {!executionRun ? (
                  <div className="p-8 text-center bg-zinc-900/30 border border-zinc-800/60 rounded-2xl space-y-2">
                    <PlayCircle className="w-10 h-10 text-purple-400/50 mx-auto" />
                    <h4 className="text-sm font-bold text-zinc-300">Belum Ada Eksekusi Aktif</h4>
                    <p className="text-xs text-zinc-500 max-w-md mx-auto">
                      Masukkan teks/kode di atas lalu klik "Mulai Eksekusi Rantai" untuk melihat inferensi AI bertingkat dan alur percabangan real-time.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-2">
                        <span>Jalur Eksekusi (Execution Path):</span>
                        <div className="flex items-center gap-1 font-mono text-purple-300">
                          {executionRun.executionPath.map((stepId, i) => (
                            <React.Fragment key={stepId + i}>
                              <span className="px-1.5 py-0.5 rounded bg-purple-950 border border-purple-800 text-[10px]">
                                {stepId}
                              </span>
                              {i < executionRun.executionPath.length - 1 && <span>→</span>}
                            </React.Fragment>
                          ))}
                        </div>
                      </h4>

                      {/* Send Final Output to Chat / Artifact Buttons */}
                      {executionRun.finalOutput && (
                        <div className="flex items-center gap-2">
                          {onApplyChainOutputToChat && (
                            <button
                              onClick={() => {
                                onApplyChainOutputToChat(
                                  executionRun.finalOutput || '',
                                  selectedChain.name
                                );
                                setAppliedToChatNotice(true);
                                setTimeout(() => setAppliedToChatNotice(false), 3000);
                              }}
                              className="px-3 py-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-indigo-200 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{appliedToChatNotice ? 'Terkirim ke Chat!' : 'Kirim Output ke Chat'}</span>
                            </button>
                          )}

                          {onCreateArtifactFromOutput && (
                            <button
                              onClick={() => {
                                onCreateArtifactFromOutput(
                                  `chain_${selectedChain.id}_output.md`,
                                  executionRun.finalOutput || '',
                                  'markdown'
                                );
                              }}
                              className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/50 text-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Simpan Sebagai Artifact</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Step Cards with Live Results */}
                    {executionRun.executionPath.map((stepId, idx) => {
                      const res = executionRun.stepResults[stepId];
                      const isCurrentlyActive = executionRun.currentStepId === stepId && isRunning;
                      if (!res) return null;

                      return (
                        <div
                          key={stepId + idx}
                          className={`p-4 rounded-xl border transition-all ${
                            res.status === 'completed'
                              ? 'bg-zinc-900/80 border-purple-900/40'
                              : res.status === 'running'
                              ? 'bg-purple-950/30 border-purple-500 animate-pulse'
                              : 'bg-rose-950/20 border-rose-800/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded bg-purple-900/60 border border-purple-700/60 text-purple-300 text-xs font-bold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <span className="text-sm font-bold text-zinc-100">{res.stepName}</span>
                              <span className="text-xs font-mono text-purple-400">({res.stepId})</span>
                            </div>

                            <div className="flex items-center gap-2">
                              {res.latencyMs !== undefined && (
                                <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-purple-400" />
                                  {res.latencyMs}ms
                                </span>
                              )}
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(res.rawOutput);
                                  setCopiedOutputStepId(res.stepId);
                                  setTimeout(() => setCopiedOutputStepId(null), 2000);
                                }}
                                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs flex items-center gap-1"
                                title="Salin Output Langkah Ini"
                              >
                                {copiedOutputStepId === res.stepId ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    <span className="text-[10px] text-emerald-300">Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span className="text-[10px]">Salin</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Branch Decision Summary Pill */}
                          {res.branchDecisionSummary && (
                            <div className="mb-2 p-2 rounded-lg bg-purple-950/60 border border-purple-800 text-xs font-mono text-purple-200 flex items-center gap-2">
                              <Split className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                              <span>{res.branchDecisionSummary}</span>
                            </div>
                          )}

                          {/* Output Display */}
                          {res.rawOutput ? (
                            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80 text-xs font-mono text-zinc-200 whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed">
                              {res.rawOutput}
                            </div>
                          ) : isCurrentlyActive ? (
                            <div className="p-4 text-center text-xs text-purple-300 flex items-center justify-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Menggenerasi respons inferensi...</span>
                            </div>
                          ) : res.error ? (
                            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-xs text-rose-300 font-mono">
                              Error: {res.error}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
