import path from 'path';
import { ProjectLinterEngine } from '../src/lib/ProjectLinterEngine.js';

// ANSI Color Constants for Terminal Output
const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgPurple: '\x1b[45m'
};

export class CliLinterRunner {
  public static runScan(targetDir: string = process.cwd()) {
    console.log(`\n${COLORS.bold}${COLORS.cyan}🔍 [CLI LINTER] Scanning project code at:${COLORS.reset} ${targetDir}\n`);

    try {
      const report = ProjectLinterEngine.scanProject(targetDir);

      // Print Summary Header Box
      const gradeColor = report.grade.startsWith('A') ? COLORS.green : report.grade === 'B' ? COLORS.yellow : COLORS.red;
      console.log(`${COLORS.bold}=========================================================================${COLORS.reset}`);
      console.log(`${COLORS.bold}               PROJECT CODE HEALTH REPORT & AST AUDIT                  ${COLORS.reset}`);
      console.log(`${COLORS.bold}=========================================================================${COLORS.reset}`);
      console.log(`  Health Score : ${gradeColor}${COLORS.bold}${report.healthScore}/100${COLORS.reset} (Grade: ${gradeColor}${COLORS.bold}${report.grade}${COLORS.reset})`);
      console.log(`  Files Scanned: ${COLORS.bold}${report.scannedFilesCount}${COLORS.reset} (${report.scannedLinesCount} total lines)`);
      console.log(`  Clean Files  : ${COLORS.green}${COLORS.bold}${report.cleanFilesCount}${COLORS.reset} / ${report.scannedFilesCount}`);
      console.log(`  Issues Found : ${report.issuesCount.total > 0 ? COLORS.yellow : COLORS.green}${COLORS.bold}${report.issuesCount.total}${COLORS.reset}`);
      console.log(`    - Syntax Errors : ${report.issuesCount.syntaxErrors > 0 ? COLORS.red : COLORS.green}${report.issuesCount.syntaxErrors}${COLORS.reset}`);
      console.log(`    - Unused Imports: ${report.issuesCount.unusedImports > 0 ? COLORS.yellow : COLORS.green}${report.issuesCount.unusedImports}${COLORS.reset}`);
      console.log(`    - Circular Loops: ${report.issuesCount.circularDependencies > 0 ? COLORS.magenta : COLORS.green}${report.issuesCount.circularDependencies}${COLORS.reset}`);
      console.log(`${COLORS.bold}-------------------------------------------------------------------------${COLORS.reset}`);
      console.log(`  Summary      : ${report.summary}`);
      console.log(`${COLORS.bold}=========================================================================${COLORS.reset}\n`);

      // Print Syntax Errors
      if (report.syntaxErrors.length > 0) {
        console.log(`${COLORS.bold}${COLORS.red}🚨 SYNTAX ERRORS (${report.syntaxErrors.length}):${COLORS.reset}`);
        report.syntaxErrors.forEach((err, idx) => {
          console.log(`  ${COLORS.bold}${idx + 1}. File:${COLORS.reset} ${COLORS.cyan}${err.file}:${err.line}${COLORS.reset}`);
          console.log(`     ${COLORS.red}Message:${COLORS.reset} ${err.message}`);
          if (err.codeSnippet) {
            console.log(`     ${COLORS.dim}Snippet:${COLORS.reset} ${err.codeSnippet}`);
          }
        });
        console.log('');
      }

      // Print Unused Imports
      if (report.unusedImports.length > 0) {
        console.log(`${COLORS.bold}${COLORS.yellow}⚠️ UNUSED IMPORTS (${report.unusedImports.length}):${COLORS.reset}`);
        report.unusedImports.forEach((imp, idx) => {
          console.log(`  ${COLORS.bold}${idx + 1}. File:${COLORS.reset} ${COLORS.cyan}${imp.file}:${imp.line}${COLORS.reset}`);
          console.log(`     ${COLORS.yellow}Symbol:${COLORS.reset} '${imp.symbol}' imported from '${imp.source}'`);
        });
        console.log('');
      }

      // Print Circular Dependencies
      if (report.circularDependencies.length > 0) {
        console.log(`${COLORS.bold}${COLORS.magenta}🔄 CIRCULAR DEPENDENCY LOOPS (${report.circularDependencies.length}):${COLORS.reset}`);
        report.circularDependencies.forEach((circ, idx) => {
          console.log(`  ${COLORS.bold}${idx + 1}. Cycle:${COLORS.reset} ${circ.formattedChain}`);
        });
        console.log('');
      }

      return report;
    } catch (err: any) {
      console.error(`${COLORS.red}❌ Linter error: ${err.message}${COLORS.reset}`);
      return null;
    }
  }

  public static fixAllUnusedImports(targetDir: string = process.cwd()) {
    console.log(`\n${COLORS.bold}${COLORS.cyan}🛠️ [CLI AUTO-FIX] Cleaning up unused imports across project...${COLORS.reset}\n`);
    const report = ProjectLinterEngine.scanProject(targetDir);
    if (report.unusedImports.length === 0) {
      console.log(`${COLORS.green}✨ No unused imports to clean! Project is clean.${COLORS.reset}\n`);
      return;
    }

    let fixedCount = 0;
    for (const imp of report.unusedImports) {
      const success = ProjectLinterEngine.fixUnusedImports(targetDir, imp.file, imp.symbol);
      if (success) {
        fixedCount++;
        console.log(`  ${COLORS.green}✔ Fixed:${COLORS.reset} Removed '${imp.symbol}' from ${imp.file}`);
      }
    }

    console.log(`\n${COLORS.bold}${COLORS.green}🎉 Successfully cleaned ${fixedCount} unused import(s)!${COLORS.reset}\n`);
  }
}
