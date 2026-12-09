import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  Database,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Layers,
  Sparkles,
  BookOpen,
  X,
  Tag,
  ArrowRight,
  Info,
  Check,
  FileCode,
  Sliders,
} from 'lucide-react';
import { KnowledgeDocument, DocumentChunk } from '../types';

interface DocumentKnowledgeBaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: KnowledgeDocument[];
  onUpdateDocuments: (docs: KnowledgeDocument[]) => void;
  onInjectKnowledgeToChat?: (contextText: string) => void;
}

const SAMPLE_KNOWLEDGE_DOCS: KnowledgeDocument[] = [
  {
    id: 'doc_sample_1',
    filename: 'Antigravity_Agent_Architecture.md',
    fileType: 'markdown',
    sizeBytes: 12400,
    content: `# Antigravity Agent Architecture & Sub-Agent Specification
## Overview
Antigravity AI runs on an asynchronous multi-agent orchestration model. 
Primary agents handle code synthesis and workspace modification, while secondary agents (Critic, Security Auditor, Code Architect) perform background validation.

## Key Principles:
1. **Server-Side Key Isolation**: Secrets (Gemini API Key, Firebase Service Account) must never be sent to the browser.
2. **Context Memory Pruning**: Truncate stale conversation turns once token usage exceeds 80% of window budget.
3. **Google Search Grounding**: Use live web indexing for real-time benchmark and library documentation queries.
4. **Self-Healing Loop**: Run Linter + Compiler checks after code generation. If error detected, trigger automatic refactor.`,
    chunks: [
      {
        id: 'chk_1',
        chunkIndex: 0,
        text: 'Antigravity AI runs on an asynchronous multi-agent orchestration model. Primary agents handle code synthesis and workspace modification, while secondary agents handle validation.',
        tokensEstimate: 34,
      },
      {
        id: 'chk_2',
        chunkIndex: 1,
        text: 'Key Principles: Server-Side Key Isolation, Context Memory Pruning (at 80% budget), Google Search Grounding, and Self-Healing Refactor Loops.',
        tokensEstimate: 28,
      },
    ],
    uploadedAt: Date.now() - 3600000 * 24,
    isActive: true,
    tags: ['Architecture', 'Antigravity', 'Core'],
    description: 'Dokumentasi arsitektur dasar agen Antigravity AI & aturan multi-agent.',
  },
  {
    id: 'doc_sample_2',
    filename: 'Security_And_OAuth_Conventions.md',
    fileType: 'markdown',
    sizeBytes: 8600,
    content: `# Security & OAuth Integration Rules
- Use OAuth 2.0 Authorization Code Flow with PKCE for user logins.
- Never place client secrets in public environment variables.
- Firestore Security Rules must enforce user-level UID checks on all read/write paths.`,
    chunks: [
      {
        id: 'chk_3',
        chunkIndex: 0,
        text: 'Use OAuth 2.0 Authorization Code Flow with PKCE for user logins. Never place client secrets in public environment variables.',
        tokensEstimate: 24,
      },
      {
        id: 'chk_4',
        chunkIndex: 1,
        text: 'Firestore Security Rules must enforce user-level UID checks on all read/write paths to prevent data leak.',
        tokensEstimate: 22,
      },
    ],
    uploadedAt: Date.now() - 3600000 * 12,
    isActive: true,
    tags: ['Security', 'OAuth', 'Firestore'],
    description: 'Panduan standar keamanan, OAuth 2.0 PKCE, dan aturan Firestore.',
  },
];

