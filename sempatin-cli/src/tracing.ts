import fs from 'fs';
import path from 'path';

export interface TraceRecord {
  id: string;
  timestamp: string;
  agent: string;
  action: string;
  details: string;
  durationMs: number;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
}

export class CliTracingManager {
  private static traceFile = path.resolve(process.cwd(), '.sempatin_tracing.json');

  public static logTrace(agent: string, action: string, details: string, durationMs: number, status: 'SUCCESS' | 'FAILED' | 'PENDING' = 'SUCCESS'): void {
    const records = this.loadTraces();
    records.push({
      id: `tr_${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date().toISOString(),
      agent,
      action,
      details,
      durationMs,
      status
    });
    // Keep last 100
    if (records.length > 100) records.shift();
    try {
      fs.writeFileSync(this.traceFile, JSON.stringify(records, null, 2), 'utf-8');
    } catch {}
  }

  public static loadTraces(): TraceRecord[] {
    try {
      if (fs.existsSync(this.traceFile)) {
        return JSON.parse(fs.readFileSync(this.traceFile, 'utf-8'));
      }
    } catch {}
    return [];
  }

  public static formatTraceSummary(): string {
    const traces = this.loadTraces();
    if (traces.length === 0) {
      return '📋 No execution traces recorded yet.';
    }
    let out = '🔍 SUB-AGENT PROVENANCE & EXECUTION TRACES:\n';
    out += '────────────────────────────────────────────────────────────────────────\n';
    for (const t of traces.slice(-15)) {
      const statusIcon = t.status === 'SUCCESS' ? '✔' : '❌';
      out += ` [${t.timestamp.split('T')[1].slice(0, 8)}] [${t.agent}] ${statusIcon} ${t.action} (${t.durationMs}ms)\n`;
      if (t.details) {
        out += `   └─ ${t.details}\n`;
      }
    }
    return out;
  }
}
