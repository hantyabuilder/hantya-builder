const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

const target1 = `  const [refreshKeySecondary, setRefreshKeySecondary] = useState(0);`;

if (code.includes(target1)) {
  code = code.replace(target1, target1 + `

  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState<boolean>(false);
  const [editedCodes, setEditedCodes] = useState<Record<string, string>>({});
  
  const handleCodeChange = async (artId: string, filename: string, newCode: string) => {
    setEditedCodes(prev => ({ ...prev, [artId]: newCode }));
    
    if (isAutoSyncEnabled) {
      try {
        const projectName = metadata.name ? metadata.name.toLowerCase().replace(/[^a-z0-9]/gi, '_') : 'project';
        await fetch('/api/project/write-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: projectName, filePath: filename, content: newCode })
        });
      } catch (err) {}
    }
  };
`);
  fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
  console.log("Success 1");
} else {
  console.log("Fail 1");
}
