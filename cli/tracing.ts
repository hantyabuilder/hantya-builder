import fs from 'fs';
import path from 'path';

export interface SubAgentStep {
  agentId: 'architect' | 'coder' | 'security' | 'ast' | 'cdp';
  agentName: string;
  role: string;
  action: string;
  status: 'success' | 'warning' | 'error' | 'pending';
  durationMs: number;
  timestamp: number;
  details?: string;
  inputSnippet?: string;
  outputSnippet?: string;
}

export interface TracingRecord {
  tracingId: string;
  filename: string;
  timestamp: number;
  timeString: string;
  summary: string;
  initiatorRole: string;
  linesChanged: number;
  status: 'verified' | 'flagged' | 'rejected' | 'pending';
  diffPreview?: string;
  agentChain: SubAgentStep[];
}

const TRACE_FILE_PATH = path.join(process.cwd(), '.sempatin_tracing.json');

export class CliTracingManager {
  private static traces: TracingRecord[] = [];

  static {
    this.loadTraces();
  }

  private static loadTraces() {
    try {
      if (fs.existsSync(TRACE_FILE_PATH)) {
        const raw = fs.readFileSync(TRACE_FILE_PATH, 'utf-8');
        this.traces = JSON.parse(raw);
      } else {
        this.traces = [];
      }
    } catch (e) {
      this.traces = [];
    }
  }

  private static saveTraces() {
    try {
      fs.writeFileSync(TRACE_FILE_PATH, JSON.stringify(this.traces.slice(-50), null, 2), 'utf-8');
    } catch (e) {
      // ignore
    }
  }

  public static addTrace(record: TracingRecord) {
    this.traces.unshift(record);
    this.saveTraces();
  }

  public static getTraces(): TracingRecord[] {
    return [...this.traces];
  }

  public static clearTraces() {
    this.traces = [];
    this.saveTraces();
  }

  public static formatTraceSummary(): string {
    if (this.traces.length === 0) {
      return '   No agent provenance trace records found yet.';
    }

    const lines: string[] = [];
    lines.push('========================================================================');
    lines.push('            SEMPATIN CLI - AGENT PROVENANCE & TRACING RECORDS          ');
    lines.push('========================================================================');

    this.traces.slice(0, 5).forEach((trace, idx) => {
      lines.push(` [${idx + 1}] Trace ID: ${trace.tracingId} | File: ${trace.filename} | Time: ${trace.timeString}`);
      lines.push(`     Initiator: ${trace.initiatorRole} | Status: ${trace.status.toUpperCase()} | Changed: ${trace.linesChanged} lines`);
      lines.push(`     Summary  : ${trace.summary}`);
      lines.push('     Sub-Agent Execution Chain:');
      trace.agentChain.forEach(step => {
        const statusSymbol = step.status === 'success' ? '✔' : step.status === 'warning' ? '⚠️' : '❌';
        lines.push(`       ${statusSymbol} [${step.agentName}] (${step.durationMs}ms): ${step.action}`);
        if (step.details) {
          lines.push(`          └─ ${step.details}`);
        }
      });
      lines.push('------------------------------------------------------------------------');
    });

    return lines.join('\n');
  }
}
