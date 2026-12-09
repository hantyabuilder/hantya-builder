const fs = require('fs');
let code = fs.readFileSync('src/components/ArtifactViewer.tsx', 'utf8');

const regex = /const \[quickFixIgnored, setQuickFixIgnored\] = useState<boolean>\(false\);/;

if (code.match(regex)) {
  code = code.replace(
    regex,
    `const [quickFixIgnored, setQuickFixIgnored] = useState<boolean>(false);

  // Reset ignore state if terminal is cleared or we switch artifacts
  useEffect(() => {
    if (errorCount === 0) setQuickFixIgnored(false);
  }, [errorCount, selectedId]);`
  );
  fs.writeFileSync('src/components/ArtifactViewer.tsx', code);
  console.log("Replaced successfully");
} else {
  console.log("Could not find regex");
}
