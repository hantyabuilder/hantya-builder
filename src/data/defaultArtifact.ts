import { CodeArtifact } from '../types';

const codeString = `import React, { useState } from 'react';

export default function SEMPATINDashboard() {
  const [count, setCount] = useState(1);
  const [activeTab, setActiveTab] = useState('features');
  const [tasks, setTasks] = useState([
    { id: 1, text: 'Gunakan Prompt AI untuk membuat aplikasi web', done: true },
    { id: 2, text: 'Live Code & Live Web Preview Split-View Aktif', done: true },
    { id: 3, text: 'Ubah kode dan lihat eksekusi visual langsung', done: false },
  ]);

  return (
    <div className="p-6 max-w-xl mx-auto bg-zinc-900 text-zinc-100 rounded-2xl border border-zinc-800 shadow-2xl font-sans my-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20">
            S
          </div>
          <div>
            <h2 className="text-lg font-bold bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
              SEMPATIN Live Web Workspace
            </h2>
            <p className="text-xs text-zinc-400 font-mono">Eksekusi Kode & Pratinjau Interaktif</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Preview Active
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mt-4 p-1 bg-zinc-950 rounded-xl border border-zinc-800/80">
        <button
          onClick={() => setActiveTab('features')}
          className={activeTab === 'features' ? 'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all bg-indigo-600 text-white shadow-sm' : 'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all text-zinc-400 hover:text-zinc-200'}
        >
          Widget Demo
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={activeTab === 'tasks' ? 'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all bg-indigo-600 text-white shadow-sm' : 'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all text-zinc-400 hover:text-zinc-200'}
        >
          Daftar Tugas
        </button>
      </div>

      {/* Main Content Area */}
      {activeTab === 'features' ? (
        <div className="mt-5 space-y-4">
          <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-400 font-mono">Komponen Interaktif Counter</p>
              <p className="text-3xl font-bold text-indigo-400 mt-1">{count}</p>
            </div>
            <button
              onClick={() => setCount(count + 1)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-all shadow-md hover:shadow-indigo-500/20 active:scale-95 cursor-pointer"
            >
              + Klik Tambah Counter
            </button>
          </div>

          <div className="p-4 bg-indigo-950/30 border border-indigo-800/40 rounded-xl">
            <h4 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider font-mono">Status Sistem</h4>
            <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
              Panel preview dan kode secara otomatis aktif dalam tampilan split-view. Setiap kode React/HTML yang dihasilkan AI dapat dieksekusi secara otomatis di sini.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          <p className="text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Checklist Interaktif</p>
          {tasks.map((t) => (
            <div
              key={t.id}
              onClick={() => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
              className="flex items-center gap-3 p-3 bg-zinc-950 hover:bg-zinc-800/50 rounded-xl border border-zinc-800 cursor-pointer transition-colors"
            >
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => {}}
                className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
              />
              <span className={t.done ? 'text-xs line-through text-zinc-500' : 'text-xs text-zinc-200'}>
                {t.text}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}`;

export const DEFAULT_STARTER_ARTIFACT: CodeArtifact = {
  id: 'art_default_sempatin_app',
  filename: 'SEMPATINDashboard.tsx',
  language: 'tsx',
  code: codeString,
};
