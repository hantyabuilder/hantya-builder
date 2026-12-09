const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

const stateRegex = /const \[predictiveBranchingEnabled, setPredictiveBranchingEnabled\] = useState<boolean>\(false\);/;
content = content.replace(stateRegex, `const [predictiveBranchingEnabled, setPredictiveBranchingEnabled] = useState<boolean>(false);
  const [heuristicTuning, setHeuristicTuning] = useState<number>(50);`);

const modalPropsRegex = /predictiveBranchingEnabled=\{predictiveBranchingEnabled\}\n\s*onChangePredictiveBranchingEnabled=\{setPredictiveBranchingEnabled\}/;
content = content.replace(modalPropsRegex, `predictiveBranchingEnabled={predictiveBranchingEnabled}
          onChangePredictiveBranchingEnabled={setPredictiveBranchingEnabled}
          heuristicTuning={heuristicTuning}
          onChangeHeuristicTuning={setHeuristicTuning}`);

fs.writeFileSync('src/App.tsx', content, 'utf8');
