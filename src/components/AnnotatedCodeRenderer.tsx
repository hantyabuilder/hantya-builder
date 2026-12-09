import React from 'react';
import { useCodeAnalysis } from './CodeAnalyzer';

export const AnnotatedCodeRenderer: React.FC<{ code: string }> = ({ code }) => {
  const issues = useCodeAnalysis(code);
  const lines = code.split('\n');

  return (
    <pre 
      className="whitespace-pre-wrap break-all p-3 bg-zinc-950/60 border border-zinc-900/50 rounded-xl"
      style={{ fontSize: '8px', lineHeight: '1.2' }}
    >
      <code style={{ fontSize: 'inherit', lineHeight: 'inherit' }}>
        {lines.map((line, index) => {
          const lineNum = index + 1;
          const lineIssue = issues.find(i => i.line === lineNum);
          
          return (
            <div 
              key={index} 
              className={`flex items-start px-1 hover:bg-zinc-900/40 transition-colors ${lineIssue ? "border-b border-rose-500/50 bg-rose-950/20" : ""}`}
              style={{ fontSize: 'inherit', lineHeight: 'inherit' }}
              title={lineIssue ? lineIssue.message : undefined}
            >
              {/* Line Number Column (Select-None) */}
              <span 
                className="select-none text-zinc-600 text-right pr-2 mr-2 border-r border-zinc-800/80 shrink-0 font-mono"
                style={{ width: '22px', minWidth: '22px', display: 'inline-block' }}
              >
                {lineNum}
              </span>
              {/* Code Line Content */}
              <span className="flex-1 whitespace-pre-wrap break-all">
                {line || ' '}
              </span>
            </div>
          );
        })}
      </code>
    </pre>
  );
};
