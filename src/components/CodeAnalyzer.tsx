import React, { useMemo } from 'react';

export interface Issue {
  id?: string;
  line: number;
  message: string;
  type: 'warning' | 'error';
  category?: 'syntax' | 'missing_import' | 'warning';
  symbolName?: string;
  suggestedFix?: string;
}

export const useCodeAnalysis = (code: string): Issue[] => {
  return useMemo(() => {
    if (!code) return [];
    const lines = code.split('\n');
    const detectedIssues: Issue[] = [];

    // Check first 40 lines for imports
    const headerCode = lines.slice(0, 40).join('\n');

    // 1. Missing React Hooks imports
    const commonHooks = ['useState', 'useEffect', 'useMemo', 'useCallback', 'useRef', 'useContext', 'useReducer'];
    const missingHooks: string[] = [];

    commonHooks.forEach((hook) => {
      const hookRegex = new RegExp(`\\b${hook}\\b`);
      if (hookRegex.test(code)) {
        const importRegex = new RegExp(`import\\s+.*\\b${hook}\\b.*from\\s+['"]react['"]`);
        if (!importRegex.test(headerCode)) {
          missingHooks.push(hook);
        }
      }
    });

    if (missingHooks.length > 0) {
      detectedIssues.push({
        id: 'missing_react_hooks',
        line: 1,
        message: `Missing React hook import: ${missingHooks.join(', ')}`,
        type: 'error',
        category: 'missing_import',
        symbolName: missingHooks.join(', '),
        suggestedFix: `import { ${missingHooks.join(', ')} } from 'react';`,
      });
    }

    // 2. Missing Motion import
    if (
      (code.includes('<motion.') || code.includes('AnimatePresence')) &&
      !headerCode.includes('motion/react') &&
      !headerCode.includes('framer-motion')
    ) {
      detectedIssues.push({
        id: 'missing_motion',
        line: 1,
        message: 'Missing motion import from "motion/react"',
        type: 'error',
        category: 'missing_import',
        symbolName: 'motion',
        suggestedFix: "import { motion, AnimatePresence } from 'motion/react';",
      });
    }

    // 3. Line by line analysis (Syntax & Warning rules)
    lines.forEach((line, index) => {
      const lineNo = index + 1;

      // Debug console.log
      if (/console\.log\(/.test(line) && !line.includes('eslint-disable')) {
        detectedIssues.push({
          id: `console_log_${lineNo}`,
          line: lineNo,
          message: `Potential debug statement found: console.log`,
          type: 'warning',
          category: 'syntax',
          suggestedFix: '// Remove console.log or suppress warning',
        });
      }

      // Usage of "any" type
      if ((/: any\b/.test(line) || /as any\b/.test(line)) && !line.includes('eslint-disable')) {
        detectedIssues.push({
          id: `explicit_any_${lineNo}`,
          line: lineNo,
          message: `Usage of "any" type detected at line ${lineNo}`,
          type: 'warning',
          category: 'syntax',
          suggestedFix: 'Replace "any" with specific type or unknown',
        });
      }

      // Syntax anomaly: double semicolons
      if (/;;/.test(line)) {
        detectedIssues.push({
          id: `double_semicolon_${lineNo}`,
          line: lineNo,
          message: `Syntax error: duplicate semicolon ";;" at line ${lineNo}`,
          type: 'error',
          category: 'syntax',
          suggestedFix: 'Remove extra semicolon',
        });
      }

      // Syntax anomaly: trailing comma in JSON-like object or array destructuring
      if (/\),\s*\}/.test(line) || /\],\s*\]/.test(line)) {
        detectedIssues.push({
          id: `syntax_trailing_${lineNo}`,
          line: lineNo,
          message: `Potential syntax error near closing bracket at line ${lineNo}`,
          type: 'error',
          category: 'syntax',
          suggestedFix: 'Clean up trailing commas or syntax brackets',
        });
      }
    });

    return detectedIssues;
  }, [code]);
};

