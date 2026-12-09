const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

// Fix mode state types
code = code.replace(/useState\<'preview' \| 'code' \| 'diff' \| 'verify'\>/g, "useState<'preview' | 'code' | 'edit' | 'diff' | 'verify'>");
code = code.replace(/const \[activeTab, setActiveTab\] = useState\<'preview' \| 'code' \| 'diff' \| 'verify'\>\('preview'\);/g, "const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'edit' | 'diff' | 'verify'>('preview');");
code = code.replace(/const \[secondaryActiveTab, setSecondaryActiveTab\] = useState\<'preview' \| 'code' \| 'diff' \| 'verify'\>\('code'\);/g, "const [secondaryActiveTab, setSecondaryActiveTab] = useState<'preview' | 'code' | 'edit' | 'diff' | 'verify'>('code');");

fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
console.log("Fixed types");
