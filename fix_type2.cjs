const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

code = code.replace(/mode: 'preview' \| 'code' \| 'diff' \| 'verify'/g, "mode: 'preview' | 'code' | 'edit' | 'diff' | 'verify'");
code = code.replace(/setMode: React\.Dispatch\<React\.SetStateAction\<'preview' \| 'code' \| 'diff' \| 'verify'\>\>/g, "setMode: React.Dispatch<React.SetStateAction<'preview' | 'code' | 'edit' | 'diff' | 'verify'>>");

fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
console.log("Fixed types 2");
