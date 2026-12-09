import React, { useState } from 'react';
import { 
  Eye, 
  Info, 
  FileText, 
  Code, 
  ChevronRight, 
  ExternalLink,
  Target,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage } from '../types';

interface XaiLensOverlayProps {
  message: ChatMessage;
  onViewSource?: (sourceId: string, type: 'artifact' | 'document') => void;
}

export const XaiLensOverlay: React.FC<XaiLensOverlayProps> = ({ message, onViewSource }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (message.role !== 'assistant') return null;

  return (
    <div className="relative group/xai">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute bottom-full mb-2 left-0 z-50 w-80 bg-zinc-900 border border-emerald-500/30 rounded-xl shadow-2xl p-4 overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Sparkles className="w-24 h-24 text-emerald-500" />
            </div>
            
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Target className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-xs font-bold text-zinc-100 uppercase tracking-wider">XAI Context Lens</h4>
            </div>

            <p className="text-[11px] text-zinc-400 mb-4 leading-relaxed">
              Analisis sumber data yang digunakan model untuk menghasilkan respons ini.
            </p>

            <div className="space-y-2">
              {message.sourceContext && message.sourceContext.length > 0 ? (
                message.sourceContext.map((src, idx) => (
                  <button
                    key={idx}
                    onClick={() => onViewSource?.(src.id, src.type)}
                    className="w-full text-left p-2.5 rounded-lg bg-zinc-950/50 border border-zinc-800 hover:border-emerald-500/30 transition-all group/item"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        {src.type === 'artifact' ? (
                          <Code className="w-3 h-3 text-cyan-400" />
                        ) : (
                          <FileText className="w-3 h-3 text-emerald-400" />
                        )}
                        <span className="text-[10px] font-bold text-zinc-300 truncate max-w-[140px]">{src.label}</span>
                      </div>
                      <span className="text-[8px] uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 group-hover/item:text-emerald-400 transition-colors">
                        {src.type}
                      </span>
                    </div>
                    {src.snippet && (
                      <p className="text-[9px] text-zinc-500 italic truncate font-mono">
                        "{src.snippet.slice(0, 40)}..."
                      </p>
                    )}
                  </button>
                ))
              ) : (
                <div className="p-4 rounded-lg bg-zinc-950/50 border border-zinc-800 text-center space-y-2">
                  <Info className="w-4 h-4 text-zinc-600 mx-auto" />
                  <p className="text-[10px] text-zinc-600 italic">
                    Sumber konteks implisit dari memori percakapan.
                  </p>
                </div>
              )}
            </div>

            {message.groundingUrls && message.groundingUrls.length > 0 && (
              <div className="mt-4 pt-4 border-t border-zinc-800 space-y-2">
                <span className="text-[9px] uppercase font-bold text-zinc-500 px-1">Web Grounding</span>
                {message.groundingUrls.slice(0, 2).map((url, idx) => (
                  <a
                    key={idx}
                    href={url.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-zinc-800 transition-colors group/link"
                  >
                    <span className="text-[10px] text-zinc-400 truncate max-w-[200px]">{url.title}</span>
                    <ExternalLink className="w-3 h-3 text-zinc-600 group-hover/link:text-emerald-400" />
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-1.5 rounded-lg border transition-all flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${
          isOpen 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
            : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/20'
        }`}
      >
        <Eye className={`w-3.5 h-3.5 ${isOpen ? 'animate-pulse' : ''}`} />
        XAI Lens
      </button>
    </div>
  );
};
