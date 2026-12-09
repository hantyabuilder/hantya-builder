const fs = require('fs');

let content = fs.readFileSync('src/components/ChatWorkspace.tsx', 'utf8');

// Add import for ReasoningDepthGauge
content = content.replace(
  "import { ReasoningChainVisualizer } from './ReasoningChainVisualizer';",
  "import { ReasoningChainVisualizer } from './ReasoningChainVisualizer';\nimport { ReasoningDepthGauge } from './ReasoningDepthGauge';"
);

// Add ReasoningDepthGauge above ReasoningChainVisualizer or inside the workspace panels
const gaugeInjection = `
          {/* Reasoning Depth Gauge */}
          <div className="mb-4">
            <ReasoningDepthGauge stepCount={5} totalDepthLevel="Deep" timeTakenSec={1.2} />
          </div>
`;

content = content.replace(
  '{/* Reasoning Chain Visualizer Panel */}',
  `${gaugeInjection}\n          {/* Reasoning Chain Visualizer Panel */}`
);

fs.writeFileSync('src/components/ChatWorkspace.tsx', content, 'utf8');
