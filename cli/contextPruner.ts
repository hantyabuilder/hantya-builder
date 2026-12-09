export class CliContextPruner {
  public static pruneHistory(
    history: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>
  ): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
    return history.map(item => {
      const parts = item.parts.map(part => {
        let text = part.text || '';
        // Deduplicate repeated consecutive blank lines and identical code lines
        const lines = text.split('\n');
        const prunedLines: string[] = [];
        let previousLine = '';

        for (const line of lines) {
          if (line.trim() === '' && previousLine.trim() === '') {
            continue; // skip duplicate empty lines
          }
          prunedLines.push(line);
          previousLine = line;
        }

        return { text: prunedLines.join('\n') };
      });
      return { ...item, parts };
    });
  }

  public static calculateTokenEstimate(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
