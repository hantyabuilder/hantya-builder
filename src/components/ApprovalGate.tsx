import React from 'react';
import { Check, X, ShieldAlert } from 'lucide-react';

interface PendingApproval {
  id: string;
  agent: string;
  suggestion: string;
  code: string;
}

export const ApprovalGate: React.FC<{
  approvals: PendingApproval[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}> = ({ approvals, onApprove, onReject }) => {
  if (approvals.length === 0) return null;

  return (
    <div className="space-y-3 mt-4 border-t border-zinc-800 pt-4">
      <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-rose-400 uppercase tracking-widest pl-1">
        <ShieldAlert className="w-3 h-3" />
        Critical Approval Gate
      </div>
      {approvals.map((approval) => (
        <div key={approval.id} className="bg-rose-900/10 border border-rose-900/30 rounded-lg p-3 space-y-2">
          <div className="text-[10px] text-rose-300 font-mono">From: {approval.agent}</div>
          <div className="text-xs text-zinc-300">{approval.suggestion}</div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => onApprove(approval.id)}
              className="flex-1 flex items-center justify-center gap-1 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold"
            >
              <Check className="w-3 h-3" /> Approve
            </button>
            <button
              onClick={() => onReject(approval.id)}
              className="flex-1 flex items-center justify-center gap-1 py-1 bg-rose-800 hover:bg-rose-700 text-white rounded text-[10px] font-bold"
            >
              <X className="w-3 h-3" /> Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