// One-click Code Transformer Utilities
export const applyAutoFixSyntax = (code: string): string => {
  let fixed = code;

  // 1. Fix double semicolons
  fixed = fixed.replace(/;;+/g, ';');

  // 2. Fix explicit console.log by commenting or cleaning
  fixed = fixed.replace(/(?<!\/\/.*)\bconsole\.log\((.*?)\);?/g, '// console.log($1);');

  // 3. Replace : any with : unknown
  fixed = fixed.replace(/:\s*any\b/g, ': unknown');

  return fixed;
};

export const applyAddMissingImport = (code: string): string => {
  let fixed = code;
  const lines = fixed.split('\n');

  // Check for React missing hooks
  const commonHooks = ['useState', 'useEffect', 'useMemo', 'useCallback', 'useRef', 'useContext', 'useReducer'];
  const neededHooks: string[] = [];

  commonHooks.forEach((hook) => {
    if (new RegExp(`\\b${hook}\\b`).test(fixed)) {
      if (!new RegExp(`import\\s+.*\\b${hook}\\b.*from\\s+['"]react['"]`).test(lines.slice(0, 30).join('\n'))) {
        neededHooks.push(hook);
      }
    }
  });

  // Handle React hooks import insertion
  if (neededHooks.length > 0) {
    let reactImportIndex = lines.findIndex((l) => /import\s+.*from\s+['"]react['"]/.test(l));

    if (reactImportIndex !== -1) {
      const existingLine = lines[reactImportIndex];
      const match = existingLine.match(/import\s+({[^}]+}|[A-Za-z0-9_$]+|\*\s+as\s+[A-Za-z0-9_$]+)(?:\s*,\s*({[^}]+}))?\s+from\s+['"]react['"]/);

      if (match) {
        if (existingLine.includes('{')) {
          // Merge into existing bracket import
          const bracketContent = existingLine.substring(existingLine.indexOf('{') + 1, existingLine.indexOf('}'));
          const existingSpecifiers = bracketContent.split(',').map((s) => s.trim()).filter(Boolean);
          const combined = Array.from(new Set([...existingSpecifiers, ...neededHooks])).join(', ');
          lines[reactImportIndex] = existingLine.replace(/\{[^}]+\}/, `{ ${combined} }`);
        } else {
          // Convert default import to default + specifiers import
          const defaultImport = match[1].trim();
          lines[reactImportIndex] = `import ${defaultImport}, { ${neededHooks.join(', ')} } from 'react';`;
        }
      }
    } else {
      // Add new React import at line 0
      lines.unshift(`import React, { ${neededHooks.join(', ')} } from 'react';`);
    }
  }

  // Handle Motion import insertion if missing
  if ((code.includes('<motion.') || code.includes('AnimatePresence')) && !code.includes('motion/react') && !code.includes('framer-motion')) {
    lines.unshift("import { motion, AnimatePresence } from 'motion/react';");
  }

  return lines.join('\n');
};

export const applySuppressWarning = (code: string, targetLine?: number): string => {
  const lines = code.split('\n');

  if (targetLine && targetLine > 0 && targetLine <= lines.length) {
    const idx = targetLine - 1;
    const indent = lines[idx].match(/^\s*/)?.[0] || '';
    lines.splice(idx, 0, `${indent}// eslint-disable-next-line`);
  } else {
    // Add top-level file suppression
    lines.unshift('/* eslint-disable */');
  }

  return lines.join('\n');
};

export const CodeAnalyzer: React.FC<{ code: string }> = ({ code }) => {
  const issues = useCodeAnalysis(code);

  return (
    <div className="space-y-2 p-4">
      {issues.length > 0 ? (
        issues.map((issue, index) => (
          <div
            key={index}
            className={`p-2 rounded text-xs font-mono ${
              issue.type === 'error'
                ? 'bg-rose-950/30 text-rose-300 border border-rose-900/30'
                : 'bg-amber-950/30 text-amber-300 border border-amber-900/30'
            }`}
          >
            Line {issue.line}: {issue.message}
          </div>
        ))
      ) : (
        <div className="p-2 rounded text-xs font-mono bg-emerald-950/30 text-emerald-300 border border-emerald-900/30">
          No major issues detected.
        </div>
      )}
    </div>
  );
};
