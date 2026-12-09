import React, { useState, useEffect } from 'react';
import { X, Merge, CheckCircle } from 'lucide-react';
import { ChatSession } from '../types';

export const SessionMergerModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onMerged: () => void;
}> = ({ isOpen, onClose, onMerged }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newTitle, setNewTitle] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetch('/api/db/sessions')
        .then(res => res.json())
        .then(data => setSessions(data.sessions));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleSession = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(sid => sid !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleMerge = async () => {
    if (selectedIds.length < 2 || !newTitle) return;
    await fetch('/api/db/merge-sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionIds: selectedIds, title: newTitle }),
      headers: { 'Content-Type': 'application/json' }
    });
    onMerged();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-[#0a0a0c] border border-zinc-800 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden max-h-[80vh]">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800/80">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Merge className="w-4 h-4 text-indigo-400" />
            Session Merger
          </h2>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 space-y-4 flex-1 overflow-y-auto">
          <input
            type="text"
            placeholder="New Merged Session Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-sm text-zinc-100"
          />
          
          <div className="space-y-2">
            {sessions.map(s => (
              <button
                key={s.id}
                onClick={() => toggleSession(s.id)}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  selectedIds.includes(s.id)
                    ? 'bg-indigo-900/20 border-indigo-500'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-zinc-200">{s.title}</span>
                  {selectedIds.includes(s.id) && <CheckCircle className="w-4 h-4 text-indigo-400" />}
                </div>
                <div className="text-[10px] text-zinc-500">{s.messages.length} messages</div>
              </button>
            ))}
          </div>
        </div>
        
        <div className="p-4 border-t border-zinc-800/80 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-zinc-400">Cancel</button>
          <button 
            onClick={handleMerge}
            disabled={selectedIds.length < 2 || !newTitle}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold disabled:opacity-50"
          >
            Merge Sessions
          </button>
        </div>
      </div>
    </div>
  );
};
