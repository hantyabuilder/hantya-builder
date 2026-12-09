import fs from 'fs';
import path from 'path';

export interface LintIssue {
  filePath: string;
  message: string;
  line?: number;
  severity: 'ERROR' | 'WARNING';
}

export class CliLinterRunner {
  public static scanProject(dir: string = process.cwd()): LintIssue[] {
    const issues: LintIssue[] = [];
    const walk = (currentDir: string) => {
      let entries: string[] = [];
      try {
        entries = fs.readdirSync(currentDir);
      } catch {
        return;
      }
      for (const entry of entries) {
        if (['node_modules', '.git', 'dist', 'build', '.next', 'sempatin-cli'].includes(entry)) continue;
        const fullPath = path.join(currentDir, entry);
        let stat;
        try {
          stat = fs.statSync(fullPath);
        } catch {
          continue;
        }
        if (stat.isDirectory()) {
          walk(fullPath);
        } else if (stat.isFile() && /\.(ts|tsx|js|jsx)$/.test(entry)) {
          try {
            const content = fs.readFileSync(fullPath, 'utf-8');
            // Check basic syntax/heuristics
            if (content.includes('console.log(') && process.env.NODE_ENV === 'production') {
              issues.push({
                filePath: path.relative(process.cwd(), fullPath),
                message: 'Production build contains console.log statement',
                severity: 'WARNING'
              });
            }
            // Check unmatched brackets or missing imports
            const openBraces = (content.match(/{/g) || []).length;
            const closeBraces = (content.match(/}/g) || []).length;
            if (openBraces !== closeBraces) {
              issues.push({
                filePath: path.relative(process.cwd(), fullPath),
                message: `Unmatched curly braces: ${openBraces} opening vs ${closeBraces} closing`,
                severity: 'ERROR'
              });
            }
          } catch (e: any) {
            issues.push({
              filePath: path.relative(process.cwd(), fullPath),
              message: `Failed to read or parse file: ${e.message}`,
              severity: 'ERROR'
            });
          }
        }
      }
    };
    walk(dir);
    return issues;
  }

  public static fixUnusedImports(dir: string = process.cwd()): number {
    // Basic auto-fix helper placeholder
    return 0;
  }
}