export const DocumentKnowledgeBaseModal: React.FC<DocumentKnowledgeBaseModalProps> = ({
  isOpen,
  onClose,
  documents,
  onUpdateDocuments,
  onInjectKnowledgeToChat,
}) => {
  const [activeTab, setActiveTab] = useState<'documents' | 'test-rag' | 'settings'>('documents');
  const [searchFilter, setSearchFilter] = useState('');
  const [ragQuery, setRagQuery] = useState('');
  const [ragResults, setRagResults] = useState<{ docName: string; chunk: DocumentChunk; score: number }[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Combine user documents with sample fallback if empty
  const allDocs = documents.length > 0 ? documents : SAMPLE_KNOWLEDGE_DOCS;

  const activeDocsCount = allDocs.filter((d) => d.isActive).length;
  const totalChunksCount = allDocs.reduce((acc, d) => acc + d.chunks.length, 0);

  const handleToggleDoc = (docId: string) => {
    const updated = allDocs.map((doc) =>
      doc.id === docId ? { ...doc, isActive: !doc.isActive } : doc
    );
    onUpdateDocuments(updated);
  };

  const handleDeleteDoc = (docId: string) => {
    const updated = allDocs.filter((doc) => doc.id !== docId);
    onUpdateDocuments(updated);
    if (selectedDocId === docId) setSelectedDocId(null);
  };

  const createChunksFromText = (text: string): DocumentChunk[] => {
    // Split into sentences / paragraphs (~300 chars per chunk)
    const paragraphs = text.split(/\n\s*\n/);
    const chunks: DocumentChunk[] = [];
    let chunkIdx = 0;

    for (const p of paragraphs) {
      if (!p.trim()) continue;
      if (p.length > 600) {
        // Sub-split by sentences
        const sentences = p.match(/[^.!?]+[.!?]+/g) || [p];
        let current = '';
        for (const s of sentences) {
          if ((current + s).length > 500) {
            chunks.push({
              id: `chk_${Date.now()}_${chunkIdx}`,
              chunkIndex: chunkIdx++,
              text: current.trim(),
              tokensEstimate: Math.round(current.length / 4),
            });
            current = s;
          } else {
            current += ' ' + s;
          }
        }
        if (current.trim()) {
          chunks.push({
            id: `chk_${Date.now()}_${chunkIdx}`,
            chunkIndex: chunkIdx++,
            text: current.trim(),
            tokensEstimate: Math.round(current.length / 4),
          });
        }
      } else {
        chunks.push({
          id: `chk_${Date.now()}_${chunkIdx}`,
          chunkIndex: chunkIdx++,
          text: p.trim(),
          tokensEstimate: Math.round(p.length / 4),
        });
      }
    }
    return chunks.length > 0
      ? chunks
      : [
          {
            id: `chk_${Date.now()}_0`,
            chunkIndex: 0,
            text: text.slice(0, 500),
            tokensEstimate: Math.round(text.slice(0, 500).length / 4),
          },
        ];
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const textContent = (event.target?.result as string) || '';
        const ext = file.name.split('.').pop()?.toLowerCase();

        let fileType: 'pdf' | 'markdown' | 'txt' | 'json' = 'txt';
        if (ext === 'pdf') fileType = 'pdf';
        else if (ext === 'md' || ext === 'markdown') fileType = 'markdown';
        else if (ext === 'json') fileType = 'json';

        const newDoc: KnowledgeDocument = {
          id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          filename: file.name,
          fileType,
          sizeBytes: file.size,
          content: textContent,
          chunks: createChunksFromText(textContent),
          uploadedAt: Date.now(),
          isActive: true,
          tags: [fileType.toUpperCase(), 'Uploaded'],
          description: `Uploaded document (${(file.size / 1024).toFixed(1)} KB)`,
        };

        onUpdateDocuments([newDoc, ...allDocs]);
        setIsUploading(false);
      };

      reader.readAsText(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTestRagSearch = () => {
    if (!ragQuery.trim()) return;

    const queryLower = ragQuery.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 2);

    const matches: { docName: string; chunk: DocumentChunk; score: number }[] = [];

    allDocs.forEach((doc) => {
      if (!doc.isActive) return;
      doc.chunks.forEach((chunk) => {
        const chunkLower = chunk.text.toLowerCase();
        let hitCount = 0;
        queryWords.forEach((word) => {
          if (chunkLower.includes(word)) hitCount++;
        });

        if (hitCount > 0 || chunkLower.includes(queryLower)) {
          const score = Math.min(
            99,
            Math.round((hitCount / Math.max(1, queryWords.length)) * 85 + (chunkLower.includes(queryLower) ? 15 : 0))
          );
          matches.push({
            docName: doc.filename,
            chunk,
            score,
          });
        }
      });
    });

    matches.sort((a, b) => b.score - a.score);
    setRagResults(matches);
  };

  const handleInjectAllActiveToChat = () => {
    const activeDocs = allDocs.filter((d) => d.isActive);
    if (activeDocs.length === 0) return;

    const formattedContext = activeDocs
      .map(
        (doc, idx) =>
          `[RAG DOKUMEN ${idx + 1}: ${doc.filename}]\n${doc.content.slice(0, 1500)}${
            doc.content.length > 1500 ? '\n...(direngkas)' : ''
          }`
      )
      .join('\n\n---\n\n');

    if (onInjectKnowledgeToChat) {
      onInjectKnowledgeToChat(`Gunakan konteks RAG Knowledge Base berikut untuk menjawab:\n\n${formattedContext}`);
      onClose();
    }
  };

  const selectedDoc = allDocs.find((d) => d.id === selectedDocId);

  const filteredDocs = allDocs.filter(
    (d) =>
      d.filename.toLowerCase().includes(searchFilter.toLowerCase()) ||
      d.description?.toLowerCase().includes(searchFilter.toLowerCase()) ||
      d.tags?.some((t) => t.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-teal-500/30 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100">Document Knowledge Base (RAG)</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-teal-950 text-teal-300 border border-teal-800">
                  {activeDocsCount} / {allDocs.length} Docs Active
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Unggah dokumen PDF atau Markdown sebagai konteks memori RAG persisten untuk agen AI Anda.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation & Toolbar */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-2 transition-all ${
                activeTab === 'documents'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Kelola Dokumen ({allDocs.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('test-rag')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-2 transition-all ${
                activeTab === 'test-rag'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Uji Semantik RAG Query</span>
            </button>
          </div>

          {/* Quick Action Upload */}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.md,.markdown,.txt,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-3 py-1.5 rounded-xl bg-teal-500/20 border border-teal-500/40 hover:bg-teal-500/30 text-teal-300 text-xs font-medium transition-all flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Mengunggah...' : 'Unggah File (PDF/MD/TXT)'}</span>
            </button>

            {onInjectKnowledgeToChat && (
              <button
                onClick={handleInjectAllActiveToChat}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Lampirkan RAG ke Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-hidden p-6">
          {activeTab === 'documents' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full overflow-hidden">
              {/* Document List Column */}
              <div className="md:col-span-1 flex flex-col h-full bg-slate-950/60 border border-slate-800 rounded-xl p-4 overflow-hidden">
                <div className="relative mb-3">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Cari dokumen..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {filteredDocs.map((doc) => {
                    const isSelected = selectedDocId === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => setSelectedDocId(doc.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'bg-teal-950/50 border-teal-500/60 shadow-md'
                            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1">
                            <FileCode className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                            <span className="text-xs font-semibold text-slate-200 truncate">{doc.filename}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                            <span>{(doc.sizeBytes / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span>{doc.chunks.length} chunks</span>
                          </div>
                          {doc.tags && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {doc.tags.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-slate-300 border border-slate-700"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleDoc(doc.id);
                            }}
                            className={`p-1 rounded-md text-[10px] font-mono transition-all border ${
                              doc.isActive
                                ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                                : 'bg-slate-800 text-slate-500 border-slate-700'
                            }`}
                            title={doc.isActive ? 'Nonaktifkan dari RAG' : 'Aktifkan untuk RAG'}
                          >
                            {doc.isActive ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDoc(doc.id);
                            }}
                            className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                            title="Hapus Dokumen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Document Detail & Chunk Preview Column */}
              <div className="md:col-span-2 flex flex-col h-full bg-slate-950/60 border border-slate-800 rounded-xl p-5 overflow-hidden">
                {selectedDoc ? (
                  <div className="flex flex-col h-full space-y-4 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                      <div>
                        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                          <span>{selectedDoc.filename}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-teal-950 text-teal-300 border border-teal-800">
                            {selectedDoc.fileType.toUpperCase()}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">{selectedDoc.description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400">
                          Status RAG:{' '}
                          <span className={selectedDoc.isActive ? 'text-teal-400 font-bold' : 'text-slate-500'}>
                            {selectedDoc.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Chunk cards list */}
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-2">
                        <span>PRATINJAU SEMANTIC CHUNKS ({selectedDoc.chunks.length})</span>
                        <span>Total Est. Tokens: ~{selectedDoc.chunks.reduce((a, c) => a + (c.tokensEstimate || 0), 0)}</span>
                      </div>

                      {selectedDoc.chunks.map((chunk) => (
                        <div key={chunk.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-mono text-teal-400 border-b border-slate-800/80 pb-1">
                            <span>Chunk #{chunk.chunkIndex + 1}</span>
                            <span>~{chunk.tokensEstimate || 20} tokens</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                            {chunk.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-3">
                    <BookOpen className="w-10 h-10 opacity-40 text-teal-400" />
                    <p className="text-sm">Pilih dokumen dari daftar kiri untuk melihat perincian chunks RAG.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'test-rag' && (
            <div className="flex flex-col h-full space-y-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <label className="block text-xs font-mono text-slate-400 mb-2">
                  UJI SIMILARITAS & RELEVANSI PENELUSURAN CHUNK RAG
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleTestRagSearch()}
                    placeholder="Masukkan pertanyaan atau kata kunci, contoh: OAuth PKCE security atau memory pruning..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                  <button
                    onClick={handleTestRagSearch}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs transition-all flex items-center gap-1.5 shadow-md shadow-teal-600/20"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Jalankan Query</span>
                  </button>
                </div>
              </div>

              {/* Search Results */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {ragResults.length > 0 ? (
                  ragResults.map((res, idx) => (
                    <div key={idx} className="bg-slate-950/80 border border-teal-900/50 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-teal-400" />
                          <span className="text-xs font-semibold text-slate-200">{res.docName}</span>
                          <span className="text-[10px] font-mono text-slate-500">Chunk #{res.chunk.chunkIndex + 1}</span>
                        </div>
                        <div className="px-2 py-0.5 rounded text-[10px] font-mono bg-teal-950 text-teal-300 border border-teal-800">
                          Relevance Score: {res.score}%
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 whitespace-pre-wrap">{res.chunk.text}</p>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-slate-500 space-y-2">
                    <Search className="w-8 h-8 opacity-40 text-teal-400" />
                    <p className="text-xs">Ketik kueri di atas untuk menguji pencarian semantik terhadap dokumen RAG aktif.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
