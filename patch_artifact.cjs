const fs = require('fs');

let content = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

// Replace the 'AI Refactor' button with 'Deep Analysis'
content = content.replace(/<span>AI Refactor<\/span>/g, '<span>Deep Analysis</span>');
content = content.replace(/title="AI Refactor - Optimalkan Kode"/g, 'title="Deep Analysis - Comprehensive Code Audit"');
content = content.replace(/Jalankan AI Refactor/g, 'Run Deep Analysis');
content = content.replace(/<Sparkles className="w-3.5 h-3.5 text-amber-400" \/>/g, '<Sparkles className="w-3.5 h-3.5 text-amber-400" />'); // Do nothing just check

fs.writeFileSync('src/components/ArtifactViewer.tsx', content, 'utf8');
