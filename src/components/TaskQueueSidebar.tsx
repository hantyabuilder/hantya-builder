import React, { useState } from 'react';
import { Play, Clock, GripVertical } from 'lucide-react';

interface Task {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

export const TaskQueueSidebar: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', name: 'Generate UI Component', status: 'running' },
    { id: '2', name: 'Database Migration', status: 'pending' },
    { id: '3', name: 'Security Audit', status: 'pending' },
  ]);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const handleDragStart = (idx: number) => {
    setDraggingIdx(idx);
  };

  const handleDragOver = (idx: number) => {
    if (draggingIdx === null || draggingIdx === idx) return;
    const newTasks = [...tasks];
    const draggedTask = newTasks[draggingIdx];
    newTasks.splice(draggingIdx, 1);
    newTasks.splice(idx, 0, draggedTask);
    setTasks(newTasks);
    setDraggingIdx(idx);
  };

  const handleDragEnd = () => {
    setDraggingIdx(null);
  };

  return (
    <div className="space-y-4 text-xs font-sans">
      <div className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest pl-1">Global Task Queue</div>
      <div className="space-y-2">
        {tasks.map((task, idx) => (
          <div
            key={task.id}
            draggable
            onDragStart={() => handleDragStart(idx)}
            onDragOver={() => handleDragOver(idx)}
            onDragEnd={handleDragEnd}
            className={`p-3 rounded-lg border bg-zinc-900/60 ${
              task.status === 'running' ? 'border-indigo-500/50' : 'border-zinc-800'
            } cursor-grab flex items-center gap-3 active:opacity-50`}
          >
            <GripVertical className="w-4 h-4 text-zinc-600" />
            <div className={`p-1.5 rounded-full ${
              task.status === 'running' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-zinc-800 text-zinc-400'
            }`}>
              {task.status === 'running' ? <Play className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
            </div>
            <div className="flex-1 font-medium text-zinc-200">{task.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
