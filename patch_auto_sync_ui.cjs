const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

const target2 = `              <button
                onClick={() => setMode('code')}
                className={\`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors \${
                  mode === 'code' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }\`}
                title="Code"
              >
                <Code2 className="w-3 h-3" />
                <span>Code</span>
              </button>`;

if (code.includes(target2)) {
  code = code.replace(target2, target2 + `
              <button
                onClick={() => setMode('edit')}
                className={\`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors \${
                  mode === 'edit' ? 'bg-indigo-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                }\`}
                title="Edit"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit</span>
              </button>`);
  console.log("Success 2");
} else {
  console.log("Fail 2");
}

const target3 = `            {mode === 'code' ? (
              <div className="h-full overflow-auto p-4 leading-relaxed text-zinc-300 selection:bg-indigo-500/30">
                {renderArtifactsEnginePanel(art)}
                <AnnotatedCodeRenderer code={art.code} />
              </div>
            ) : mode === 'diff' ? (`;

if (code.includes(target3)) {
  code = code.replace(target3, `            {mode === 'code' ? (
              <div className="h-full overflow-auto p-4 leading-relaxed text-zinc-300 selection:bg-indigo-500/30">
                {renderArtifactsEnginePanel(art)}
                <AnnotatedCodeRenderer code={art.code} />
              </div>
            ) : mode === 'edit' ? (
              <div className="h-full overflow-hidden flex flex-col bg-[#050505]">
                <textarea
                  value={editedCodes[art.id] ?? art.code}
                  onChange={(e) => handleCodeChange(art.id, art.filename || 'Artifact', e.target.value)}
                  className="flex-1 w-full p-4 bg-transparent text-zinc-300 font-mono text-xs resize-none focus:outline-none custom-scrollbar whitespace-pre"
                  spellCheck={false}
                />
              </div>
            ) : mode === 'diff' ? (`);
  console.log("Success 3");
} else {
  console.log("Fail 3");
}

const target4 = `          {/* File Explorer Toggle */}`;
if (code.includes(target4)) {
  code = code.replace(target4, `          {/* Auto Sync Toggle */}
          <button
            onClick={() => setIsAutoSyncEnabled(!isAutoSyncEnabled)}
            className={\`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium font-mono border transition-all \${
              isAutoSyncEnabled
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 font-semibold shadow-sm'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }\`}
            title={isAutoSyncEnabled ? 'Auto-Sync is ON' : 'Auto-Sync is OFF'}
          >
            <RefreshCw className={\`w-3.5 h-3.5 \${isAutoSyncEnabled ? 'animate-spin-slow text-emerald-400' : 'text-zinc-500'}\`} />
            <span className="hidden sm:inline">Auto-Sync</span>
          </button>
          
          {/* File Explorer Toggle */}`);
  console.log("Success 4");
} else {
  console.log("Fail 4");
}

fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
