import React, { useState, useEffect } from 'react';
import {
  Share2,
  Users,
  Copy,
  Check,
  Globe,
  Radio,
  Zap,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  QrCode,
  RefreshCw,
  X,
  UserCheck,
  Activity,
  MessageSquare,
  Link as LinkIcon
} from 'lucide-react';
import { ChatSession, CollabUser } from '../types';

interface CollaborativeShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: ChatSession;
  collabToken: string | null;
  collaborators: CollabUser[];
  isConnected: boolean;
  onGenerateToken: () => Promise<string | null>;
  currentUserId: string;
}

export const CollaborativeShareModal: React.FC<CollaborativeShareModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  collabToken,
  collaborators,
  isConnected,
  onGenerateToken,
  currentUserId
}) => {
  const [copied, setCopied] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'share' | 'members' | 'activity'>('share');

  const shareUrl = collabToken
    ? `${window.location.origin}${window.location.pathname}?collabToken=${collabToken}`
    : '';

  useEffect(() => {
    if (isOpen && !collabToken && !isGenerating) {
      handleCreateLink();
    }
  }, [isOpen, collabToken]);

  if (!isOpen) return null;

  const handleCreateLink = async () => {
    setIsGenerating(true);
    try {
      await onGenerateToken();
    } catch (e) {
      console.error('Failed to generate token', e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyToken = () => {
    if (!collabToken) return;
    navigator.clipboard.writeText(collabToken);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-indigo-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-gray-100">Bagikan Workspace Kolaboratif</h2>
                {isConnected && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Live Sync Aktif
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">
                Sinkronisasi real-time percakapan AI & workspace dengan tim dalam satu token unik.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-800 bg-gray-950/40 px-6">
          <button
            onClick={() => setActiveTab('share')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'share'
                ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Tautan Share</span>
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'members'
                ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Kolaborator Online ({collaborators.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'activity'
                ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Aktivitas Live</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'share' && (
            <div className="space-y-5">
              {/* Target Session Card */}
              <div className="p-4 rounded-xl bg-gray-950 border border-gray-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-indigo-400 font-mono uppercase tracking-wider">Sesi Aktif Saat Ini</span>
                  <h3 className="text-sm font-medium text-gray-200 line-clamp-1">{currentSession.title}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {currentSession.messages.length} pesan • Model: {currentSession.model}
                  </p>
                </div>
                <div className="px-3 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800/50 text-indigo-300 text-xs font-mono">
                  ID: {currentSession.id.slice(0, 12)}
                </div>
              </div>

              {/* Share Link Generator Box */}
              <div className="space-y-3">
                <label className="text-xs font-medium text-gray-300 flex items-center justify-between">
                  <span>Tautan Kolaborasi Real-Time Tokenized</span>
                  {isGenerating && (
                    <span className="text-[11px] text-indigo-400 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Memproses token...
                    </span>
                  )}
                </label>

                {shareUrl ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-950 border border-indigo-500/40 text-xs font-mono text-gray-200 focus:outline-none focus:border-indigo-400 transition-colors pr-12 shadow-inner"
                      />
                      <button
                        onClick={handleCopyLink}
                        className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Tersalin!' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleCreateLink}
                    disabled={isGenerating}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Hasilkan Tautan Kolaborasi Sekarang</span>
                  </button>
                )}
              </div>

              {/* Tokenized Info & Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-800 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-gray-200">Broadcast Real-time (SSE)</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Pesan baru, perubahan prompt, dan balasan AI langsung tersinkronkan ke seluruh rekan.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-800 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-gray-200">Keamanan Token Unik</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Hanya mereka yang memiliki token persis ini yang dapat bergabung ke dalam workspace.
                    </p>
                  </div>
                </div>
              </div>

              {collabToken && (
                <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-800/40 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-indigo-400 font-mono uppercase">Token Sesi</span>
                    <p className="text-xs font-mono text-indigo-200 font-bold">{collabToken}</p>
                  </div>
                  <button
                    onClick={handleCopyToken}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-indigo-700/50 text-indigo-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {tokenCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{tokenCopied ? 'Token Tersalin' : 'Salin Token'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-400">Anggota Terhubung Dalam Sesi Ini</span>
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  {collaborators.length} Online
                </span>
              </div>

              {collaborators.length === 0 ? (
                <div className="py-12 text-center bg-gray-950/40 rounded-xl border border-gray-800">
                  <Users className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-xs text-gray-400">Belum ada kolaborator lain yang bergabung.</p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Bagikan tautan kolaborasi di atas agar rekan tim Anda dapat melihat & mengedit workspace bersama.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {collaborators.map((user) => {
                    const isSelf = user.id === currentUserId;
                    return (
                      <div
                        key={user.id}
                        className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow"
                            style={{ backgroundColor: user.avatarColor || '#6366F1' }}
                          >
                            {user.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-gray-200">{user.name}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                  Anda
                                </span>
                              )}
                              {user.isHost && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  Host
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-gray-500">
                              Bergabung {new Date(user.joinedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Aktif
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-3">
              <span className="text-xs font-medium text-gray-400">Log Aktivitas Kolaborasi Real-Time</span>
              <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-3 font-mono text-xs max-h-60 overflow-y-auto">
                <div className="flex items-start gap-2.5 text-emerald-400">
                  <Radio className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-gray-200">[Live Engine] Saluran SSE Terhubung ke server.</p>
                    <span className="text-[10px] text-gray-500">{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>

                {collabToken && (
                  <div className="flex items-start gap-2.5 text-indigo-400">
                    <LinkIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-gray-200">[Token Ready] Token {collabToken} terdaftar di SQLite database.</p>
                      <span className="text-[10px] text-gray-500">{new Date().toLocaleTimeString()}</span>
                    </div>
                  </div>
                )}

                {collaborators.map((c) => (
                  <div key={c.id} className="flex items-start gap-2.5 text-cyan-400">
                    <UserCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-gray-200">[Peer Joined] {c.name} aktif di workspace kolaboratif.</p>
                      <span className="text-[10px] text-gray-500">
                        {new Date(c.joinedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-800 bg-gray-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Globe className="w-3.5 h-3.5 text-indigo-400" />
            <span>Format URL: <code className="text-indigo-300 font-mono">?collabToken=...</code></span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            {shareUrl && (
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/20"
              >
                <span>Buka Tautan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
