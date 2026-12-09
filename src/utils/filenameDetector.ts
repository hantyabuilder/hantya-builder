export function detectFilename(code: string, language: string, index: number = 1): string {
  const rawLang = (language || '').trim().toLowerCase();

  const extMap: Record<string, string> = {
    tsx: 'tsx',
    jsx: 'jsx',
    typescript: 'ts',
    ts: 'ts',
    javascript: 'js',
    js: 'js',
    html: 'html',
    css: 'css',
    json: 'json',
    svg: 'svg',
    python: 'py',
    py: 'py',
    sql: 'sql',
    sh: 'sh',
    bash: 'sh',
    md: 'md',
    markdown: 'md',
  };

  const ext = extMap[rawLang] || (rawLang && rawLang !== 'plaintext' ? rawLang : 'tsx');

  // 1. Check for explicit filename comment in first 10 lines
  const lines = code.split('\n').slice(0, 10);
  for (const line of lines) {
    const trimmed = line.trim();
    const commentMatch = trimmed.match(/^(?:\/\/\s*|\/\*\s*|<!--\s*|#\s*)(?:file(?:name)?:?\s*)?([a-zA-Z0-9_\-\.\/]+\.[a-zA-Z0-9]+)/i);
    if (commentMatch && commentMatch[1]) {
      const matchedPath = commentMatch[1];
      const filename = matchedPath.split('/').pop() || matchedPath;
      if (filename.includes('.')) {
        return filename;
      }
    }
  }

  // 2. Check HTML
  if (rawLang === 'html' || code.includes('<!DOCTYPE html') || code.includes('<html')) {
    return index > 1 ? `index_${index}.html` : 'index.html';
  }

  // 3. Check CSS
  if (rawLang === 'css' || code.includes('@import') || code.includes('@tailwindcss')) {
    return index > 1 ? `styles_${index}.css` : 'styles.css';
  }

  // 4. Check JSON
  if (rawLang === 'json') {
    if (code.includes('"name":') && code.includes('"dependencies":')) return 'package.json';
    if (code.includes('"compilerOptions":')) return 'tsconfig.json';
    return index > 1 ? `data_${index}.json` : 'data.json';
  }

  // 5. Check Python
  if (rawLang === 'python' || rawLang === 'py') {
    const defMatch = code.match(/def\s+([a-zA-Z0-9_]+)\s*\(/);
    if (defMatch && defMatch[1] && !['__init__', 'main'].includes(defMatch[1])) {
      return `${defMatch[1]}.py`;
    }
    const classMatch = code.match(/class\s+([a-zA-Z0-9_]+)/);
    if (classMatch && classMatch[1]) {
      return `${classMatch[1]}.py`;
    }
    return index > 1 ? `script_${index}.py` : 'main.py';
  }

  // 6. Check SQL
  if (rawLang === 'sql') {
    const tableMatch = code.match(/(?:CREATE|ALTER|DROP)\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)/i);
    if (tableMatch && tableMatch[1]) {
      return `${tableMatch[1]}.sql`;
    }
    return index > 1 ? `schema_${index}.sql` : 'schema.sql';
  }

  // 7. Check React / JS / TS Component / Function / Class / Interface declarations
  const componentPatterns = [
    // Export default function/class
    /export\s+default\s+(?:function|class)\s+([A-Za-z0-9_]+)/,
    // Export function/class
    /export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)/,
    /export\s+class\s+([A-Za-z0-9_]+)/,
    // Export const functionName = ... or export const ComponentName = ...
    /export\s+const\s+([A-Za-z0-9_]+)\s*[:=]/,
    // Regular function declarations
    /(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/,
    // Arrow function / const function declarations
    /const\s+([A-Za-z0-9_]+)\s*:\s*React\.FC/,
    /const\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?\(/,
    /const\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?function/,
    // Class / Interface / Type / Enum
    /class\s+([A-Za-z0-9_]+)/,
    /interface\s+([A-Za-z0-9_]+)/,
    /type\s+([A-Za-z0-9_]+)\s*=/,
    /enum\s+([A-Za-z0-9_]+)/,
  ];

  for (const pattern of componentPatterns) {
    const match = code.match(pattern);
    if (match && match[1]) {
      const name = match[1];
      // Skip generic noise names
      if (
        name &&
        !['Component', 'Props', 'AppProps', 'State', 'Data', 'IProps', 'Children', 'FC', 'React', 'Promise', 'Array'].includes(name)
      ) {
        return `${name}.${ext}`;
      }
    }
  }

  // 8. Check Express / Node Server
  if (code.includes('express()') || code.includes('app.listen') || code.includes('createServer')) {
    return index > 1 ? `server_${index}.${ext}` : `server.${ext}`;
  }

  // 9. Extract first prominent camelCase or PascalCase identifier from code
  const identifierMatch = code.match(/\b([A-Z][a-zA-Z0-9_]{2,}|[a-z]+[A-Z][a-zA-Z0-9_]+)\b/);
  if (identifierMatch && identifierMatch[1]) {
    const candidateName = identifierMatch[1];
    if (!['React', 'useState', 'useEffect', 'useContext', 'useRef', 'useCallback', 'useMemo', 'Console', 'String', 'Number', 'Boolean', 'Object', 'Function'].includes(candidateName)) {
      return `${candidateName}.${ext}`;
    }
  }

  // 10. Meaningful domain fallback (never use "Code_" or "code_")
  if (ext === 'tsx' || ext === 'jsx') {
    return index > 1 ? `Component_${index}.${ext}` : `Component.${ext}`;
  }

  return index > 1 ? `FunctionModule_${index}.${ext}` : `FunctionModule.${ext}`;
}

