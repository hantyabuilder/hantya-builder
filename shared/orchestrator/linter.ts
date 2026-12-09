import fs from 'fs';
import path from 'path';

export interface LinterSyntaxError {
  file: string;
  line: number;
  message: string;
  codeSnippet?: string;
  severity: 'error' | 'warning';
}

export interface LinterUnusedImport {
  file: string;
  line: number;
  symbol: string;
  source: string;
  message: string;
  fixSnippet?: string;
}

export interface LinterCircularDependency {
  cycle: string[];
  formattedChain: string;
  severity: 'error' | 'warning';
}

export interface ProjectLinterReport {
  scannedFilesCount: number;
  scannedLinesCount: number;
  cleanFilesCount: number;
  healthScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  issuesCount: {
    syntaxErrors: number;
    unusedImports: number;
    circularDependencies: number;
    total: number;
  };
  syntaxErrors: LinterSyntaxError[];
  unusedImports: LinterUnusedImport[];
  circularDependencies: LinterCircularDependency[];
  fileIssueMap: Record<string, { syntax: number; unused: number; circular: number }>;
  summary: string;
  timestamp: string;
}

export class ProjectLinterEngine {
  public static scanProject(projectRoot: string): ProjectLinterReport {
    if (!fs.existsSync(projectRoot)) {
      throw new Error(`Project root directory not found: ${projectRoot}`);
    }

    const syntaxErrors: LinterSyntaxError[] = [];
    const unusedImports: LinterUnusedImport[] = [];
    const circularDependencies: LinterCircularDependency[] = [];
    const fileIssueMap: Record<string, { syntax: number; unused: number; circular: number }> = {};

    let scannedFilesCount = 0;
    let scannedLinesCount = 0;

    const fileList: Array<{ absolutePath: string; relativePath: string }> = [];

    const getRelativePath = (fullPath: string) => {
      return path.relative(projectRoot, fullPath).replace(/\\/g, '/');
    };

    const collectFiles = (dir: string) => {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        if (['node_modules', '.git', 'dist', 'build', '.next', 'coverage', 'shared'].includes(item)) continue;
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          collectFiles(fullPath);
        } else {
          const ext = path.extname(item).toLowerCase();
          if (['.ts', '.tsx', '.js', '.jsx'].includes(ext)) {
            fileList.push({
              absolutePath: fullPath,
              relativePath: getRelativePath(fullPath)
            });
          }
        }
      }
    };

    collectFiles(projectRoot);
    scannedFilesCount = fileList.length;

    const dependencyGraph: Record<string, string[]> = {};

    for (const fileObj of fileList) {
      const relPath = fileObj.relativePath;
      fileIssueMap[relPath] = { syntax: 0, unused: 0, circular: 0 };

      let content = '';
      try {
        content = fs.readFileSync(fileObj.absolutePath, 'utf-8');
      } catch (err) {
        continue;
      }

      const lines = content.split('\n');
      scannedLinesCount += lines.length;

      let braceBalance = 0;
      let parenBalance = 0;
      let squareBalance = 0;
      let inTemplateLiteral = false;

      lines.forEach((line, idx) => {
        const lineNo = idx + 1;
        const trimmed = line.trim();

        if (/;;/.test(line) && !line.includes('eslint-disable')) {
          syntaxErrors.push({
            file: relPath,
            line: lineNo,
            message: `Syntax Anomaly: Duplicate semicolon ";;"`,
            codeSnippet: trimmed,
            severity: 'warning'
          });
          fileIssueMap[relPath].syntax++;
        }

        if (/\b(const|let)\s+;/.test(line)) {
          syntaxErrors.push({
            file: relPath,
            line: lineNo,
            message: `Syntax Error: Invalid variable declaration without identifier`,
            codeSnippet: trimmed,
            severity: 'error'
          });
          fileIssueMap[relPath].syntax++;
        }

        const cleanLine = line.replace(/\/\/.*$/, '').replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, '');
        for (let i = 0; i < cleanLine.length; i++) {
          const char = cleanLine[i];
          if (char === '`') inTemplateLiteral = !inTemplateLiteral;
          if (inTemplateLiteral) continue;

          if (char === '{') braceBalance++;
          else if (char === '}') braceBalance--;
          else if (char === '(') parenBalance++;
          else if (char === ')') parenBalance--;
          else if (char === '[') squareBalance++;
          else if (char === ']') squareBalance--;
        }
      });

      if (braceBalance !== 0) {
        syntaxErrors.push({
          file: relPath,
          line: lines.length,
          message: `Syntax Error: Unmatched curly braces '{ }' (balance offset: ${braceBalance > 0 ? '+' : ''}${braceBalance})`,
          codeSnippet: lines[lines.length - 1]?.trim() || '',
          severity: 'error'
        });
        fileIssueMap[relPath].syntax++;
      }

      if (parenBalance !== 0) {
        syntaxErrors.push({
          file: relPath,
          line: lines.length,
          message: `Syntax Error: Unmatched parentheses '( )' (balance offset: ${parenBalance > 0 ? '+' : ''}${parenBalance})`,
          codeSnippet: lines[lines.length - 1]?.trim() || '',
          severity: 'error'
        });
        fileIssueMap[relPath].syntax++;
      }

      if (squareBalance !== 0) {
        syntaxErrors.push({
          file: relPath,
          line: lines.length,
          message: `Syntax Error: Unmatched brackets '[ ]' (balance offset: ${squareBalance > 0 ? '+' : ''}${squareBalance})`,
          codeSnippet: lines[lines.length - 1]?.trim() || '',
          severity: 'error'
        });
        fileIssueMap[relPath].syntax++;
      }

      const importLineIndices = new Set<number>();
      const importedSymbols: Array<{ symbol: string; source: string; line: number }> = [];

      const importRegex = /import\s+(?:type\s+)?(?:([a-zA-Z0-9_$]+)\s*,?\s*)?(?:\{([^}]+)\})?\s*(?:\*\s+as\s+([a-zA-Z0-9_$]+))?\s*from\s*['"]([^'"]+)['"]/g;

      lines.forEach((line, idx) => {
        const lineNo = idx + 1;
        let match: RegExpExecArray | null;
        const re = new RegExp(importRegex);
        while ((match = re.exec(line)) !== null) {
          importLineIndices.add(idx);

          const defaultImport = match[1]?.trim();
          const namedImportsStr = match[2]?.trim();
          const namespaceImport = match[3]?.trim();
          const source = match[4]?.trim();

          if (!source || source.endsWith('.css') || source.endsWith('.scss') || source.endsWith('.svg') || source.endsWith('.png')) {
            continue;
          }

          if (defaultImport && defaultImport !== 'React') {
            importedSymbols.push({ symbol: defaultImport, source, line: lineNo });
          }

          if (namedImportsStr) {
            const parts = namedImportsStr.split(',');
            for (const part of parts) {
              const cleanPart = part.trim();
              if (!cleanPart) continue;

              let symbolName = cleanPart;
              if (cleanPart.includes(' as ')) {
                symbolName = cleanPart.split(/\s+as\s+/)[1].trim();
              }

              if (symbolName && symbolName !== 'React') {
                importedSymbols.push({ symbol: symbolName, source, line: lineNo });
              }
            }
          }

          if (namespaceImport) {
            importedSymbols.push({ symbol: namespaceImport, source, line: lineNo });
          }
        }
      });

      const bodyCodeLines = lines.filter((_, idx) => !importLineIndices.has(idx));
      const bodyCode = bodyCodeLines.join('\n');

      for (const item of importedSymbols) {
        const symbolRegex = new RegExp(`\\b${item.symbol}\\b`);
        if (!symbolRegex.test(bodyCode)) {
          unusedImports.push({
            file: relPath,
            line: item.line,
            symbol: item.symbol,
            source: item.source,
            message: `Unused import '${item.symbol}' from '${item.source}'`
          });
          fileIssueMap[relPath].unused++;
        }
      }

      const importsForDep: string[] = [];
      const depRegex = /(?:from|import|require)\s*['"](\.?\.\/[^'"]+)['"]/g;
      let depMatch: RegExpExecArray | null;

      while ((depMatch = depRegex.exec(content)) !== null) {
        const rawTarget = depMatch[1];
        const dir = path.dirname(relPath);
        const resolvedPath = path.join(dir, rawTarget).replace(/\\/g, '/');

        const candidates = [
          resolvedPath,
          resolvedPath + '.ts',
          resolvedPath + '.tsx',
          resolvedPath + '.js',
          resolvedPath + '.jsx',
          path.join(resolvedPath, 'index.ts').replace(/\\/g, '/'),
          path.join(resolvedPath, 'index.tsx').replace(/\\/g, '/')
        ];

        for (const candidate of candidates) {
          const norm = path.normalize(candidate).replace(/\\/g, '/');
          if (fs.existsSync(path.join(projectRoot, norm)) && !fs.statSync(path.join(projectRoot, norm)).isDirectory()) {
            if (!importsForDep.includes(norm)) {
              importsForDep.push(norm);
            }
            break;
          }
        }
      }

      dependencyGraph[relPath] = importsForDep;
    }

    const detectedCycleKeys = new Set<string>();

    const dfs = (node: string, visited: Set<string>, stack: Set<string>, pathStack: string[]) => {
      visited.add(node);
      stack.add(node);
      pathStack.push(node);

      const neighbors = dependencyGraph[node] || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          dfs(neighbor, visited, stack, pathStack);
        } else if (stack.has(neighbor)) {
          const cycleStartIdx = pathStack.indexOf(neighbor);
          if (cycleStartIdx !== -1) {
            const cyclePath = pathStack.slice(cycleStartIdx);
            cyclePath.push(neighbor);

            const minIdx = cyclePath.slice(0, -1).indexOf(cyclePath.slice(0, -1).reduce((min, cur) => cur < min ? cur : min, cyclePath[0]));
            const normalizedCycle = [...cyclePath.slice(minIdx, -1), ...cyclePath.slice(0, minIdx), cyclePath[minIdx]];
            const cycleKey = normalizedCycle.join('->');

            if (!detectedCycleKeys.has(cycleKey)) {
              detectedCycleKeys.add(cycleKey);
              const formattedChain = cyclePath.map(p => p.split('/').pop() || p).join(' ➔ ');

              circularDependencies.push({
                cycle: cyclePath,
                formattedChain,
                severity: 'warning'
              });

              cyclePath.forEach(p => {
                if (fileIssueMap[p]) {
                  fileIssueMap[p].circular++;
                }
              });
            }
          }
        }
      }

      stack.delete(node);
      pathStack.pop();
    };

    const globalVisited = new Set<string>();
    for (const fileNode of Object.keys(dependencyGraph)) {
      if (!globalVisited.has(fileNode)) {
        dfs(fileNode, globalVisited, new Set<string>(), []);
      }
    }

    let cleanFilesCount = 0;
    for (const relPath of Object.keys(fileIssueMap)) {
      const issueObj = fileIssueMap[relPath];
      if (issueObj.syntax === 0 && issueObj.unused === 0 && issueObj.circular === 0) {
        cleanFilesCount++;
      }
    }

    const totalSyntax = syntaxErrors.length;
    const totalUnused = unusedImports.length;
    const totalCircular = circularDependencies.length;
    const totalIssues = totalSyntax + totalUnused + totalCircular;

    let healthScore = 100 - (totalSyntax * 15) - (totalCircular * 10) - (totalUnused * 2);
    if (scannedFilesCount > 0 && totalIssues === 0) healthScore = 100;
    healthScore = Math.max(0, Math.min(100, Math.round(healthScore)));

    let grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' = 'A+';
    if (healthScore >= 95) grade = 'A+';
    else if (healthScore >= 90) grade = 'A';
    else if (healthScore >= 80) grade = 'B';
    else if (healthScore >= 70) grade = 'C';
    else if (healthScore >= 60) grade = 'D';
    else grade = 'F';

    let summary = `Scanned ${scannedFilesCount} files (${scannedLinesCount} lines). `;
    if (totalIssues === 0) {
      summary += `Project is in pristine health! 0 errors, 0 unused imports, 0 circular dependencies.`;
    } else {
      summary += `Detected ${totalIssues} total item(s): ${totalSyntax} syntax errors, ${totalUnused} unused imports, and ${totalCircular} circular dependency loops.`;
    }

    return {
      scannedFilesCount,
      scannedLinesCount,
      cleanFilesCount,
      healthScore,
      grade,
      issuesCount: {
        syntaxErrors: totalSyntax,
        unusedImports: totalUnused,
        circularDependencies: totalCircular,
        total: totalIssues
      },
      syntaxErrors,
      unusedImports,
      circularDependencies,
      fileIssueMap,
      summary,
      timestamp: new Date().toISOString()
    };
  }

  public static fixUnusedImports(projectRoot: string, fileRelPath: string, symbolToFix?: string): boolean {
    const fullPath = path.join(projectRoot, fileRelPath);
    if (!fs.existsSync(fullPath)) return false;

    let content = fs.readFileSync(fullPath, 'utf-8');
    const lines = content.split('\n');
    let modified = false;

    const newLines = lines.map(line => {
      if (!line.trim().startsWith('import')) return line;

      if (symbolToFix) {
        if (line.includes(`{`) && line.includes(symbolToFix)) {
          const regex = new RegExp(`\\b${symbolToFix}\\b\\s*,?`, 'g');
          let updated = line.replace(regex, '').replace(/\{\s*,\s*/, '{ ').replace(/,\s*\}/, ' }');
          if (updated.replace(/import\s+type\s*/, '').trim().startsWith('{ }')) {
            modified = true;
            return '';
          }
          if (updated !== line) modified = true;
          return updated;
        }
      }
      return line;
    }).filter(line => line !== '');

    if (modified) {
      fs.writeFileSync(fullPath, newLines.join('\n'), 'utf-8');
      return true;
    }
    return false;
  }
}
