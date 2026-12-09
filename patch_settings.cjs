const fs = require('fs');

let content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

const propsInterfaceRegex = /predictiveBranchingEnabled\?: boolean;\s*onChangePredictiveBranchingEnabled\?: \(enabled: boolean\) => void;/;
content = content.replace(propsInterfaceRegex, `predictiveBranchingEnabled?: boolean;
  onChangePredictiveBranchingEnabled?: (enabled: boolean) => void;
  heuristicTuning?: number;
  onChangeHeuristicTuning?: (val: number) => void;`);

const propsDestructureRegex = /predictiveBranchingEnabled,\s*onChangePredictiveBranchingEnabled\s*}\) => \{/;
content = content.replace(propsDestructureRegex, `predictiveBranchingEnabled,
  onChangePredictiveBranchingEnabled,
  heuristicTuning = 50,
  onChangeHeuristicTuning,
}) => {`);

const targetSection = `{/* Agentic Features Section */}`;
const injection = `
            <div className="pt-6 border-t border-zinc-800">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Heuristic Tuning</h3>
              </div>
              <div className="space-y-4">
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-zinc-300 font-medium">Agentic Aggressiveness</span>
                    <span className="text-xs font-mono text-emerald-400">{heuristicTuning}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={heuristicTuning}
                    onChange={(e) => onChangeHeuristicTuning && onChangeHeuristicTuning(parseInt(e.target.value))}
                    className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                  <div className="flex justify-between mt-2 text-[10px] font-mono text-zinc-500 uppercase">
                    <span>Silent Assistant</span>
                    <span>Proactive Orchestrator</span>
                  </div>
                  <p className="mt-3 text-xs text-zinc-400 leading-relaxed">
                    Adjusts how often the agent proactively suggests refactors, security scans, or memory map updates versus waiting for direct prompts.
                  </p>
                </div>
              </div>
            </div>
`;

content = content.replace(targetSection, injection + '\\n' + targetSection);

fs.writeFileSync('src/components/SettingsModal.tsx', content, 'utf8');
