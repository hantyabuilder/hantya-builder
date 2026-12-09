import fs from 'fs';
import path from 'path';

export class CliApprovalGate {
  private static configFile = path.resolve(process.cwd(), '.sempatin_config.json');

  public static getGateEnabled(): boolean {
    try {
      if (fs.existsSync(this.configFile)) {
        const config = JSON.parse(fs.readFileSync(this.configFile, 'utf-8'));
        return config.gateEnabled ?? true;
      }
    } catch {}
    return true; // Default to shielded
  }

  public static setGateEnabled(enabled: boolean): void {
    let config: any = {};
    try {
      if (fs.existsSync(this.configFile)) {
        config = JSON.parse(fs.readFileSync(this.configFile, 'utf-8'));
      }
    } catch {}
    config.gateEnabled = enabled;
    try {
      fs.writeFileSync(this.configFile, JSON.stringify(config, null, 2), 'utf-8');
    } catch {}
  }
}
