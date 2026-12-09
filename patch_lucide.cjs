const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');
code = code.replace("} from 'lucide-react';", "  Edit2,\n} from 'lucide-react';");
fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
console.log("Success");
