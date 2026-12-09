import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

export interface DoctorCheckResult {
  name: string;
  status: 'OK' | 'WARNING' | 'MISSING';
  versionOrDetail: string;
  fixInstruction: string;
}

export class CliDoctor {
  public static runDiagnostics(): DoctorCheckResult[] {
    const results: DoctorCheckResult[] = [];

    // 1. Node.js Check
    try {
      const nodeVer = process.version;
      const major = parseInt(nodeVer.replace('v', '').split('.')[0], 10);
      results.push({
        name: 'Node.js Runtime',
        status: major >= 18 ? 'OK' : 'WARNING',
        versionOrDetail: nodeVer,
        fixInstruction: major >= 18 ? 'Node.js environment is fully compliant.' : 'Upgrade Node.js to v18+ for optimal compatibility.'
      });
    } catch (e) {
      results.push({
        name: 'Node.js Runtime',
        status: 'MISSING',
        versionOrDetail: 'Not found',
        fixInstruction: 'Install Node.js from https://nodejs.org (v18 or higher required).'
      });
    }

    // 2. NPM / Package Manager Check
    try {
      const npmVer = execSync('npm --version', { encoding: 'utf-8' }).trim();
      results.push({
        name: 'NPM Package Manager',
        status: 'OK',
        versionOrDetail: `v${npmVer}`,
        fixInstruction: 'NPM is installed and ready.'
      });
    } catch (e) {
      results.push({
        name: 'NPM Package Manager',
        status: 'MISSING',
        versionOrDetail: 'Not found',
        fixInstruction: 'Ensure npm is installed with your Node.js distribution.'
      });
    }

    // 3. TypeScript Compiler Check
    try {
      const tscVer = execSync('npx tsc --version', { encoding: 'utf-8' }).trim();
      results.push({
        name: 'TypeScript Compiler (tsc)',
        status: 'OK',
        versionOrDetail: tscVer,
        fixInstruction: 'TypeScript compiler is available via npx.'
      });
    } catch (e) {
      results.push({
        name: 'TypeScript Compiler (tsc)',
        status: 'WARNING',
        versionOrDetail: 'Local/Global tsc not resolved',
        fixInstruction: 'Run `npm install` in project root to install TypeScript dependencies.'
      });
    }

    // 4. Git Version Control Check
    try {
      const gitVer = execSync('git --version', { encoding: 'utf-8' }).trim();
      results.push({
        name: 'Git Version Control',
        status: 'OK',
        versionOrDetail: gitVer,
        fixInstruction: 'Git is installed and configured.'
      });
    } catch (e) {
      results.push({
        name: 'Git Version Control',
        status: 'WARNING',
        versionOrDetail: 'Not found',
        fixInstruction: 'Install Git to enable version tracking and repository workflows.'
      });
    }

    // 5. Python Check (for AI/ML script runners)
    try {
      const pyVer = execSync('python3 --version', { encoding: 'utf-8' }).trim();
      results.push({
        name: 'Python 3 Environment',
        status: 'OK',
        versionOrDetail: pyVer,
        fixInstruction: 'Python 3 is available.'
      });
    } catch (e) {
      results.push({
        name: 'Python 3 Environment',
        status: 'WARNING',
        versionOrDetail: 'Not found (Optional)',
        fixInstruction: 'Install Python 3 if running local ML/script extensions.'
      });
    }

    // 6. Gemini API Key / LLM Config Check
    const hasKey = !!process.env.GEMINI_API_KEY || CliDoctor.checkConfigFileForKey();
    results.push({
      name: 'Gemini AI API Key',
      status: hasKey ? 'OK' : 'MISSING',
      versionOrDetail: hasKey ? 'Configured (Active)' : 'Not configured',
      fixInstruction: hasKey ? 'LLM authentication is active.' : 'Set key via `/key <api_key>` or `export GEMINI_API_KEY=your_key`.'
    });

    // 7. Workspace Dependency Check (`node_modules`)
    const hasModules = fs.existsSync(path.resolve(process.cwd(), 'node_modules')) || fs.existsSync(path.resolve(process.cwd(), '../node_modules'));
    results.push({
      name: 'Workspace node_modules',
      status: hasModules ? 'OK' : 'MISSING',
      versionOrDetail: hasModules ? 'Installed' : 'Missing',
      fixInstruction: hasModules ? 'Dependencies are installed.' : 'Run `npm install` or `npm run install:all` to populate packages.'
    });

    return results;
  }

  private static checkConfigFileForKey(): boolean {
    try {
      const configPath = path.resolve(process.cwd(), '.sempatin_config.json');
      if (fs.existsSync(configPath)) {
        const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        return !!data.apiKey;
      }
    } catch (e) {}
    return false;
  }

  public static formatDoctorReport(): string {
    const checks = CliDoctor.runDiagnostics();
    let report = '🩺 SEMPATIN CLI ENVIRONMENT DIAGNOSTIC REPORT\n';
    report += '═'.repeat(74) + '\n';

    let hasErrors = false;
    for (const check of checks) {
      let badge = '✅ [OK]';
      if (check.status === 'WARNING') {
        badge = '⚠️ [WARN]';
      } else if (check.status === 'MISSING') {
        badge = '❌ [MISSING]';
        hasErrors = true;
      }

      report += `${badge} ${check.name.padEnd(26, ' ')} : ${check.versionOrDetail}\n`;
      report += `     💡 Fix / Info: ${check.fixInstruction}\n`;
      report += '─'.repeat(74) + '\n';
    }

    report += hasErrors
      ? '\n⚠️ Some components require attention. Follow the fix instructions above.'
      : '\n🎉 All system dependencies and capability requirements are fully operational!';

    return report;
  }
}
