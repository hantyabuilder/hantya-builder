import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Webhook,
  X,
  Play,
  Copy,
  Check,
  RotateCw,
  Send,
  Zap,
  Activity,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Code2,
  Clock,
  Radio,
  ExternalLink,
  Bot,
} from 'lucide-react';
import { ChatSession } from '../types';

export interface WebhookLogItem {
  id: string;
  source: string;
  event: string;
  payload: any;
  headers?: Record<string, string>;
  timestamp: number;
  sessionId?: string;
  status: 'received' | 'injected' | 'error';
  summary?: string;
}

interface IncomingWebhookAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSession?: ChatSession;
  onInjectWebhookIntoChat: (content: string, summary: string) => void;
}

export const IncomingWebhookAgentModal: React.FC<IncomingWebhookAgentModalProps> = ({
  isOpen,
  onClose,
  activeSession,
  onInjectWebhookIntoChat,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [webhookLogs, setWebhookLogs] = useState<WebhookLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<WebhookLogItem | null>(null);

  // Test webhook simulator state
  const [simSource, setSimSource] = useState<'github' | 'sentry' | 'cicd' | 'custom'>('github');
  const [simEvent, setSimEvent] = useState('push');
  const [simPayload, setSimPayload] = useState(
    JSON.stringify(
      {
        repository: {
          name: 'sempatin-app',
          full_name: 'bogorjasaiklan/sempatin-app',
        },
        commits: [
          {
            id: 'commit_8f4d92',
            message: 'feat(auth): add OAuth provider token validation and RBAC guards',
            author: { name: 'bogorjasaiklan' },
          },
        ],
        ref: 'refs/heads/main',
      },
      null,
      2
    )
  );

  const [autoInjectEnabled, setAutoInjectEnabled] = useState(true);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);

  const webhookSecret = 'whsec_sempatin_' + (activeSession?.id ? activeSession.id.slice(0, 8) : 'antigravity');
  const webhookUrl = `${window.location.origin}/api/webhook/incoming?sessionId=${activeSession?.id || 'default'}`;

  // Fetch webhook logs
  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/webhook/logs');
      if (res.ok) {
        const data = await res.json();
        setWebhookLogs(data.logs || []);
        if (data.logs && data.logs.length > 0 && !selectedLog) {
          setSelectedLog(data.logs[0]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch webhook logs:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchLogs();

    // Listen to real-time SSE stream
    const eventSource = new EventSource('/api/webhook/stream');
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.id) {
          setWebhookLogs((prev) => [data, ...prev.filter((item) => item.id !== data.id)]);
          if (autoInjectEnabled && activeSession) {
            const formatted = `[Incoming Webhook Trigger: ${data.source.toUpperCase()} - ${data.event}]\n\nSummary: ${data.summary}\n\nPayload:\n\`\`\`json\n${JSON.stringify(data.payload, null, 2)}\n\`\`\``;
            onInjectWebhookIntoChat(formatted, data.summary || 'Incoming Webhook Event');
          }
        }
      } catch (e) {}
    };

    return () => {
      eventSource.close();
    };
  }, [isOpen, autoInjectEnabled, activeSession]);

  const handleCopy = (text: string, type: 'url' | 'token') => {
    navigator.clipboard.writeText(text);
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } else {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  const handleTemplateChange = (type: 'github' | 'sentry' | 'cicd' | 'custom') => {
    setSimSource(type);
    if (type === 'github') {
      setSimEvent('push');
      setSimPayload(
        JSON.stringify(
          {
            repository: {
              name: 'sempatin-app',
              full_name: 'bogorjasaiklan/sempatin-app',
            },
            commits: [
              {
                id: 'commit_8f4d92',
                message: 'feat(auth): add OAuth provider token validation and RBAC guards',
                author: { name: 'bogorjasaiklan' },
              },
            ],
            ref: 'refs/heads/main',
          },
          null,
          2
        )
      );
    } else if (type === 'sentry') {
      setSimEvent('issue.created');
      setSimPayload(
        JSON.stringify(
          {
            issue: {
              id: 'ERR-9942',
              title: 'Uncaught TypeError: Cannot read property "map" of undefined in PerformanceDashboardAgent',
              culprit: 'src/components/PerformanceDashboardAgent.tsx line 42',
              level: 'error',
              count: 14,
            },
            environment: 'production',
          },
          null,
          2
        )
      );
    } else if (type === 'cicd') {
      setSimEvent('build.failed');
      setSimPayload(
        JSON.stringify(
          {
            pipeline_id: 'pipe_2026_08_881',
            status: 'failed',
            stage: 'test-coverage',
            failed_tests: ['ArtifactViewer.test.tsx: should compute unified diff accurately'],
            duration_sec: 42,
          },
          null,
          2
        )
      );
    } else {
      setSimEvent('custom.event');
      setSimPayload(
        JSON.stringify(
          {
            message: 'Custom external notification from microservice',
            data: { metric: 'token_throughput', value: 1420 },
          },
          null,
          2
        )
      );
    }
  };

  const handleSendTestWebhook = async () => {
    setIsDispatching(true);
    setDispatchFeedback(null);
    try {
      let parsed = {};
      try {
        parsed = JSON.parse(simPayload);
      } catch (e) {
        setDispatchFeedback('Error: Format JSON payload tidak valid');
        setIsDispatching(false);
        return;
      }

      const res = await fetch('/api/webhook/incoming', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-source': simSource,
          'x-event-type': simEvent,
        },
        body: JSON.stringify({
          ...parsed,
          sessionId: activeSession?.id,
          source: simSource,
          event: simEvent,
        }),
      });

      if (res.ok) {
        setDispatchFeedback('Webhook berhasil dikirim & diproses!');
        fetchLogs();
      } else {
        setDispatchFeedback('Gagal mengirim webhook');
      }
    } catch (e: any) {
      setDispatchFeedback('Error: ' + e.message);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleInjectLogDirectly = (log: WebhookLogItem) => {
    const formatted = `[Incoming Webhook Context: ${log.source.toUpperCase()} - ${log.event}]\n\nSummary: ${log.summary}\n\nPayload:\n\`\`\`json\n${JSON.stringify(log.payload, null, 2)}\n\`\`\``;
    onInjectWebhookIntoChat(formatted, log.summary || 'Incoming Webhook Event');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-5xl h-[88vh] max-h-[820px] bg-[#0c0d12] border border-zinc-800/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-zinc-800/80 bg-[#090a0f]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/60 border border-purple-500/40 text-purple-400 flex items-center justify-center shadow-lg shadow-purple-950/30">
              <Webhook className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-zinc-100 font-sans tracking-wide">
                  Incoming Webhook Agent
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-purple-950/80 border border-purple-800/60 text-purple-300 font-mono text-[10px] font-bold">
                  LIVE INGESTION
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                Push data updates, telemetry, GitHub commits, or Sentry alerts directly into chat session context.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Left Column: Webhook Config & Simulator (7 cols) */}
          <div className="lg:col-span-7 border-r border-zinc-800/80 p-5 space-y-5 overflow-y-auto bg-[#07070a]">
            {/* Endpoint Connection Card */}
            <div className="bg-[#0b0c12] border border-zinc-800/80 rounded-2xl p-4.5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                  <span>Session Webhook Endpoint</span>
                </span>
                <label className="flex items-center gap-2 text-xs font-mono text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoInjectEnabled}
                    onChange={(e) => setAutoInjectEnabled(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-900 text-purple-600 focus:ring-purple-500"
                  />
                  <span>Auto-Inject to Chat</span>
                </label>
              </div>

              {/* Endpoint URL */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">Webhook POST URL:</label>
                <div className="flex items-center gap-2 bg-[#050508] border border-zinc-800 rounded-xl p-2 px-3 text-xs font-mono text-purple-300">
                  <span className="truncate flex-1 select-all">{webhookUrl}</span>
                  <button
                    onClick={() => handleCopy(webhookUrl, 'url')}
                    className="shrink-0 p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                    title="Salin Webhook URL"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Secret Token */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">Secret Token (Header or Param):</label>
                <div className="flex items-center gap-2 bg-[#050508] border border-zinc-800 rounded-xl p-2 px-3 text-xs font-mono text-zinc-300">
                  <span className="truncate flex-1 select-all font-mono">{webhookSecret}</span>
                  <button
                    onClick={() => handleCopy(webhookSecret, 'token')}
                    className="shrink-0 p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                    title="Salin Secret Token"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Test Webhook Simulator */}
            <div className="bg-[#0b0c12] border border-zinc-800/80 rounded-2xl p-4.5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Simulate Webhook Trigger</span>
                </span>
                <span className="text-[10px] font-mono text-zinc-500">POST Payload</span>
              </div>

              {/* Source Selector Pills */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'github', label: 'GitHub Push' },
                  { id: 'sentry', label: 'Sentry Alert' },
                  { id: 'cicd', label: 'CI/CD Pipeline' },
                  { id: 'custom', label: 'Custom JSON' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleTemplateChange(item.id as any)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-mono font-medium border transition-all ${
                      simSource === item.id
                        ? 'bg-purple-950/70 border-purple-500/60 text-purple-200 shadow-sm'
                        : 'bg-[#08080c] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Event Name Input */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">Event Identifier:</label>
                <input
                  type="text"
                  value={simEvent}
                  onChange={(e) => setSimEvent(e.target.value)}
                  className="w-full bg-[#050508] border border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Payload Editor */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">JSON Payload Body:</label>
                <textarea
                  value={simPayload}
                  onChange={(e) => setSimPayload(e.target.value)}
                  rows={8}
                  className="w-full bg-[#050508] border border-zinc-800 rounded-xl p-3 font-mono text-xs text-zinc-300 focus:outline-none focus:border-purple-500 resize-none leading-relaxed"
                />
              </div>

              {/* Send Button & Feedback */}
              <div className="flex items-center justify-between pt-1">
                {dispatchFeedback && (
                  <span
                    className={`text-xs font-mono ${
                      dispatchFeedback.startsWith('Error') ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {dispatchFeedback}
                  </span>
                )}
                <button
                  onClick={handleSendTestWebhook}
                  disabled={isDispatching}
                  className="ml-auto px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold font-mono transition-all shadow-md shadow-purple-950/50 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isDispatching ? 'Mengirim...' : 'Kirim Webhook Simulasi'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Webhook History Logs (5 cols) */}
          <div className="lg:col-span-5 p-5 space-y-4 overflow-y-auto bg-[#090a0f] flex flex-col min-h-0">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-400" />
                <span className="font-bold text-xs font-mono uppercase tracking-wider text-zinc-200">
                  Received Webhooks ({webhookLogs.length})
                </span>
              </div>
              <button
                onClick={fetchLogs}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                title="Refresh Logs"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Logs List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 min-h-[220px]">
              {webhookLogs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-zinc-500 space-y-2">
                  <Webhook className="w-8 h-8 opacity-40" />
                  <p className="text-xs font-mono">Belum ada webhook yang diterima.</p>
                  <p className="text-[11px] text-zinc-600">
                    Gunakan simulator di sebelah kiri untuk mengirim payload uji coba.
                  </p>
                </div>
              ) : (
                webhookLogs.map((log) => {
                  const isSelected = selectedLog?.id === log.id;
                  return (
                    <div
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-purple-950/40 border-purple-500/60 shadow-md shadow-purple-950/20'
                          : 'bg-[#06070a] hover:bg-[#0c0d14] border-zinc-800/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono font-bold text-purple-300 uppercase">
                          {log.source} • {log.event}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 font-sans mt-1.5 line-clamp-2 leading-relaxed">
                        {log.summary || 'Webhook data received'}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected Log Inspector & Action */}
            {selectedLog && (
              <div className="border-t border-zinc-800/80 pt-3 space-y-2.5 shrink-0 bg-[#050608] p-3 rounded-xl border border-zinc-800/60">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400 font-bold">Selected Webhook Detail</span>
                  <span className="text-[10px] text-purple-400">{selectedLog.id}</span>
                </div>
                <div className="max-h-36 overflow-y-auto bg-black p-2.5 rounded-lg border border-zinc-900 font-mono text-[11px] text-zinc-300 leading-relaxed">
                  <pre className="whitespace-pre break-all">
                    <code>{JSON.stringify(selectedLog.payload, null, 2)}</code>
                  </pre>
                </div>
                <button
                  onClick={() => handleInjectLogDirectly(selectedLog)}
                  className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold font-mono transition-all flex items-center justify-center gap-2 shadow-md shadow-purple-950/40"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Inject Payload into Chat Session Context</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
