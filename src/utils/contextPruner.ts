import { ChatSession } from '../types';

export const pruneContext = (session: ChatSession): ChatSession => {
  // Simple heuristic: remove repeated consecutive code block patterns
  const prunedMessages = session.messages.map(msg => {
    if (!msg.content) return msg;

    // Very naive implementation of identifying redundant content
    const lines = msg.content.split('\n');
    const uniqueLines: string[] = [];
    const seen = new Set<string>();

    for (const line of lines) {
      if (line.trim().length > 0 && seen.has(line.trim())) {
        continue;
      }
      uniqueLines.push(line);
      if (line.trim().length > 0) seen.add(line.trim());
    }

    return { ...msg, content: uniqueLines.join('\n') };
  });

  return {
    ...session,
    messages: prunedMessages
  };
};
