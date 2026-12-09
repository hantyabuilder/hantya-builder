export interface TaskItem {
  id: string;
  title: string;
  type: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
}

export class CliTaskQueueManager {
  private static tasks: TaskItem[] = [];

  public static addTask(title: string, type: string = 'AgentTask'): TaskItem {
    const task: TaskItem = {
      id: `task_${Math.random().toString(36).substring(2, 8)}`,
      title,
      type,
      status: 'RUNNING',
      createdAt: new Date().toLocaleTimeString()
    };
    this.tasks.push(task);
    if (this.tasks.length > 50) this.tasks.shift();
    return task;
  }

  public static updateTaskStatus(id: string, status: 'COMPLETED' | 'FAILED'): void {
    const t = this.tasks.find(x => x.id === id);
    if (t) t.status = status;
  }

  public static formatTaskQueue(): string {
    if (this.tasks.length === 0) {
      return '📋 Task queue is empty.';
    }
    let out = '📋 AGENT TASK QUEUE STATUS:\n';
    out += '────────────────────────────────────────────────────────────────────────\n';
    for (const t of this.tasks) {
      const icon = t.status === 'COMPLETED' ? '✔' : t.status === 'RUNNING' ? '🔄' : '❌';
      out += ` [${t.createdAt}] ${icon} [${t.type}] ${t.title} (${t.status})\n`;
    }
    return out;
  }
}
