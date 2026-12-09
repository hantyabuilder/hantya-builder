export interface CliTask {
  id: string;
  title: string;
  persona: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  createdAt: number;
  completedAt?: number;
  resultSummary?: string;
}

export class CliTaskQueueManager {
  private static tasks: CliTask[] = [];

  public static addTask(title: string, persona: string): CliTask {
    const task: CliTask = {
      id: `TASK-${Math.floor(1000 + Math.random() * 9000)}`,
      title,
      persona,
      status: 'queued',
      createdAt: Date.now()
    };
    this.tasks.push(task);
    return task;
  }

  public static updateStatus(id: string, status: 'running' | 'completed' | 'failed', resultSummary?: string) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.status = status;
      if (status === 'completed' || status === 'failed') {
        task.completedAt = Date.now();
      }
      if (resultSummary) {
        task.resultSummary = resultSummary;
      }
    }
  }

  public static getTasks(): CliTask[] {
    return [...this.tasks];
  }

  public static formatTaskQueue(): string {
    if (this.tasks.length === 0) {
      return '   No background agent tasks in queue.';
    }

    const lines: string[] = [];
    lines.push('========================================================================');
    lines.push('               SEMPATIN CLI - AGENT TASK QUEUE & STATUS                 ');
    lines.push('========================================================================');

    this.tasks.slice(-10).reverse().forEach(task => {
      const statusBadge = task.status === 'completed' ? '✔ COMPLETED' : task.status === 'running' ? '⏳ RUNNING' : task.status === 'failed' ? '❌ FAILED' : '🕒 QUEUED';
      lines.push(` [${task.id}] ${task.title}`);
      lines.push(`     Persona: ${task.persona} | Status: ${statusBadge} | Created: ${new Date(task.createdAt).toLocaleTimeString()}`);
      if (task.resultSummary) {
        lines.push(`     Result : ${task.resultSummary}`);
      }
      lines.push('------------------------------------------------------------------------');
    });

    return lines.join('\n');
  }
}
