import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { CliTracingManager } from './tracing.js';
import { CliTaskQueueManager } from './taskQueue.js';

export class CliOrchestrator {
  private ai: GoogleGenAI | null = null;
  private apiKey: string = '';
  private llamaUrl: string = '';

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.llamaUrl = process.env.LLAMA_CPP_URL || '';
    if (this.apiKey) {
      try {
        this.ai = new GoogleGenAI({ apiKey: this.apiKey });
      } catch {}
    }
  }

  public initAi(key: string): boolean {
    this.apiKey = key.trim();
    process.env.GEMINI_API_KEY = this.apiKey;
    if (this.apiKey) {
      try {
        this.ai = new GoogleGenAI({ apiKey: this.apiKey });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  public setLlamaUrl(url: string): void {
    this.llamaUrl = url.trim();
    process.env.LLAMA_CPP_URL = this.llamaUrl;
  }

  public hasActiveLLM(): boolean {
    return !!this.apiKey || !!this.llamaUrl;
  }

  public async executeTool(toolName: string, args: Record<string, any>): Promise<any> {
    const start = Date.now();
    try {
      switch (toolName) {
        case 'readFile': {
          const filePath = path.resolve(process.cwd(), args.path);
          if (!fs.existsSync(filePath)) throw new Error(`File not found: ${args.path}`);
          const content = fs.readFileSync(filePath, 'utf-8');
          CliTracingManager.logTrace('ToolOrchestrator', 'readFile', args.path, Date.now() - start, 'SUCCESS');
          return content;
        }
        case 'writeFile': {
          const filePath = path.resolve(process.cwd(), args.path);
          const dir = path.dirname(filePath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(filePath, args.content, 'utf-8');
          CliTracingManager.logTrace('ToolOrchestrator', 'writeFile', args.path, Date.now() - start, 'SUCCESS');
          return `Successfully wrote to ${args.path}`;
        }
        case 'listDir': {
          const dirPath = path.resolve(process.cwd(), args.path || '.');
          const items = fs.readdirSync(dirPath).filter(i => !['node_modules', '.git', 'dist', 'build', 'sempatin-cli'].includes(i));
          CliTracingManager.logTrace('ToolOrchestrator', 'listDir', args.path || '.', Date.now() - start, 'SUCCESS');
          return items;
        }
        default:
          throw new Error(`Unknown tool: ${toolName}`);
      }
    } catch (e: any) {
      CliTracingManager.logTrace('ToolOrchestrator', toolName, e.message, Date.now() - start, 'FAILED');
      throw e;
    }
  }

  public async generateCompletion(systemPrompt: string, userPrompt: string, onChunk?: (chunk: string) => void): Promise<string> {
    if (!this.hasActiveLLM()) {
      const msg = '⚠️ LLM Not Connected: Please set your Gemini API key (run `/key <key>` or export GEMINI_API_KEY=...) or configure Llama.cpp (export LLAMA_CPP_URL=http://localhost:8080).';
      if (onChunk) onChunk(msg);
      return msg;
    }

    const task = CliTaskQueueManager.addTask(`LLM Prompt: ${userPrompt.slice(0, 30)}...`, 'Orchestrator');
    const start = Date.now();

    try {
      if (this.ai) {
        // Use Gemini
        const response = await this.ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.3
          }
        });
        const text = response.text || 'No response generated.';
        if (onChunk) onChunk(text);
        CliTaskQueueManager.updateTaskStatus(task.id, 'COMPLETED');
        CliTracingManager.logTrace('GeminiOrchestrator', 'generateContent', `${userPrompt.length} chars`, Date.now() - start, 'SUCCESS');
        return text;
      } else if (this.llamaUrl) {
        // Llama.cpp OpenAI compatible API endpoint
        const res = await fetch(`${this.llamaUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'llama-cpp',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            stream: false
          })
        });
        if (!res.ok) throw new Error(`Llama.cpp error: ${res.statusText}`);
        const data: any = await res.json();
        const text = data.choices?.[0]?.message?.content || 'No response from Llama.cpp.';
        if (onChunk) onChunk(text);
        CliTaskQueueManager.updateTaskStatus(task.id, 'COMPLETED');
        CliTracingManager.logTrace('LlamaOrchestrator', 'chatCompletions', `${userPrompt.length} chars`, Date.now() - start, 'SUCCESS');
        return text;
      }
    } catch (e: any) {
      CliTaskQueueManager.updateTaskStatus(task.id, 'FAILED');
      CliTracingManager.logTrace('Orchestrator', 'generateCompletion', e.message, Date.now() - start, 'FAILED');
      const errText = `❌ LLM Execution Error: ${e.message}`;
      if (onChunk) onChunk(errText);
      return errText;
    }

    return 'No LLM backend available.';
  }
}
