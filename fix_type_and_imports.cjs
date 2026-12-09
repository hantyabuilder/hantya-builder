const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

// 1. Add RefreshCw to lucide-react imports
if (code.includes("} from 'lucide-react';")) {
  if (!code.includes("RefreshCw")) {
    code = code.replace("} from 'lucide-react';", "  RefreshCw,\n} from 'lucide-react';");
  }
}

// 2. Fix the mode state type
// It probably looks like: const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'verify' | 'diff'>('preview');
// or const [mode, setMode] = ... 
// Let's check for 'preview' | 'code' | 'verify' | 'diff'
const typePattern = /'preview' \| 'code' \| 'verify' \| 'diff'/g;
code = code.replace(typePattern, "'preview' | 'code' | 'edit' | 'verify' | 'diff'");

fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
console.log("Fixed types and imports");
