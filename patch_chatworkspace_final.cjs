const fs = require('fs');

let content = fs.readFileSync('src/components/ChatWorkspace.tsx', 'utf8');

// Ensure all new imports are present at the top
const newImports = `
import { AgenticInsightPanel } from './AgenticInsightPanel';
import { AgenticMemoryMap } from './AgenticMemoryMap';
import { ReasoningChainVisualizer } from './ReasoningChainVisualizer';
import { ContextRelevanceTuner } from './ContextRelevanceTuner';
import { AgenticLogicOptimizer } from './AgenticLogicOptimizer';
import { Network, Sliders, Cpu, Brain, Terminal } from 'lucide-react';
`;

// Insert new imports after 'import React...' line
content = content.replace(/import React, \{ useState, useRef, useEffect, useMemo \} from 'react';/, `import React, { useState, useRef, useEffect, useMemo } from 'react';\n${newImports}`);

// Ensure state for toggles is present
const statesToAdd = `
  const [showReasoningChain, setShowReasoningChain] = useState(false);
  const [showContextTuner, setShowContextTuner] = useState(false);
`;

if (!content.includes('showReasoningChain')) {
  content = content.replace(/const \[showMemoryMap, setShowMemoryMap\] = useState\(false\);/, `const [showMemoryMap, setShowMemoryMap] = useState(false);\n${statesToAdd}`);
}

// Add Toolbar Buttons for Reasoning Chain Visualizer and Context Relevance Tuner
const toolbarButtons = `
                <button
                  type="button"
                  onClick={() => setShowReasoningChain(!showReasoningChain)}
                  className={\`p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-mono \${showReasoningChain ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'}\`}
                  title="Reasoning Chain Visualizer"
                >
                  <Cpu className="w-4 h-4" />
                  <span className="hidden sm:inline">Reasoning</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowContextTuner(!showContextTuner)}
                  className={\`p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-mono \${showContextTuner ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'}\`}
                  title="Context Relevance Tuner"
                >
                  <Sliders className="w-4 h-4" />
                  <span className="hidden sm:inline">Tuner</span>
                </button>
`;

if (!content.includes('Reasoning Chain Visualizer')) {
  content = content.replace(/<button\s+type="button"\s+onClick=\{\(\) => setShowMemoryMap\(!showMemoryMap\)\}/, `${toolbarButtons}\n                <button type="button" onClick={() => setShowMemoryMap(!showMemoryMap)}`);
}

// Add the new panels above the form in ChatWorkspace
const panelsContainer = `
          {/* Agentic Logic Optimizer */}
          <div className="mb-4">
            <AgenticLogicOptimizer artifactsCount={artifacts.length || 4} />
          </div>

          {/* Reasoning Chain Visualizer Panel */}
          {showReasoningChain && (
            <div className="mb-4">
              <ReasoningChainVisualizer isOpen={true} />
            </div>
          )}

          {/* Context Relevance Tuner Panel */}
          {showContextTuner && (
            <div className="mb-4">
              <ContextRelevanceTuner artifacts={artifacts} />
            </div>
          )}
`;

if (!content.includes('Agentic Logic Optimizer')) {
  content = content.replace(/\{showMemoryMap && \(/, `${panelsContainer}\n          {showMemoryMap && (`);
}

fs.writeFileSync('src/components/ChatWorkspace.tsx', content, 'utf8');
