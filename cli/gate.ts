import readline from 'readline';

export class CliApprovalGate {
  private static isGateEnabled: boolean = false;

  public static setGateEnabled(enabled: boolean) {
    this.isGateEnabled = enabled;
  }

  public static getGateEnabled(): boolean {
    return this.isGateEnabled;
  }

  public static async requestApproval(actionDescription: string, filePath?: string): Promise<boolean> {
    if (!this.isGateEnabled) {
      return true; // Auto-approved if gate is disabled
    }

    console.log(`\n\x1b[35m\x1b[1m🛡️ [APPROVAL GATE SHIELD ACTIVATED]\x1b[0m`);
    console.log(`\x1b[33mProposed Action :\x1b[0m ${actionDescription}`);
    if (filePath) {
      console.log(`\x1b[33mTarget File Path:\x1b[0m ${filePath}`);
    }

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve) => {
      rl.question(`\x1b[36m\x1b[1mApprove execution? (y/n):\x1b[0m `, (answer) => {
        rl.close();
        const approved = answer.trim().toLowerCase() === 'y' || answer.trim().toLowerCase() === 'yes';
        if (approved) {
          console.log(`\x1b[32m✔ Action Approved by User.\x1b[0m\n`);
        } else {
          console.log(`\x1b[31m❌ Action Rejected by User.\x1b[0m\n`);
        }
        resolve(approved);
      });
    });
  }
}
