const fs = require('fs');

let content = fs.readFileSync('src/components/ChatWorkspace.tsx', 'utf8');

// Add imports
const importsToInject = `import { AgenticInsightPanel } from './AgenticInsightPanel';\nimport { AgenticMemoryMap } from './AgenticMemoryMap';\n`;
content = content.replace(/import React, \{ useState, useRef, useEffect \} from 'react';/, `import React, { useState, useRef, useEffect } from 'react';\n${importsToInject}`);

// Add state
const stateToInject = `
  const [isInsightExpanded, setIsInsightExpanded] = useState(false);
  const [showMemoryMap, setShowMemoryMap] = useState(false);

  // Mock data for the visualization
  const [insightLogs] = useState([
    { id: '1', timestamp: Date.now() - 10000, tool: 'Code Contextizer', reason: 'Analyzing dependency graph for recent file edits', status: 'completed' as const },
    { id: '2', timestamp: Date.now() - 5000, tool: 'Security Scanner', reason: 'Scanning new imports for known vulnerabilities', status: 'completed' as const },
    { id: '3', timestamp: Date.now() - 2000, tool: 'Heuristic Tuning', reason: 'Adjusting context window based on aggressiveness setting', status: 'completed' as const },
    { id: '4', timestamp: Date.now(), tool: 'Predictive Branching', reason: 'Monitoring architectural divergence', status: 'running' as const }
  ]);

  const [memoryNodes] = useState([
    { id: 'n1', type: 'code' as const, label: 'ChatWorkspace.tsx', relevance: 0.9 },
    { id: 'n2', type: 'code' as const, label: 'ArtifactViewer.tsx', relevance: 0.7 },
    { id: 'n3', type: 'prompt' as const, label: 'Refactor Request', relevance: 0.8 },
    { id: 'n4', type: 'artifact' as const, label: 'Previous Build', relevance: 0.4 },
    { id: 'n5', type: 'context' as const, label: 'User Preferences', relevance: 0.6 }
  ]);

  const [memoryLinks] = useState([
    { source: 'n1', target: 'n3', weight: 0.8 },
    { source: 'n2', target: 'n3', weight: 0.6 },
    { source: 'n4', target: 'n2', weight: 0.5 },
    { source: 'n5', target: 'n3', weight: 0.4 },
    { source: 'n1', target: 'n2', weight: 0.7 }
  ]);
`;

content = content.replace(/const \[isTypingLocal, setIsTypingLocal\] = useState\(false\);/, `const [isTypingLocal, setIsTypingLocal] = useState(false);\n${stateToInject}`);

// Add Memory Map Toggle to Toolbar
const toolbarRegex = /\{googleSearchEnabled && \(/;
const memoryMapToggle = `
                <button
                  type="button"
                  onClick={() => setShowMemoryMap(!showMemoryMap)}
                  className={\`p-2 rounded-lg transition-colors \${showMemoryMap ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'}\`}
                  title="Toggle Agentic Memory Map"
                >
                  <Network className="w-4 h-4" />
                </button>
`;
content = content.replace(toolbarRegex, memoryMapToggle + '\n                {googleSearchEnabled && (');

// Make sure Network icon is imported
if (!content.includes('Network')) {
  content = content.replace(/import \{ ([^}]+) \} from 'lucide-react';/, `import { $1, Network } from 'lucide-react';`);
}

// Add the panels into the UI, specifically above the input form or at the top of the feed
const formRegex = /<form onSubmit=\{handleSubmit\}/;
const panelsInjection = `
          {showMemoryMap && (
            <div className="mb-4">
              <AgenticMemoryMap nodes={memoryNodes} links={memoryLinks} />
            </div>
          )}
          <div className="mb-4 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
            <AgenticInsightPanel 
              logs={insightLogs} 
              isExpanded={isInsightExpanded} 
              onToggle={() => setIsInsightExpanded(!isInsightExpanded)} 
            />
          </div>
`;
content = content.replace(formRegex, panelsInjection + '\n          <form onSubmit={handleSubmit}');

fs.writeFileSync('src/components/ChatWorkspace.tsx', content, 'utf8');
