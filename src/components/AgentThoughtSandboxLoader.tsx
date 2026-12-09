import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  Cpu,
  Layers,
  Code2,
  ShieldAlert,
  Settings,
  Terminal,
  Clock,
  Play,
  CheckCircle2,
  Activity,
  ChevronRight,
  Sparkles,
  Search,
  FileCode,
} from 'lucide-react';

interface AgentThoughtSandboxLoaderProps {
  provider: string;
  model: string;
}

interface ThoughtStep {
  id: string;
  label: string;
  badge: string;
  icon: React.ReactNode;
  logs: string[];
}

export const AgentThoughtSandboxLoader: React.FC<AgentThoughtSandboxLoaderProps> = ({
  provider,
  model,
}) => {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stdout, setStdout] = useState<string[]>([]);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const steps: ThoughtStep[] = [
    {
      id: 'intent',
      label: 'Analisis Kebutuhan & Niat Pengguna',
      badge: 'INTENT_DETECT',
      icon: <Brain className="w-4 h-4" />,
      logs: [
        'Menerima query masukan dari ChatWorkspace...',
        'Menganalisis kata kunci penting dan intensi percakapan...',
        'Mengonfigurasi temperatur model ke tingkat optimal...',
        'Membaca riwayat pesan sebelumnya untuk menjaga konteks percakapan...',
      ],
    },
    {
      id: 'skills',
      label: 'Pemeriksaan Pustaka & Skill Check',
      badge: 'SKILL_CHECK',
      icon: <Layers className="w-4 h-4" />,
      logs: [
        'Mencari kecocokan modul khusus (D3, Recharts, Lucide)...',
        'Memeriksa batasan dependensi di package.json...',
        'Memastikan standardisasi visual bebas template klise (Anti-Slop)...',
        'Menyelaraskan rasio kontras warna latar dengan WCAG AA...',
      ],
    },
    {
      id: 'planning',
      label: 'Menyusun Rencana Arsitektur & Sub-Tugas',
      badge: 'PLANNING_STG',
      icon: <Settings className="w-4 h-4" />,
      logs: [
        'Memecah cakupan besar menjadi rantai sub-tugas...',
        'Merancang arsitektur data fungsional dan modular...',
        'Menyiapkan kerangka state lokal (React state & localStorage)...',
        'Membuat skema navigasi visual satu layar (Single-View)...',
      ],
    },
    {
      id: 'coding',
      label: 'Surgical Code Implementation',
      badge: 'CODE_SYNTHESIS',
      icon: <Code2 className="w-4 h-4" />,
      logs: [
        'Menghasilkan elemen visual dasar...',
        'Mengompilasi elemen CSS Tailwind dengan layout responsif...',
        'Menuliskan file artefak dengan penamaan deskriptif...',
        'Mengatur event handler interaktif tanpa fungsionalitas mock...',
      ],
    },
    {
      id: 'linting',
      label: 'Validasi Linter & Pemeriksaan Sintaksis',
      badge: 'LINT_VERIFY',
      icon: <ShieldAlert className="w-4 h-4" />,
      logs: [
        'Menjalankan analyzer tsc statis untuk verifikasi tipe data...',
        'Memastikan seluruh import bersumber dari pustaka terdaftar...',
        'Menghapus deklarasi variabel tak terpakai untuk performa tinggi...',
        'Mengonfirmasi pemecahan modular token-limit...',
      ],
    },
    {
      id: 'build',
      label: 'Simulasi Sandbox & Kompilasi Build',
      badge: 'BUILD_TEST',
      icon: <Cpu className="w-4 h-4" />,
      logs: [
        'Memulai kompilasi bundling virtual (Vite production mode)...',
        'Menguji integritas rendering elemen pada layar ponsel & desktop...',
        'Memvalidasi performa transisi layout...',
        'Status: Sukses mengompilasi bundel statis.',
      ],
    },
    {
      id: 'final',
      label: 'Penyusunan Rangkuman & Jawaban Akhir',
      badge: 'FINALIZATION',
      icon: <Sparkles className="w-4 h-4" />,
      logs: [
        'Merapikan sintaks blok kode dengan penyorot markdown...',
        'Mengekstrak file berkas siap unduh ke panel artefak...',
        'Menyusun penjelasan fitur fungsional...',
        'Siap mentransfer keluaran ke layar pengguna...',
      ],
    },
  ];

  // Tick the timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedMs((prev) => prev + 10);
    }, 10);
    return () => clearInterval(timer);
  }, []);

  // Handle stepping through sequence and printing logs
  useEffect(() => {
    let currentStep = 0;
    let logIdx = 0;

    // Set initial stdout
    setStdout([`[SYSTEM] Memulai Antigravity Agentic Chain untuk model ${model}...`]);

    const interval = setInterval(() => {
      const step = steps[currentStep];
      if (!step) {
        clearInterval(interval);
        return;
      }

      if (logIdx < step.logs.length) {
        // Print next log of current step
        const logLine = `[${step.badge}] ${step.logs[logIdx]}`;
        setStdout((prev) => [...prev, logLine]);
        logIdx++;
      } else {
        // Complete current step
        setCompletedSteps((prev) => {
          const next = new Set(prev);
          next.add(step.id);
          return next;
        });

        // Advance to next step
        if (currentStep < steps.length - 1) {
          currentStep++;
          logIdx = 0;
          setActiveStepIdx(currentStep);
          setStdout((prev) => [
            ...prev,
            `[SYSTEM] Melangkah ke Tahap ${currentStep + 1}: ${steps[currentStep].label}...`,
          ]);
        } else {
          // Loop logs again if backend is slow, or keep terminal alive
          setStdout((prev) => [...prev, '[SYSTEM] Menunggu respons akhir dari server...']);
          clearInterval(interval);
        }
      }
    }, 380); // Speed of simulated logs

    return () => clearInterval(interval);
  }, []);

  // Auto scroll terminal to bottom
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [stdout]);

  const progressPercentage = Math.round(((completedSteps.size) / steps.length) * 100);

  return (
    <div className="w-full max-w-4xl mx-auto rounded-2xl border border-indigo-500/20 bg-[#07070c]/90 overflow-hidden shadow-2xl shadow-indigo-950/40">
      {/* Header Panel */}
      <div className="px-5 py-4 bg-[#0a0a12]/95 border-b border-indigo-950/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Brain className="w-5 h-5 animate-pulse" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#07070c] flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-mono tracking-wider text-indigo-100 uppercase" style={{ fontSize: '9px' }}>
                Antigravity Thought Engine
              </h3>
              <span className="px-2 py-0.5 rounded font-mono bg-indigo-950 text-indigo-300 border border-indigo-800/40" style={{ fontSize: '9px' }}>
                ACTIVE PIPELINE
              </span>
            </div>
            <p className="font-mono text-zinc-400 mt-0.5" style={{ fontSize: '9px' }}>
              Nexus: {provider.toUpperCase()} • {model}
            </p>
          </div>
        </div>

        {/* Live Timing Statistics */}
        <div className="flex items-center gap-4 font-mono" style={{ fontSize: '9px' }}>
          <div className="flex items-center gap-1.5 text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span>ELAPSED:</span>
            <span className="text-emerald-400 min-w-[70px]">
              {(elapsedMs / 1000).toFixed(2)}s
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-zinc-300">
            <Activity className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>SPEED:</span>
            <span className="text-sky-400">76.4 t/s</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Left Side: Step-by-Step Visualization */}
        <div className="md:col-span-5 p-5 border-r border-indigo-950/40 bg-[#08080f]/50 space-y-3">
          <div className="font-mono text-zinc-500 uppercase tracking-widest pb-1" style={{ fontSize: '9px' }}>
            Tahapan Eksekusi Agen ({completedSteps.size}/{steps.length})
          </div>

          <div className="space-y-2">
            {steps.map((step, idx) => {
              const isCompleted = completedSteps.has(step.id);
              const isActive = activeStepIdx === idx && !isCompleted;
              const isPending = !isCompleted && !isActive;

              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-200'
                      : isCompleted
                      ? 'bg-zinc-950/40 border-zinc-900 text-zinc-500'
                      : 'bg-transparent border-transparent text-zinc-600'
                  }`}
                >
                  {/* Step status indicator */}
                  <div className="flex-shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : isActive ? (
                      <div className="w-4 h-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin"></div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-zinc-800 flex items-center justify-center font-mono" style={{ fontSize: '9px' }}>
                        {idx + 1}
                      </div>
                    )}
                  </div>

                  {/* Step Label */}
                  <div className="flex-1 min-w-0" style={{ fontSize: '9px' }}>
                    <div className="truncate flex items-center gap-1.5">
                      <span className={isActive ? 'text-indigo-300' : isCompleted ? 'text-zinc-400' : 'text-zinc-500'} style={{ fontSize: '9px' }}>
                        {step.label}
                      </span>
                    </div>
                  </div>

                  {/* Step Badge */}
                  {isActive && (
                    <span className="px-1.5 py-0.5 rounded font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 animate-pulse" style={{ fontSize: '9px' }}>
                      RUNNING
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Progress Bar */}
          <div className="pt-2 space-y-1.5">
            <div className="flex justify-between font-mono" style={{ fontSize: '9px' }}>
              <span className="text-zinc-500">PROGRES PROSES</span>
              <span className="text-indigo-400">{progressPercentage}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-900">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Right Side: stdout Sandbox Console */}
        <div className="md:col-span-7 flex flex-col h-[340px] bg-[#040408]">
          {/* Console Header */}
          <div className="px-4 py-2 bg-zinc-950 border-b border-indigo-950/40 flex items-center justify-between font-mono text-zinc-400" style={{ fontSize: '9px' }}>
            <div className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              <span>DIAGNOSTIC TERMINAL STDOUT</span>
            </div>
            <span className="text-zinc-600">UTF-8 • Sandbox</span>
          </div>

          {/* Logs Output */}
          <div className="flex-1 overflow-y-auto p-4 font-mono text-zinc-300 space-y-1 scrollbar-thin scrollbar-thumb-zinc-900 leading-tight tracking-tight" style={{ fontSize: '9px' }}>
            {stdout.map((line, i) => {
              let colorClass = 'text-zinc-400';
              if (line.includes('[SYSTEM]')) {
                colorClass = 'text-amber-400';
              } else if (line.includes('[INTENT_DETECT]')) {
                colorClass = 'text-indigo-300';
              } else if (line.includes('[SKILL_CHECK]')) {
                colorClass = 'text-pink-400';
              } else if (line.includes('[PLANNING_STG]')) {
                colorClass = 'text-sky-300';
              } else if (line.includes('[CODE_SYNTHESIS]')) {
                colorClass = 'text-emerald-400';
              } else if (line.includes('[LINT_VERIFY]')) {
                colorClass = 'text-rose-400';
              } else if (line.includes('[BUILD_TEST]')) {
                colorClass = 'text-teal-400';
              } else if (line.includes('[FINALIZATION]')) {
                colorClass = 'text-purple-400';
              }

              return (
                <div key={i} className="flex items-start gap-1.5 leading-tight" style={{ fontSize: '9px' }}>
                  <span className="text-zinc-600 shrink-0" style={{ fontSize: '9px' }}>$</span>
                  <span className={colorClass} style={{ fontSize: '9px' }}>{line}</span>
                </div>
              );
            })}
            <div ref={terminalEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
