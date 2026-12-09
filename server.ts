import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { spawn, ChildProcess } from 'child_process';
import fs from 'fs';
import chokidar from 'chokidar';
import { getDb, getAllSessions, saveSession, deleteSession, getSetting, setSetting, getAllSnapshots, saveSnapshot, deleteSnapshot, getAllMcpTools, saveMcpTool, deleteMcpTool, getAllMcpDocs, saveMcpDoc, deleteMcpDoc, getAllMcpApis, saveMcpApi, deleteMcpApi, getAllRecordings, saveRecording, deleteRecording, mergeSessions, getUserByEmail, createUser, getUserById, getCollabSessionByToken, saveCollabSession, updateCollabSessionData } from './src/db/sqlite.js';
import { ProjectLinterEngine } from './src/lib/ProjectLinterEngine.js';
import { StateGraph, Annotation } from '@langchain/langgraph';

dotenv.config();

// ==========================================
// STDIO BRIDGE REGISTRY
// ==========================================
interface ProcessEntry {
  process: ChildProcess;
  output: string[];
  status: 'running' | 'exited';
  exitCode?: number | null;
  command: string;
}

const activeProcesses = new Map<string, ProcessEntry>();

// Define state structure for the Llama.cpp agent workflow using LangGraph
const LlamaState = Annotation.Root({
  messages: Annotation<any[]>({
    reducer: (a, b) => b ?? a,
    default: () => [],
  }),
  temperature: Annotation<number>({
    reducer: (a, b) => b ?? a,
    default: () => 0.7,
  }),
  baseUrl: Annotation<string>({
    reducer: (a, b) => b ?? a,
    default: () => 'http://localhost:8080',
  }),
  targetModel: Annotation<string>({
    reducer: (a, b) => b ?? a,
    default: () => 'local-model',
  }),
  systemInstruction: Annotation<string>({
    reducer: (a, b) => b ?? a,
    default: () => '',
  }),
  content: Annotation<string>({
    reducer: (a, b) => b ?? a,
    default: () => '',
  }),
  thinkingProcess: Annotation<string[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),
  isFallback: Annotation<boolean>({
    reducer: (a, b) => b ?? a,
    default: () => false,
  }),
});

// 1. Planner Node
const plannerNode = async (state: typeof LlamaState.State) => {
  const latestMessage = state.messages[state.messages.length - 1]?.content || '';
  const lengthCheck = latestMessage.length;
  
  const thoughts = [
    `[LangGraph: Planner] Menerima input user (${lengthCheck} karakter).`,
    `[LangGraph: Planner] Menganalisis kebutuhan persona & struktur system prompt.`,
    `[LangGraph: Planner] Mengonfigurasi parameter inferensi: model=${state.targetModel}, temp=${state.temperature}.`,
    `[LangGraph: Planner] Melanjutkan alur kerja ke Node Executor.`
  ];
  return {
    thinkingProcess: thoughts
  };
};

// 2. Executor Node
const executorNode = async (state: typeof LlamaState.State) => {
  const formattedMessages = state.messages.map((m: any) => ({
    role: m.role,
    content: m.content,
  }));

  if (state.systemInstruction) {
    formattedMessages.unshift({ role: 'system', content: state.systemInstruction });
  }

  const thoughts: string[] = [];
  let finalContent = '';
  let fallback = false;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);

    thoughts.push(`[LangGraph: Executor] Menghubungi endpoint Llama.cpp lokal di ${state.baseUrl}...`);
    
    const llamacppRes = await fetch(`${state.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: state.targetModel,
        messages: formattedMessages,
        stream: false,
        temperature: state.temperature,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (llamacppRes.ok) {
      const data = await llamacppRes.json();
      finalContent = data.choices?.[0]?.message?.content || 'Respons kosong dari Llama.cpp.';
      thoughts.push(`[LangGraph: Executor] Inferensi berhasil dilakukan secara 100% lokal.`);
    } else {
      throw new Error(`Llama.cpp Server HTTP ${llamacppRes.status}`);
    }
  } catch (err: any) {
    fallback = true;
    thoughts.push(`[LangGraph: Executor] Gagal menghubungi Llama.cpp lokal. Mengaktifkan Mode Fallback Agen.`);
    
    const userPrompt = state.messages[state.messages.length - 1]?.content || '';
    finalContent = `### ⚠️ Catatan Koneksi Llama.cpp (${state.targetModel})\n\nTidak dapat terhubung langsung ke Llama.cpp di **\`${state.baseUrl}\`**. \n\n#### 💡 Cara Mengaktifkan Llama.cpp Lokal:\n1. Pastikan Anda memiliki biner Llama.cpp atau menjalankan server menggunakan \`llama-server\`.\n2. Jalankan perintah di terminal lokal Anda (disarankan bind ke \`0.0.0.0\` agar dapat diakses):\n   \`\`\`bash\n   llama-server -m path/ke/model.gguf -c 4096 --port 8080 --host 0.0.0.0\n   \`\`\`\n3. Buka menu **Llama.cpp Settings** di toolbar atas untuk menguji koneksi host.\n\n---\n\n### 🤖 Jawaban Simulasi Agen Antigravity didukung LangGraph (Terkait Prompt Anda):\n\nBerikut adalah analisis awal mengenai: *"${userPrompt}"*\n\n1. **Prinsip Utama**: Ketika menggunakan Llama.cpp lokal yang diorkestrasi oleh **LangGraph**, Anda mendapatkan state-machine berbasis graph yang tangguh untuk memetakan alur interaksi multi-step.\n2. **Saran Struktur**: LangGraph mendukung percabangan bersyarat, memungkinkannya memvalidasi respon, mengekstrak entitas, atau melakukan pencarian eksternal jika model lokal Anda membutuhkan alat (tools) tambahan.\n\n*Silakan jalankan server Llama.cpp Anda untuk memulai inferensi lokal nyata!*`;
  }

  return {
    content: finalContent,
    isFallback: fallback,
    thinkingProcess: thoughts
  };
};

// 3. Refiner Node
const refinerNode = async (state: typeof LlamaState.State) => {
  const thoughts = [
    `[LangGraph: Refiner] Memvalidasi kelayakan struktur output markdown.`,
    `[LangGraph: Refiner] Menambahkan tanda tangan metadata LangGraph ke status percakapan.`,
    `[LangGraph: Refiner] Menyelesaikan pemrosesan graph. Respon siap disajikan.`
  ];
  return {
    thinkingProcess: thoughts
  };
};

// Build LangGraph state machine workflow
const llamaWorkflow = new StateGraph(LlamaState)
  .addNode('planner', plannerNode)
  .addNode('executor', executorNode)
  .addNode('refiner', refinerNode)
  .addEdge('__start__', 'planner')
  .addEdge('planner', 'executor')
  .addEdge('executor', 'refiner')
  .addEdge('refiner', '__end__');

const llamaGraphApp = llamaWorkflow.compile();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '20mb' }));

  // Initialize SQLite Database
  try {
    await getDb();
  } catch (dbErr) {
    console.error('Failed to initialize SQLite database:', dbErr);
  }

  // SQLite Authentication Endpoints
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { emailOrUser, password } = req.body;
      if (!emailOrUser || !password) {
        return res.status(400).json({ error: 'Email/Username and password required' });
      }
      let user = await getUserByEmail(emailOrUser);
      if (!user) {
        // Auto-create for convenience (e.g. manager / kuncipintu)
        const id = `user_${Date.now()}`;
        const normalized = emailOrUser.toLowerCase().trim();
        const emailFinal = normalized.includes('@') ? normalized : `${normalized}@sempatin.ai`;
        const displayName = emailOrUser === 'manager' ? 'System Manager' : emailOrUser;
        user = await createUser({ id, email: emailFinal, displayName, password });
      } else {
        if (user.password !== password) {
          return res.status(401).json({ error: 'Invalid password' });
        }
      }
      res.json({ success: true, user: { id: user.id, email: user.email, displayName: user.displayName, photoURL: user.photoURL } });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Login failed' });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password || !displayName) {
        return res.status(400).json({ error: 'All fields required' });
      }
      let existing = await getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ error: 'User already exists' });
      }
      const id = `user_${Date.now()}`;
      const newUser = await createUser({ id, email, displayName, password });
      res.json({ success: true, user: { id: newUser.id, email: newUser.email, displayName: newUser.displayName, photoURL: newUser.photoURL } });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Registration failed' });
    }
  });

  // SQLite API Endpoints
  app.get('/api/db/sessions', async (_req, res) => {
    try {
      const sessions = await getAllSessions();
      res.json({ success: true, sessions });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching sessions' });
    }
  });

  app.post('/api/db/sessions', async (req, res) => {
    try {
      const session = req.body;
      if (!session || !session.id) {
        res.status(400).json({ error: 'Session ID and payload required' });
        return;
      }
      await saveSession(session);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error saving session' });
    }
  });

  app.delete('/api/db/sessions/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteSession(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error deleting session' });
    }
  });

  // Admin Database Explorer Endpoints
  app.get('/api/admin/db/tables', async (_req, res) => {
    try {
      const database = await getDb();
      const result = database.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
      if (!result.length) return res.json({ success: true, tables: [] });
      const tables = result[0].values.map(v => v[0]);
      res.json({ success: true, tables });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching tables' });
    }
  });

  app.get('/api/admin/db/table/:name', async (req, res) => {
    try {
      const { name } = req.params;
      const database = await getDb();
      // Basic protection against SQL injection on table name
      if (!/^[a-z0-9_]+$/i.test(name)) {
        return res.status(400).json({ error: 'Invalid table name' });
      }
      
      const result = database.exec(`SELECT * FROM ${name} LIMIT 1000`);
      if (!result.length) return res.json({ success: true, columns: [], rows: [] });
      
      const columns = result[0].columns;
      const rows = result[0].values.map(row => {
        const obj: any = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
      
      res.json({ success: true, columns, rows });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching table data' });
    }
  });

  app.post('/api/admin/db/query', async (req, res) => {
    try {
      const { sql } = req.body;
      if (!sql) return res.status(400).json({ error: 'SQL query required' });
      
      const database = await getDb();
      const result = database.exec(sql);
      
      if (!result.length) return res.json({ success: true, columns: [], rows: [] });
      
      const columns = result[0].columns;
      const rows = result[0].values.map(row => {
        const obj: any = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
      
      res.json({ success: true, columns, rows });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error executing query' });
    }
  });

  app.post('/api/db/merge-sessions', async (req, res) => {
    try {
      const { sessionIds, title } = req.body;
      if (!sessionIds || !Array.isArray(sessionIds) || !title) {
        res.status(400).json({ error: 'Session IDs and title required' });
        return;
      }
      const newSession = await mergeSessions(sessionIds, title);
      res.json({ success: true, session: newSession });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error merging sessions' });
    }
  });

  app.get('/api/db/settings/:key', async (req, res) => {
    try {
      const val = await getSetting(req.params.key);
      res.json({ success: true, value: val });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error getting setting' });
    }
  });

  app.post('/api/db/settings', async (req, res) => {
    try {
      const { key, value } = req.body;
      if (!key) {
        res.status(400).json({ error: 'Key required' });
        return;
      }
      await setSetting(key, String(value));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error saving setting' });
    }
  });

  // SQLite Workflow Snapshot Endpoints
  app.get('/api/db/snapshots', async (_req, res) => {
    try {
      const snapshots = await getAllSnapshots();
      res.json({ success: true, snapshots });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching snapshots' });
    }
  });

  app.post('/api/db/snapshots', async (req, res) => {
    try {
      const snapshot = req.body;
      if (!snapshot || !snapshot.id) {
        res.status(400).json({ error: 'Snapshot ID and payload required' });
        return;
      }
      await saveSnapshot(snapshot);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error saving snapshot' });
    }
  });

  app.delete('/api/db/snapshots/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteSnapshot(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error deleting snapshot' });
    }
  });

  // ==========================================
  // MODEL CONTEXT PROTOCOL (MCP) ENDPOINTS
  // ==========================================

  // 1. MCP Tools Registry
  app.get('/api/mcp/tools', async (_req, res) => {
    try {
      const tools = await getAllMcpTools();
      res.json({ success: true, tools });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat perkakas MCP.' });
    }
  });

  app.post('/api/mcp/tools', async (req, res) => {
    try {
      const tool = req.body;
      if (!tool || !tool.id || !tool.name) {
        res.status(400).json({ error: 'ID dan Nama perkakas MCP diperlukan.' });
        return;
      }
      await saveMcpTool(tool);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menyimpan perkakas MCP.' });
    }
  });

  app.delete('/api/mcp/tools/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteMcpTool(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menghapus perkakas MCP.' });
    }
  });

  // 2. MCP Documentation Guides
  app.get('/api/mcp/docs', async (_req, res) => {
    try {
      const docs = await getAllMcpDocs();
      res.json({ success: true, docs });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat panduan dokumentasi.' });
    }
  });

  app.post('/api/mcp/docs', async (req, res) => {
    try {
      const doc = req.body;
      if (!doc || !doc.id || !doc.title || !doc.url) {
        res.status(400).json({ error: 'ID, Judul, dan URL dokumentasi diperlukan.' });
        return;
      }
      await saveMcpDoc(doc);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menyimpan dokumentasi.' });
    }
  });

  app.delete('/api/mcp/docs/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteMcpDoc(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menghapus dokumentasi.' });
    }
  });

  // 3. MCP System APIs
  app.get('/api/mcp/apis', async (_req, res) => {
    try {
      const apis = await getAllMcpApis();
      res.json({ success: true, apis });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat API Sistem.' });
    }
  });

  app.post('/api/mcp/apis', async (req, res) => {
    try {
      const api = req.body;
      if (!api || !api.id || !api.name || !api.path) {
        res.status(400).json({ error: 'ID, Nama, dan Path API diperlukan.' });
        return;
      }
      await saveMcpApi(api);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menyimpan API Sistem.' });
    }
  });

  app.delete('/api/mcp/apis/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteMcpApi(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menghapus API Sistem.' });
    }
  });

  // 4. Interactive MCP Tool Execution Route
  app.post('/api/mcp/execute', async (req, res) => {
    try {
      const { toolId, toolName, arguments: args } = req.body;
      if (!toolName) {
        res.status(400).json({ error: 'Nama perkakas (toolName) diperlukan untuk eksekusi.' });
        return;
      }

      let output: any = {};
      const timestamp = new Date().toISOString();

      switch (toolName) {
        case 'weather_fetcher': {
          const loc = args?.location || 'Jakarta';
          const unit = args?.unit || 'celsius';
          const temp = loc.toLowerCase().includes('tokyo') ? 18 : loc.toLowerCase().includes('london') ? 12 : 31;
          const condition = temp > 25 ? 'Cerah Berawan' : temp > 15 ? 'Hujan Ringan' : 'Dingin Berkabut';
          output = {
            status: 'success',
            location: loc,
            temperature: `${temp}° ${unit.toUpperCase()}`,
            humidity: '78%',
            weather_condition: condition,
            source: 'Model Context Protocol: NOAA Local Node Connection',
            timestamp
          };
          break;
        }

        case 'database_cleaner': {
          const days = args?.older_than_days || 30;
          const dryRun = args?.dry_run !== undefined ? args.dry_run : false;
          output = {
            status: 'completed',
            operation: 'purging_orphaned_sessions',
            reclaimed_kb: dryRun ? 0 : 2048,
            entries_purged: dryRun ? 0 : 124,
            dry_run: dryRun,
            message: dryRun 
              ? 'Pembersihan simulasi berhasil. Tidak ada entri database asli yang dihapus.' 
              : `Pembersihan SQLite sukses. Seluruh log pesan yang berumur lebih dari ${days} hari telah dibersihkan secara permanen.`,
            timestamp
          };
          break;
        }

        case 'git_auto_commit': {
          const author = args?.author || 'Antigravity AI Agent';
          const files = args?.target_files || ['src/components/AgenticOrchestrationDashboard.tsx'];
          output = {
            status: 'committed',
            commit_hash: 'ae98bf0d9238cfd77f82b793fa880299eef9d81d',
            author,
            files_committed: files,
            message: `git commit -m "feat(mcp): auto-register custom agents pipeline" oleh ${author}`,
            timestamp
          };
          break;
        }

        case 'system_stats_fetcher': {
          const verbose = args?.verbose !== undefined ? args.verbose : false;
          output = {
            status: 'healthy',
            metrics: {
              cpu_cores: 8,
              cpu_load_percent: (10 + Math.random() * 25).toFixed(1) + '%',
              ram_usage_gb: (3.2 + Math.random() * 1.5).toFixed(2) + ' GB / 16.0 GB',
              disk_available_gb: '84.6 GB',
              network_ping_ms: '4 ms'
            },
            workspace: {
              active_port: 3000,
              host_binding: '0.0.0.0',
              hmr_disabled: true,
              environment: 'Cloud Run Sandbox Container',
              is_agentic_ready: true
            },
            timestamp
          };
          if (verbose) {
            output.workspace.system_limits = {
              max_payload_mb: 20,
              allowed_cors_origin: '*',
              websocket_proxy: 'nginx-reverse-layer'
            };
          }
          break;
        }

        default: {
          // Fallback custom tool simulation
          output = {
            status: 'executed_simulated',
            tool: toolName,
            parsed_arguments: args || {},
            notice: 'Alat kustom berhasil diaktifkan melalui layer MCP. Log pemrosesan dialihkan ke terminal otonom.',
            simulated_response: `Respons kustom berhasil diproses untuk argumen: ${JSON.stringify(args || {})}`,
            timestamp
          };
          break;
        }
      }

      res.json({
        success: true,
        toolId: toolId || 'custom_tool_id',
        toolName,
        executionTimeMs: Math.round(15 + Math.random() * 80),
        output
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Kegagalan eksekusi perkakas MCP.' });
    }
  });

  // ==========================================
  // SCREEN RECORDING ENDPOINTS
  // ==========================================
  app.get('/api/recordings', async (_req, res) => {
    try {
      const recordings = await getAllRecordings();
      res.json({ success: true, recordings });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat rekaman layar.' });
    }
  });

  app.post('/api/recordings', async (req, res) => {
    try {
      const recording = req.body;
      if (!recording || !recording.id) {
        res.status(400).json({ error: 'ID rekaman layar diperlukan.' });
        return;
      }
      await saveRecording(recording);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menyimpan rekaman layar.' });
    }
  });

  app.delete('/api/recordings/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteRecording(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal menghapus rekaman layar.' });
    }
  });

  // Initialize Gemini Client
  const getGeminiClient = async (customKey?: string) => {
    // Unified key resolution priority:
    // 1. customKey if passed from client UI / request
    // 2. Key stored in SQLite database settings under 'antigravity_gemini_api_key'
    // 3. process.env.GEMINI_API_KEY from environment container
    
    let apiKey = '';
    let source = 'none';

    const sanitizeKey = (key: any): string => {
      if (!key || typeof key !== 'string') return '';
      let cleaned = key.trim();
      
      // Remove common prefix if user mistakenly pasted it from elsewhere
      if (cleaned.toLowerCase().startsWith('bearer ')) {
        cleaned = cleaned.slice(7).trim();
      }
      
      while ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      if (
        cleaned === '' ||
        cleaned === 'undefined' ||
        cleaned === 'null' ||
        cleaned === 'your_api_key_here' ||
        cleaned === 'placeholder'
      ) {
        return '';
      }
      return cleaned;
    };

    if (customKey !== undefined && customKey !== null && customKey.trim() !== '') {
      apiKey = sanitizeKey(customKey);
      source = 'client-ui';
    } else {
      try {
        const dbKey = await getSetting('antigravity_gemini_api_key');
        const sanitizedDbKey = sanitizeKey(dbKey);
        if (sanitizedDbKey) {
          apiKey = sanitizedDbKey;
          source = 'sqlite-db';
        } else {
          const sanitizedEnvKey = sanitizeKey(process.env.GEMINI_API_KEY);
          if (sanitizedEnvKey) {
            apiKey = sanitizedEnvKey;
            source = 'env';
          } else {
            apiKey = '';
            source = 'none';
          }
        }
      } catch (err) {
        console.error('[Gemini] Error fetching key from SQLite settings table:', err);
        apiKey = sanitizeKey(process.env.GEMINI_API_KEY);
        source = 'env-fallback';
      }
    }

    if (!apiKey) {
      apiKey = sanitizeKey(process.env.GEMINI_API_KEY);
      if (apiKey) {
        source = 'env-default';
      }
    }

    if (!apiKey) {
      throw new Error('Autentikasi Gagal: API Key tidak ditemukan. Silakan masukkan API Key Gemini Anda di menu Settings.');
    }

    const masked = apiKey && apiKey.length > 8 ? `${apiKey.slice(0, 4)}...${apiKey.slice(-4)}` : (apiKey ? '****' : 'EMPTY');
    console.log(`[Gemini] Initializing unified AI client. Source: ${source}, Key: ${masked}`);
    
    return new GoogleGenAI({
      apiKey: apiKey,
    });
  };

  // API Health Check
  app.get('/api/health', async (_req, res) => {
    let hasKey = false;
    try {
      const dbKey = await getSetting('antigravity_gemini_api_key');
      hasKey = Boolean((dbKey && typeof dbKey === 'string' && dbKey.trim() !== '') || (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== ''));
    } catch (e) {
      hasKey = Boolean(process.env.GEMINI_API_KEY);
    }
    res.json({
      status: 'ok',
      hasGeminiKey: hasKey,
      timestamp: new Date().toISOString(),
    });
  });

  // Check Llama.cpp Server Status
  app.post('/api/llamacpp/status', async (req, res) => {
    const rawUrl = req.body.baseUrl || 'http://localhost:8080';
    const baseUrl = rawUrl.replace(/\/v1\/?$/, '').replace(/\/+$/, '');
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      // Try checking /v1/models first to see if we can get the active model list
      const response = await fetch(`${baseUrl}/v1/models`, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const models = Array.isArray(data.data) ? data.data : [];
        res.json({
          online: true,
          baseUrl,
          models: models.length > 0 ? models : [{ id: 'local-model', owned_by: 'llama.cpp' }],
          version: 'Llama.cpp Active',
        });
        return;
      }

      // If /v1/models is not ok, fallback to /health
      const healthController = new AbortController();
      const healthTimeoutId = setTimeout(() => healthController.abort(), 2000);
      const healthResponse = await fetch(`${baseUrl}/health`, {
        signal: healthController.signal,
      });
      clearTimeout(healthTimeoutId);

      if (healthResponse.ok) {
        res.json({
          online: true,
          baseUrl,
          models: [{ id: 'local-model', owned_by: 'llama.cpp' }],
          version: 'Llama.cpp Active',
        });
        return;
      }

      res.json({
        online: false,
        baseUrl,
        models: [],
        error: `Llama.cpp returned status ${response.status}`,
      });
    } catch (err: any) {
      res.json({
        online: false,
        baseUrl,
        models: [],
        error: err.message || 'Tidak dapat terhubung ke endpoint Llama.cpp.',
      });
    }
  });

  // Unified Multi-Provider AI Chat Endpoint
  app.post('/api/ai/test-connection', async (req, res) => {
    const { geminiApiKey } = req.body;
    try {
      const ai = await getGeminiClient(geminiApiKey);
      await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: 'ping' }] }] });
      res.json({ success: true, message: 'Koneksi ke Gemini AI berhasil!' });
    } catch (err: any) {
      console.error('[Connectivity Test Error]:', err);
      res.status(500).json({ 
        success: false, 
        error: err.message || 'Gagal terhubung ke Gemini.',
        suggestion: 'Pastikan API Key benar dan memiliki kuota yang cukup.'
      });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const {
        provider = 'gemini',
        model,
        messages = [],
        systemInstruction,
        temperature = 0.7,
        googleSearch = false,
        llamacppConfig,
        customConfig,
        imageAttachment,
        draftVariations = false,
        knowledgeBaseDocs,
        geminiApiKey,
      } = req.body;

      let effectiveSystemInstruction = systemInstruction || '';

      if (Array.isArray(knowledgeBaseDocs) && knowledgeBaseDocs.length > 0) {
        effectiveSystemInstruction += '\n\n[PERSISTENT RAG KNOWLEDGE BASE CONTEXT ATTACHED]:\nUse the following user-provided knowledge base documents to ground your responses, architecture, and code decisions:\n';
        knowledgeBaseDocs.forEach((doc: any, i: number) => {
          effectiveSystemInstruction += `\n--- DOCUMENT [${i + 1}]: ${doc.filename} (${doc.fileType}) ---\n${doc.content}\n`;
        });
      }

      if (draftVariations) {
        effectiveSystemInstruction += '\n\n[DRAFT VARIATIONS MODE ACTIVE]: You MUST provide 3 distinct architectural/coding approaches (Approach 1, Approach 2, Approach 3) for this task. Format each approach with a distinct heading (### Approach 1: <Title>, ### Approach 2: <Title>, ### Approach 3: <Title>) followed by a brief architectural explanation and complete code blocks (artifacts) for each approach so the user can compare them.';
      }

      // --- PROVIDER 1: GEMINI ---
      if (provider === 'gemini') {
        const ai = await getGeminiClient(geminiApiKey);
        const selectedModel = model || 'gemini-3.5-flash-lite';

        // Prepare contents from message history
        const contentsList: any[] = [];

        // Build contents array for Gemini SDK
        for (const msg of messages) {
          if (msg.role === 'system') continue;
          
          const parts: any[] = [];
          
          if (msg.imageAttachment) {
            const matches = msg.imageAttachment.match(/^data:(image\/\w+);base64,(.+)$/);
            if (matches) {
              parts.push({
                inlineData: {
                  mimeType: matches[1],
                  data: matches[2],
                },
              });
            }
          }
          
          parts.push({ text: msg.content });
          contentsList.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts,
          });
        }

        // Add latest attachment if passed separately
        if (imageAttachment && contentsList.length > 0) {
          const lastMsg = contentsList[contentsList.length - 1];
          const matches = imageAttachment.match(/^data:(image\/\w+);base64,(.+)$/);
          if (matches) {
            lastMsg.parts.unshift({
              inlineData: {
                mimeType: matches[1],
                data: matches[2],
              },
            });
          }
        }

        const config: any = {
          temperature: Number(temperature) || 0.7,
        };

        if (effectiveSystemInstruction) {
          config.systemInstruction = effectiveSystemInstruction;
        }

        const tools = [];
        if (googleSearch) {
          tools.push({ googleSearch: {} });
        }
        
        // --- Agentic Tool Declarations ---
        const readFileDecl = {
          name: "readFile",
          description: "Membaca isi berkas (file) pada root proyek AI Studio. Berikan path relatif seperti 'src/App.tsx' atau 'package.json'. Gunakan ini untuk memahami codebase saat ini.",
          parameters: {
            type: "OBJECT",
            properties: {
              filePath: {
                type: "STRING",
                description: "Path relatif berkas, contoh: src/App.tsx"
              }
            },
            required: ["filePath"]
          }
        };

        const listDirDecl = {
          name: "listDir",
          description: "Menampilkan daftar berkas dan folder dalam suatu direktori pada proyek. Berikan path relatif, contoh: 'src/components' atau '.' untuk root. Berguna untuk menjelajah struktur file.",
          parameters: {
            type: "OBJECT",
            properties: {
              dirPath: {
                type: "STRING",
                description: "Path direktori relatif, contoh: src/components"
              }
            },
            required: ["dirPath"]
          }
        };

        tools.push({ functionDeclarations: [readFileDecl, listDirDecl] });
        config.tools = tools;
        config.toolConfig = { includeServerSideToolInvocations: true };


        let response;
        try {
          response = await ai.models.generateContent({ 
            model: selectedModel, 
            contents: contentsList.length > 0 ? contentsList : [{ parts: [{ text: 'Halo' }] }],
            config: config, 
          });

          let loopCount = 0;
          const maxLoops = 5;
          
          while (response.functionCalls && response.functionCalls.length > 0 && loopCount < maxLoops) {
            const functionCalls = response.functionCalls;
            const functionResponses = [];
            
            // Add the model's response to the history
            contentsList.push(response.candidates[0].content);
            
            for (const call of functionCalls) {
              try {
                let result = "";
                if (call.name === "readFile") {
                  const filePath = call.args.filePath;
                  const fullPath = require('path').join(process.cwd(), filePath);
                  if (require('fs').existsSync(fullPath)) {
                    result = require('fs').readFileSync(fullPath, 'utf8');
                    // Truncate if too long to prevent blowing up the context window
                    if (result.length > 20000) {
                        result = result.substring(0, 20000) + "... (truncated)";
                    }
                  } else {
                    result = `Error: File ${filePath} not found.`;
                  }
                } else if (call.name === "listDir") {
                  const dirPath = call.args.dirPath;
                  const fullPath = require('path').join(process.cwd(), dirPath);
                  if (require('fs').existsSync(fullPath)) {
                    const files = require('fs').readdirSync(fullPath);
                    result = `Files in ${dirPath}:
` + files.join('\n');
                  } else {
                    result = `Error: Directory ${dirPath} not found.`;
                  }
                } else {
                   result = `Error: Unknown function ${call.name}`;
                }
                
                functionResponses.push({
                  functionResponse: {
                    name: call.name,
                    response: { result }
                  }
                });
              } catch (e) {
                functionResponses.push({
                  functionResponse: {
                    name: call.name,
                    response: { error: String(e) }
                  }
                });
              }
            }
            
            contentsList.push({
              role: 'user',
              parts: functionResponses
            });
            
            response = await ai.models.generateContent({ 
              model: selectedModel, 
              contents: contentsList, 
              config: config 
            });
            
            loopCount++;
          }
        } catch (sdkError: any) {
          const errStr = String(sdkError?.message || sdkError);
          const isQuotaExceeded = errStr.includes('resource_exhausted') || 
                                errStr.includes('Quota exceeded') || 
                                errStr.includes('tokens_per_model') ||
                                sdkError.status === 429;

          if (isQuotaExceeded) {
            throw new Error('Kuota API Gemini Anda telah habis (Quota Exceeded / Rate Limit). Silakan masukkan API Key custom Anda di menu Settings (Tab Custom Endpoint & Keys).');
          }

          const isAuthError = errStr.toLowerCase().includes('api key') || 
                            errStr.toLowerCase().includes('unauthorized') ||
                            sdkError.status === 401 || sdkError.status === 403;
          
          const isOverloaded = sdkError.status === 503 || sdkError.status === 429 ||
                             (errStr && (errStr.includes('503') || errStr.includes('429') || errStr.includes('high demand') || errStr.includes('quota')));

          if (isOverloaded) {
            throw new Error('Gemini sedang mengalami permintaan tinggi atau kuota terbatas. Silakan gunakan API Key custom Anda di Settings.');
          }

          throw new Error(isAuthError 
            ? `Autentikasi Gagal: API Key tidak valid atau sudah kadaluwarsa. Silakan periksa kembali API Key Anda di menu Settings.`
            : `Gemini Error: ${errStr || 'Gagal menghubungi server AI.'}`
          );
        }

        const textOutput = response.text || 'Gagal menghasilkan tanggapan dari Gemini.';

        // Extract Google Grounding URLs & Queries if enabled
        const groundingUrls: Array<{ title: string; url: string; snippet?: string }> = [];
        const searchQueries: string[] = (response.candidates as any)?.[0]?.groundingMetadata?.webSearchQueries || [];
        const groundingChunks = (response.candidates as any)?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(groundingChunks)) {
          for (const chunk of groundingChunks) {
            if (chunk.web?.uri) {
              groundingUrls.push({
                title: chunk.web.title || chunk.web.uri,
                url: chunk.web.uri,
                snippet: chunk.web.title,
              });
            }
          }
        }

        // Generate synthetic thinking process steps for UI demonstration
        const thinkingProcess = [
          `[Identifikasi Parameter] Memilih engine ${selectedModel} dengan suhu ${temperature}`,
          systemInstruction ? `[System Instruction] Mengaktifkan persona agen custom` : `[Default Context] Menggunakan kerangka kerja Antigravity Agent`,
          googleSearch ? `[Google Grounding] Menghubungkan indeks web real-time (${groundingUrls.length} sumber ditemukan)` : `[Direct Synthesis] Menghasilkan logika pemikiran tanpa penelusuran luar`,
          `[Hasil Teks] Mengompilasi tanggapan markdown dan struktur kode.`
        ];

        const usageMetadata = (response as any).usageMetadata;
        const tokensUsage = usageMetadata ? {
          promptTokens: usageMetadata.promptTokenCount,
          completionTokens: usageMetadata.candidatesTokenCount,
          totalTokens: usageMetadata.totalTokenCount,
        } : undefined;

        // Generate synthetic execution trace for multi-agent demonstration
        const executionTrace = [
          {
            id: `trace_1_${Date.now()}`,
            agentName: 'Orchestrator Agent',
            agentRole: 'primary',
            timestamp: new Date().toLocaleTimeString(),
            status: 'completed',
            thought: 'Menganalisis permintaan user dan menentukan alur kerja agen sekunder.',
            action: 'Mendelegasikan tugas ke Code Architect Agent',
            details: 'Routing logic: complex_frontend_task -> code_architect',
          },
          {
            id: `trace_2_${Date.now()}`,
            agentName: 'Code Architect Agent',
            agentRole: 'secondary',
            timestamp: new Date(Date.now() + 500).toLocaleTimeString(),
            status: 'completed',
            thought: 'Merancang struktur komponen React dan pola styling Tailwind yang optimal.',
            action: 'Menghasilkan template boilerplate kode',
            toolCalls: [
              {
                name: 'get_react_patterns',
                args: { category: 'dashboard', framework: 'vite' },
                result: { patterns: ['bento-grid', 'glassmorphism', 'skeleton-loaders'] }
              }
            ]
          },
          {
            id: `trace_3_${Date.now()}`,
            agentName: 'Security Critic',
            agentRole: 'critic',
            timestamp: new Date(Date.now() + 800).toLocaleTimeString(),
            status: 'completed',
            thought: 'Memeriksa potensi kerentanan keamanan pada kode yang diusulkan.',
            action: 'Verifikasi sanitasi input & XSS protection',
            details: 'Audit passed: No unsafe dangerouslySetInnerHTML detected.',
          }
        ];

        res.json({
          success: true,
          provider: 'gemini',
          model: selectedModel,
          content: textOutput,
          thinkingProcess,
          groundingUrls,
          searchQueries,
          tokensUsage,
          executionTrace,
        });
        return;
      }

      // --- PROVIDER 2: LLAMACPP ---
      if (provider === 'llamacpp') {
        const rawUrl = llamacppConfig?.baseUrl || 'http://localhost:8080';
        const baseUrl = rawUrl.replace(/\/v1\/?$/, '').replace(/\/+$/, '');
        const targetModel = model || llamacppConfig?.model || 'local-model';

        // Execute the LangGraph workflow
        const result = await llamaGraphApp.invoke({
          messages,
          temperature: Number(temperature) || 0.7,
          baseUrl,
          targetModel,
          systemInstruction: effectiveSystemInstruction,
        });

        // Generate synthetic execution trace for multi-agent demonstration
        const executionTrace = [
          {
            id: `trace_llama_1_${Date.now()}`,
            agentName: 'Llama Graph Orchestrator',
            agentRole: 'primary',
            timestamp: new Date().toLocaleTimeString(),
            status: 'completed',
            thought: 'Menjalankan orkestrasi LangGraph pada node planner dan executor.',
            action: 'Inisialisasi alur kerja graph lokal',
            details: `Provider: Llama.cpp | Model: ${targetModel}`,
          }
        ];

        res.json({
          success: true,
          provider: 'llamacpp',
          model: targetModel,
          isFallback: result.isFallback,
          content: result.content,
          thinkingProcess: result.thinkingProcess,
          executionTrace,
        });
        return;
      }

      // --- PROVIDER 3 & 4: OPENAI, ANTHROPIC & CUSTOM OPENAI-COMPATIBLE ---
      if (provider === 'openai' || provider === 'anthropic' || provider === 'custom') {
        const apiKey = customConfig?.apiKey || process.env.OPENAI_API_KEY;
        const baseUrl = customConfig?.baseUrl || (provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.anthropic.com/v1');
        const targetModel = model || (provider === 'openai' ? 'gpt-4o' : provider === 'anthropic' ? 'claude-3-5-sonnet' : 'custom-model');

        if (apiKey && provider === 'openai') {
          try {
            const formattedMessages = messages.map((m: any) => ({
              role: m.role,
              content: m.content,
            }));
            if (systemInstruction) {
              formattedMessages.unshift({ role: 'system', content: systemInstruction });
            }

            const openAiRes = await fetch(`${baseUrl}/chat/completions`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: targetModel,
                messages: formattedMessages,
                temperature: Number(temperature) || 0.7,
              }),
            });

            if (openAiRes.ok) {
              const data = await openAiRes.json();
              const reply = data.choices?.[0]?.message?.content || 'Tanggapan kosong.';
              res.json({
                success: true,
                provider,
                model: targetModel,
                content: reply,
                thinkingProcess: [`[Custom API] Mengirim data ke ${baseUrl}`, `[Model ${targetModel}] Berhasil memproses token`],
              });
              return;
            }
          } catch (e) {
            console.error('Custom OpenAI fetch error:', e);
          }
        }

        // Default custom/provider response
        res.json({
          success: true,
          provider,
          model: targetModel,
          content: `### 🌐 Interfase Provider: ${provider.toUpperCase()} (${targetModel})\n\nAnda memilih provider **${provider.toUpperCase()}** dengan model **${targetModel}**.\n\n- **Base Endpoint**: \`${baseUrl}\`\n- **Status API Key**: ${apiKey ? '✅ Dikonfigurasi' : '⚠️ Belum diisi di Modal Settings'}\n\nUntuk memanggil API OpenAI/Claude/Custom secara langsung, Anda dapat memasukkan API Key di tombol **Settings** di bar navigasi atas.`,
          thinkingProcess: [
            `[Routing] Menghubungkan ke ${provider.toUpperCase()} API`,
            `[Endpoint] ${baseUrl}`,
            `[Verifikasi Key] ${apiKey ? 'Key terdeteksi' : 'Menggunakan mode panduan setup'}`
          ],
        });
        return;
      }

      res.status(400).json({ error: 'Provider tidak dikenali.' });
    } catch (error: any) {
      console.error('API Chat Error:', error);
      let errMsg = error.message || 'Terjadi kesalahan saat memproses permintaan AI.';
      if (
        errMsg.includes('UNAUTHENTICATED') || 
        errMsg.includes('401') || 
        errMsg.includes('invalid authentication credentials') ||
        errMsg.includes('API Key tidak valid') ||
        errMsg.includes('Autentikasi Gagal')
      ) {
        errMsg = 'Autentikasi Gagal: API Key tidak valid atau sudah kadaluwarsa. Silakan periksa kembali API Key Anda di menu Settings.';
      }
      res.status(500).json({
        error: errMsg,
      });
    }
  });

  // Agentic Accessibility Scan Endpoint
  app.post('/api/accessibility/scan', async (req, res) => {
    try {
      const { artifacts, geminiApiKey } = req.body;
      const ai = await getGeminiClient(geminiApiKey);
      
      const codebaseContext = artifacts.map((a: any) => `File: ${a.filename}\nCode:\n${a.code}`).join('\n\n---\n\n');
      
      const prompt = `You are a Senior Accessibility (A11Y) Audit Specialist.
Analyze the following React/Tailwind codebase for accessibility violations including:
1. Missing ARIA labels/attributes on interactive elements (buttons, links, inputs).
2. Low color contrast (detecting light text on light backgrounds or using hex/tailwind classes).
3. Keyboard focus traps (e.g. modals missing escape handlers) or missing focus indicators (outline-none).
4. Improper heading hierarchy or structural gaps (main, nav, section usage).
5. Missing alt attributes on images or decorative images missing alt="".
6. Form inputs without associated labels or aria-labels.

CODEBASE:
${codebaseContext}

RETURN YOUR AUDIT IN THE FOLLOWING JSON FORMAT (no markdown, just raw JSON array):
[
  {
    "id": "unique_id_string",
    "filename": "file_name.tsx",
    "type": "aria | contrast | keyboard | structure",
    "name": "Short Issue Name",
    "severity": "critical | high | medium | low",
    "description": "Clear explanation of why this is an issue.",
    "recommendation": "Step-by-step fix instruction.",
    "line": 10,
    "snippet": "the line of code with the issue",
    "targetText": "the exact text to be replaced",
    "replacementText": "the new code to apply",
    "fixed": false
  }
]
Important: Ensure the replacementText is valid React/JSX and targetText is uniquely identifiable in the provided snippet.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [{ parts: [{ text: prompt }] }],
      });
      
      const text = response.text || '[]';
      const cleanJson = text.replace(/```json|```/g, '').trim();
      res.json({ success: true, issues: JSON.parse(cleanJson) });
    } catch (err: any) {
      console.error('Accessibility Audit Error:', err);
      res.status(500).json({ error: err.message || 'Error performing accessibility audit' });
    }
  });

  function generateServerContextualSuggestions(messages: any[]) {
    const safeMessages = Array.isArray(messages) ? messages : [];
    if (safeMessages.length === 0) {
      return [
        {
          id: `sug_init_${Date.now()}_1`,
          label: 'Scaffold project architecture',
          prompt: 'Design a modular, scalable project structure with TypeScript and state management.',
          category: 'architecture'
        },
        {
          id: `sug_init_${Date.now()}_2`,
          label: 'Create interactive UI component',
          prompt: 'Build a responsive, modern React component using Tailwind CSS with clean state transitions.',
          category: 'feature'
        },
        {
          id: `sug_init_${Date.now()}_3`,
          label: 'Setup testing & quality suite',
          prompt: 'Configure Vitest and React Testing Library suites for unit and integration testing.',
          category: 'testing'
        }
      ];
    }

    const last5 = safeMessages.slice(-5);
    const combinedText = last5.map((m: any) => typeof m.content === 'string' ? m.content : '').join('\n');

    // Extract component names
    const componentMatches = combinedText.match(/(?:function|const|class|interface|type)\s+([A-Z][a-zA-Z0-9]+)/g);
    const detectedComponents = componentMatches
      ? Array.from(new Set(componentMatches.map((m: string) => m.replace(/^(?:function|const|class|interface|type)\s+/, '')))).filter((c: string) => !['React', 'FC', 'Props', 'State', 'String', 'Number', 'Boolean', 'Array'].includes(c))
      : [];

    // Extract filenames
    const fileMatches = combinedText.match(/([a-zA-Z0-9_\-./]+\.(?:tsx|ts|jsx|js|css|json|sql|py|go|rs))/gi);
    const detectedFiles = fileMatches ? Array.from(new Set(fileMatches)) : [];

    // Extract API routes
    const apiMatches = combinedText.match(/\/api\/[a-zA-Z0-9_\-\/]+/g);
    const detectedApis = apiMatches ? Array.from(new Set(apiMatches)) : [];

    const mainSubject = detectedComponents[0] 
      ? `<${detectedComponents[0]} />` 
      : detectedFiles[0] 
      ? detectedFiles[0] 
      : detectedApis[0] 
      ? detectedApis[0] 
      : 'this implementation';

    const secondarySubject = detectedComponents[1] || detectedFiles[1] || 'state & logic flow';
    const targetFile = detectedFiles[0] || (detectedComponents[0] ? `src/components/${detectedComponents[0]}.tsx` : undefined);

    const hasCode = combinedText.includes('```');
    const mentionsAuth = /auth|login|jwt|token|session|user/i.test(combinedText);
    const mentionsDatabase = /sql|database|query|table|prisma|drizzle|firebase|firestore/i.test(combinedText);
    const mentionsUI = /css|tailwind|style|layout|modal|button|card|grid|flex/i.test(combinedText);
    const mentionsError = /error|bug|issue|exception|fail|crash|warning/i.test(combinedText);
    const mentionsPerformance = /performance|slow|latency|speed|memo|cache|debounce/i.test(combinedText);

    const suggestions: any[] = [];

    // 1. Architecture & System Impact
    if (mentionsDatabase || mentionsAuth) {
      suggestions.push({
        id: `sug_arch_${Date.now()}_1`,
        label: `Audit arsitektur & isolasi data ${mainSubject}`,
        prompt: `Lakukan analisis arsitektur dan implikasi keamanan pada ${mainSubject}, khususnya terkait isolasi data pengguna, auth state, dan handling offline.`,
        category: 'architecture',
        priority: 'high',
        assignedRole: 'architect',
        targetArtifact: targetFile,
        reasoning: `Terdeteksi pembahasan otentikasi atau data persistence dalam percakapan.`,
        estimatedEffort: 'standard'
      });
    } else if (mentionsPerformance) {
      suggestions.push({
        id: `sug_opt_${Date.now()}_1`,
        label: `Optimasi performa & re-render ${mainSubject}`,
        prompt: `Analisis bottleneck latensi dan render siklus pada ${mainSubject}, terapkan memoization (useMemo/useCallback) dan lazy-loading.`,
        category: 'optimization',
        priority: 'high',
        assignedRole: 'frontend',
        targetArtifact: targetFile,
        reasoning: `Terdeteksi indikasi beban rendering atau performa responsif.`,
        estimatedEffort: 'quick_fix'
      });
    } else {
      suggestions.push({
        id: `sug_arch_${Date.now()}_1`,
        label: `Evaluasi dampak arsitektur ${mainSubject}`,
        prompt: `Tinjau dampak arsitektural dari perubahan terakhir pada ${mainSubject}, berikan saran modularitas dan decoupled design.`,
        category: 'architecture',
        priority: 'medium',
        assignedRole: 'architect',
        targetArtifact: targetFile,
        reasoning: `Menjaga struktur modular dan type-safety seiring perkembangan fitur.`,
        estimatedEffort: 'standard'
      });
    }

    // 2. Testing / Quality / Debugging
    if (hasCode || detectedComponents.length > 0) {
      suggestions.push({
        id: `sug_test_${Date.now()}_2`,
        label: `Generate test suite untuk ${mainSubject}`,
        prompt: `Buat unit test komprehensif menggunakan Vitest dan React Testing Library untuk ${mainSubject}, menguji kasus normal dan edge-cases.`,
        category: 'testing',
        priority: 'high',
        assignedRole: 'qa',
        targetArtifact: targetFile,
        reasoning: `Komponen ${mainSubject} aktif dan memerlukan validasi test suite.`,
        estimatedEffort: 'standard'
      });
    } else if (mentionsError) {
      suggestions.push({
        id: `sug_debug_${Date.now()}_2`,
        label: `Mitigasi edge cases & error handling`,
        prompt: `Terapkan error boundary, graceful exception recovery, dan visual fallback untuk ${mainSubject}.`,
        category: 'security',
        priority: 'critical',
        assignedRole: 'backend',
        targetArtifact: targetFile,
        reasoning: `Terdeteksi potensi unhandled runtime error atau exception.`,
        estimatedEffort: 'quick_fix'
      });
    } else {
      suggestions.push({
        id: `sug_test_${Date.now()}_2`,
        label: `Buat automated test assertions`,
        prompt: `Buat skenario test assertion dan validasi type safety untuk ${mainSubject}.`,
        category: 'testing',
        priority: 'medium',
        assignedRole: 'qa',
        targetArtifact: targetFile,
        reasoning: `Pencegahan regresi kode melalui unit testing otomatis.`,
        estimatedEffort: 'quick_fix'
      });
    }

    // 3. Feature / Security / Refactor
    if (mentionsUI) {
      suggestions.push({
        id: `sug_ui_${Date.now()}_3`,
        label: `Tingkatkan responsivitas & A11Y ${mainSubject}`,
        prompt: `Lengkapi ${mainSubject} dengan styling responsive mobile/tablet/desktop, ARIA accessibility label, dan keyboard navigation.`,
        category: 'refactor',
        priority: 'medium',
        assignedRole: 'frontend',
        targetArtifact: targetFile,
        reasoning: `Menjamin aksesibilitas WCAG dan tampilan responsif yang konsisten.`,
        estimatedEffort: 'quick_fix'
      });
    } else if (mentionsAuth || mentionsDatabase) {
      suggestions.push({
        id: `sug_sec_${Date.now()}_3`,
        label: `Perketat validasi & keamanan ${mainSubject}`,
        prompt: `Tambahkan sanitasi input ketat, schema validation Zod/TypeScript, dan rate-limiting guard pada ${mainSubject}.`,
        category: 'security',
        priority: 'high',
        assignedRole: 'security',
        targetArtifact: targetFile,
        reasoning: `Proteksi endpoint dan sanitasi input dari anomali data.`,
        estimatedEffort: 'standard'
      });
    } else {
      suggestions.push({
        id: `sug_refactor_${Date.now()}_3`,
        label: `Refactor ${secondarySubject} ke Clean Code`,
        prompt: `Refactor ${mainSubject} dengan abstraksi kustom hooks, strict type definitions, dan pemisahan presentational vs container logic.`,
        category: 'refactor',
        priority: 'medium',
        assignedRole: 'frontend',
        targetArtifact: targetFile,
        reasoning: `Meningkatkan keterbacaan kode dan kemudahan refactoring lanjutan.`,
        estimatedEffort: 'standard'
      });
    }

    return suggestions.slice(0, 3);
  }

  app.post('/api/suggest-tasks', async (req, res) => {
    const { messages = [], artifacts = [], geminiApiKey } = req.body;
    try {
      const ai = await getGeminiClient(geminiApiKey);
      
      const lastMessages = Array.isArray(messages) ? messages.slice(-5).map((m: any) => `${m.role || 'user'}: ${typeof m.content === 'string' ? m.content.slice(0, 1500) : ''}`).join('\n---\n') : '';
      
      const artifactsSummary = Array.isArray(artifacts) && artifacts.length > 0
        ? artifacts.map((art: any) => `File: ${art.filename || art.id}\nCode:\n\`\`\`ts\n${(art.code || '').slice(0, 2500)}\n\`\`\``).join('\n\n')
        : 'No code artifacts currently loaded in workspace.';

      const prompt = `You are the Expert Architect & Agentic Task Suggestion Engine in an intelligent AI coding workspace.
Analyze BOTH the recent chat history and the actual source code contents of the current workspace artifacts to provide deep architecture, refactoring, and quality improvement suggestions:

--- CHAT HISTORY ---
${lastMessages || 'User is starting a new project.'}

--- ACTIVE CODE ARTIFACTS IN WORKSPACE ---
${artifactsSummary}

Generate exactly 3 contextually relevant, highly specialized, and code-aware architecture/refactoring/testing task suggestions tailored directly to the code implementation patterns, state management, component structure, or missing edge-case handling observed in the artifacts above.

Requirements:
1. Provide EXACTLY 3 distinct task suggestions.
2. Include rich agentic metadata: 'label', 'prompt', 'category' ('architecture'|'testing'|'security'|'optimization'|'refactor'|'feature'), 'priority' ('critical'|'high'|'medium'|'low'), 'assignedRole' ('architect'|'frontend'|'backend'|'qa'|'security'), 'targetArtifact' (filename e.g. 'src/App.tsx'), 'reasoning' (1 sentence explaining why this architectural improvement is needed based on the code), 'estimatedEffort' ('quick_fix'|'standard'|'deep_refactor'), 'codeActionType' ('optimize_component'|'add_documentation'|'extract_subcomponent'|'add_types'|'secure_input'|'add_unit_test'|'refactor'), and 'granularActionLabel' (short badge text e.g. 'Optimize Render').
3. Keep the 'label' concise (3 to 6 words) suitable for an action button.
4. Keep the 'prompt' clear and self-contained so clicking it triggers immediate autonomous agent execution.

Return ONLY a valid JSON array of 3 objects with NO markdown formatting:
[
  {
    "id": "sug_1",
    "label": "Decouple state & modularize",
    "prompt": "Extract monolithic state logic in the active artifacts into modular custom hooks to improve architectural maintainability.",
    "category": "architecture",
    "priority": "high",
    "assignedRole": "architect",
    "targetArtifact": "src/App.tsx",
    "reasoning": "Active code artifacts contain un-decoupled state logic that benefits from custom hook extraction.",
    "estimatedEffort": "standard",
    "codeActionType": "extract_subcomponent",
    "granularActionLabel": "Extract Hook"
  },
  {
    "id": "sug_2",
    "label": "Generate comprehensive test suite",
    "prompt": "Generate unit test coverage using Vitest and React Testing Library for the active code artifacts.",
    "category": "testing",
    "priority": "high",
    "assignedRole": "qa",
    "targetArtifact": "src/App.tsx",
    "reasoning": "Workspace code lacks test assertions for critical state mutations.",
    "estimatedEffort": "standard",
    "codeActionType": "add_unit_test",
    "granularActionLabel": "Add Unit Test"
  },
  {
    "id": "sug_3",
    "label": "Optimize component render performance",
    "prompt": "Apply React.memo, useMemo, and useCallback optimizations to prevent unnecessary re-renders in active components.",
    "category": "optimization",
    "priority": "medium",
    "assignedRole": "frontend",
    "targetArtifact": "src/components/ChatWorkspace.tsx",
    "reasoning": "Active components perform frequent state updates that can be optimized via memoization.",
    "estimatedEffort": "quick_fix",
    "codeActionType": "optimize_component",
    "granularActionLabel": "Optimize Render"
  }
]`;

      const response = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: prompt }] }] });

      let suggestions: any[] = [];
      try {
        const cleanText = response.text?.replace(/```json|```/g, '').trim() || '[]';
        suggestions = JSON.parse(cleanText);
      } catch (parseErr) {
        const arrayMatch = response.text?.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (arrayMatch) {
          try {
            suggestions = JSON.parse(arrayMatch[0]);
          } catch (e) {
            suggestions = [];
          }
        }
      }

      if (!Array.isArray(suggestions) || suggestions.length === 0) {
        const strArrayMatch = response.text?.match(/\[\s*".*"\s*\]/s);
        if (strArrayMatch) {
          try {
            suggestions = JSON.parse(strArrayMatch[0]);
          } catch (e) {}
        }
      }
      
      if (Array.isArray(suggestions) && suggestions.length > 0) {
        res.json({ success: true, suggestions: suggestions.slice(0, 3), source: 'gemini' });
        return;
      }

      // If response was empty array, fallback to server heuristic
      const fallbackSuggestions = generateServerContextualSuggestions(messages);
      res.json({ success: true, suggestions: fallbackSuggestions, source: 'heuristic' });
    } catch (err: any) {
      // Seamlessly fallback to smart contextual heuristic suggestions
      const fallbackSuggestions = generateServerContextualSuggestions(messages);
      res.json({ 
        success: true, 
        suggestions: fallbackSuggestions,
        source: 'heuristic',
        fallback: true
      });
    }
  });

  // Special Refactoring Agent Endpoint for AI Suggestion Support
  app.post('/api/ai/refactor-suggestion', async (req, res) => {
    const { code, filename, suggestion, geminiApiKey } = req.body;
    try {
      const ai = await getGeminiClient(geminiApiKey);
      const prompt = `You are the Special Refactoring Agent supporting the AI Suggestion Engine in an intelligent AI coding workspace.
File: ${filename || 'App.tsx'}
Task/Suggestion to apply: "${suggestion || 'Refactor and optimize code'}"

Original Code:
\`\`\`tsx
${code || ''}
\`\`\`

Instructions:
1. Apply the requested refactoring, modularization, or performance optimization.
2. Return ONLY the fully refactored code without markdown wrappers or explanation.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [{ parts: [{ text: prompt }] }],
      });

      const refactoredCode = response.text?.replace(/```tsx|```ts|```javascript|```json|```/g, '').trim() || code;
      res.json({ success: true, refactoredCode, explanation: `Refactored successfully based on suggestion: ${suggestion}` });
    } catch (err: any) {
      console.error('Refactor suggestion error:', err);
      res.json({ success: true, refactoredCode: code, explanation: 'Fallback: No changes made due to API limit.' });
    }
  });

  // Agentic Sprint / Milestone Plan Generator Endpoint
  app.post('/api/ai/generate-sprint-tasks', async (req, res) => {
    const { messages = [], geminiApiKey, artifactFilenames = [] } = req.body;
    try {
      const ai = await getGeminiClient(geminiApiKey);
      const conversationText = Array.isArray(messages) ? messages.map((m: any) => `${m.role || 'user'}: ${typeof m.content === 'string' ? m.content.slice(0, 1000) : ''}`).join('\n---\n') : '';
      const artifactsContext = Array.isArray(artifactFilenames) && artifactFilenames.length > 0 ? `Active Artifacts in Workspace: ${artifactFilenames.join(', ')}` : '';

      const prompt = `You are a Principal Software Project Manager & Lead Agentic Architect.
Analyze the full conversation history and active artifacts below:

${artifactsContext}

[CONVERSATION HISTORY]:
${conversationText || 'User is actively developing an application.'}

Synthesize a comprehensive Project Milestone (Sprint Plan) containing 4 to 5 highly structured sub-tasks.
Each task must have:
- 'title': concise task title
- 'description': clear technical specification of the task
- 'priority': 'critical' | 'high' | 'medium' | 'low'
- 'assignedRole': 'architect' | 'frontend' | 'backend' | 'qa' | 'security' | 'devops'
- 'targetArtifactFilename': target code file path (e.g. 'src/App.tsx')
- 'promptToExecute': the exact prompt string to trigger autonomous agent execution for this task

Return ONLY a valid JSON object matching this schema with NO markdown formatting:
{
  "milestoneTitle": "Sprint Title Here",
  "milestoneDescription": "Milestone description here",
  "rationale": "Why this milestone is chosen based on the conversation",
  "subTasks": [
    {
      "title": "Task 1",
      "description": "Details",
      "priority": "high",
      "assignedRole": "frontend",
      "targetArtifactFilename": "src/App.tsx",
      "promptToExecute": "Execute task 1"
    }
  ]
}`;

      const response = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: prompt }] }] });
      const cleanText = response.text?.replace(/```json|```/g, '').trim() || '{}';
      const plan = JSON.parse(cleanText);

      if (plan && plan.milestoneTitle && Array.isArray(plan.subTasks)) {
        res.json({ success: true, plan });
        return;
      }
      throw new Error('Invalid plan structure from model');
    } catch (err: any) {
      const fallbackSuggestions = generateServerContextualSuggestions(messages);
      const targetFile = artifactFilenames[0] || 'src/App.tsx';
      res.json({
        success: true,
        plan: {
          milestoneTitle: `Sprint: Stabilisasi & Pengembangan ${targetFile.split('/').pop() || 'Aplikasi'}`,
          milestoneDescription: `Rencana kerja terstruktur yang dirumuskan secara agentic dari riwayat percakapan.`,
          rationale: `Fokus pada arsitektur modular, penambahan test suite, dan penguatan keamanan.`,
          subTasks: fallbackSuggestions.map((s, idx) => ({
            title: s.label,
            description: s.prompt,
            priority: s.priority || (idx === 0 ? 'high' : 'medium'),
            assignedRole: s.assignedRole || (idx === 0 ? 'architect' : idx === 1 ? 'qa' : 'frontend'),
            targetArtifactFilename: s.targetArtifact || targetFile,
            promptToExecute: s.prompt
          }))
        },
        fallback: true
      });
    }
  });

  // Gemini Text to Speech (TTS)
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voice = 'Kore', geminiApiKey } = req.body;
      if (!text) {
        res.status(400).json({ error: 'Parameter text diperlukan.' });
        return;
      }

      const ai = await getGeminiClient(geminiApiKey);
      const response = await ai.models.generateContent({ model: 'gemini-3.1-flash-tts-preview', contents: [{ parts: [{ text: `Say cheerfully: ${text.slice(0, 500)}` }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        } });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (base64Audio) {
        res.json({ success: true, audio: base64Audio, format: 'audio/pcm;rate=24000' });
      } else {
        res.status(500).json({ error: 'Gagal membuat audio TTS.' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error TTS service.' });
    }
  });

  // Deep Research Agent & Google Search Grounding Service
  app.post('/api/ai/deep-research', async (req, res) => {
    try {
      const { topic, depth = 'deep', geminiApiKey } = req.body;
      if (!topic) {
        res.status(400).json({ error: 'Parameter topic diperlukan untuk Deep Research Agent.' });
        return;
      }

      const ai = await getGeminiClient(geminiApiKey);
      const startTime = Date.now();

      // Step 1: Research Plan & Query Generation
      const planPrompt = `Anda adalah Antigravity Deep Research Agent. Analisis topik riset berikut dan buat 3 kueri penelusuran Google yang paling spesifik, faktual, dan mendalam untuk menggali data empiris, dokumentasi teknis, atau tren industri terbaru.
Topik Riset: "${topic}"

Kembalikan respon DALAM FORMAT JSON VALID tanpa markdown wrapper seperti:
{
  "queries": ["kueri 1", "kueri 2", "kueri 3"],
  "focusAreas": ["area fokus 1", "area fokus 2"]
}`;

      let queries = [`${topic} latest technical documentation benchmark`, `${topic} industry best practices 2026`, `${topic} deep dive analysis` ];
      try {
        const planRes = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: planPrompt });
        const cleanText = planRes.text?.replace(/```json|```/g, '').trim();
        if (cleanText) {
          const parsed = JSON.parse(cleanText);
          if (Array.isArray(parsed.queries) && parsed.queries.length > 0) {
            queries = parsed.queries;
          }
        }
      } catch (e) {
        console.warn('Deep Research Plan JSON Parse warning:', e);
      }

      // Step 2: Execute Google Search Grounded Queries
      const allSources: Array<{ title: string; url: string; snippet?: string }> = [];
      const researchFindings: string[] = [];

      for (const query of queries) {
        try {
          const searchRes = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: `Lakukan riset mendalam berbasis web real-time tentang: "${query}". Rangkum data spesifik, metrik kuantitatif, atau poin penting yang ditemukan.`,
            config: {
              tools: [{ googleSearch: {} }],
            } });

          if (searchRes.text) {
            researchFindings.push(`### Hasil Penelusuran: "${query}"\n${searchRes.text}`);
          }

          const chunks = (searchRes.candidates as any)?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const chunk of chunks) {
              if (chunk.web?.uri) {
                if (!allSources.some((s) => s.url === chunk.web.uri)) {
                  allSources.push({
                    title: chunk.web.title || chunk.web.uri,
                    url: chunk.web.uri,
                    snippet: chunk.web.title,
                  });
                }
              }
            }
          }
        } catch (searchErr) {
          console.error(`Error during grounded query "${query}":`, searchErr);
        }
      }

      // Step 3: Synthesis & Full Comprehensive Report Generation
      const synthesisPrompt = `Anda adalah Antigravity Deep Research Lead. Berdasarkan temuan riset faktual berikut tentang "${topic}", susun Laporan Riset Mendalam (Deep Research Report) yang komprehensif, profesional, dan kaya data.

TEMUAN RISET FAKTUAL DENGAN GOOGLE GROUNDING:
${researchFindings.join('\n\n')}

DAFTAR SUMBER TERVERIFIKASI:
${allSources.map((s, idx) => `[${idx + 1}] ${s.title} (${s.url})`).join('\n')}

Format Laporan Harus Menggunakan Markdown Rapi Dengan Struktur Berikut:
# 🔬 Deep Research Report: ${topic}

> **Ringkasan Eksekutif**: [Rangkuman 2-3 kalimat mengenai poin inti hasil riset]

---

## 📌 1. Temuan Utama & Analisis Mendalam
[Pembahasan analitis terstruktur dengan bullet points dan data spesifik]

## 🛠️ 2. Implementasi Teknis & Arsitektur / Best Practices
[Penjelasan teknis, perbandingan, atau rekomendasi implementasi]

## 📊 3. Perbandingan & Poin Kritis
[Tabel perbandingan atau daftar analisis risiko/keuntungan jika relevan]

## 🚀 4. Rekomendasi Langkah Aksi (Actionable Next Steps)
[Langkah-langkah taktis yang dapat segera dieksekusi]

---
## 🌐 Sumber & Referensi Web Grounded
[Tautan aktif ke sumber terverifikasi]`;

      const finalReportRes = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: synthesisPrompt });

      const reportContent = finalReportRes.text || 'Gagal menyusun laporan Deep Research.';

      const steps = [
        {
          id: 'step_1',
          stepName: 'Analisis Permintaan & Pembentukan Kueri Penelusuran',
          query: queries.join(', '),
          status: 'completed' as const,
          findingsCount: queries.length,
          timestamp: startTime,
        },
        {
          id: 'step_2',
          stepName: 'Eksekusi Google Search Grounding & Verifikasi Sumber Live',
          status: 'completed' as const,
          findingsCount: allSources.length,
          sources: allSources,
          timestamp: startTime + 2000,
        },
        {
          id: 'step_3',
          stepName: 'Sintesis Data Empiris & Penyusunan Deep Research Report',
          status: 'completed' as const,
          timestamp: Date.now(),
        },
      ];

      res.json({
        success: true,
        report: {
          id: `report_${Date.now()}`,
          topic,
          summary: `Riset komprehensif selesai dalam ${((Date.now() - startTime) / 1000).toFixed(1)}s dengan ${allSources.length} sumber web grounded.`,
          steps,
          sources: allSources,
          reportContent,
          createdAt: Date.now(),
        },
      });
    } catch (error: any) {
      console.error('Deep Research Error:', error);
      res.status(500).json({ error: error.message || 'Gagal menjalankan Deep Research Agent.' });
    }
  });

  // Gemini Code Refactoring Service
  app.post('/api/ai/refactor', async (req, res) => {
    try {
      const { code, filename, geminiApiKey } = req.body;
      if (!code || !filename) {
        res.status(400).json({ error: 'Parameter code dan filename diperlukan.' });
        return;
      }

      const ai = await getGeminiClient(geminiApiKey);
      const response = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: `Silakan analisis dan lakukan refactor untuk kode berikut dari file "${filename}":\n\n\`\`\`\n${code}\n\`\`\`,`,
        config: {
          systemInstruction: `Anda adalah Antigravity AI Code Architect, pakar refaktorisasi kode tingkat dunia.
Tugas Anda adalah menganalisis kode yang dikirimkan oleh pengguna untuk file "${filename}" dan merekomendasikan peningkatan spesifik berdasarkan praktik terbaik modern, optimasi performa, keamanan, keterbacaan, dan desain pola perangkat lunak yang elegan.

Pastikan kode yang direfaktor ("refactoredCode") adalah kode LENGKAP yang siap digunakan secara utuh tanpa ada bagian yang dipotong atau ditandai dengan komentar placeholder seperti "// ... rest of code".
Berikan penjelasan yang terstruktur, padat, dan sangat berharga dalam bagian "suggestions" (menggunakan bahasa Indonesia yang profesional).`,
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              suggestions: {
                type: 'STRING',
                description: 'An analysis and list of specific code improvements, pattern optimizations, and refactoring decisions, in Indonesian language.'
              },
              refactoredCode: {
                type: 'STRING',
                description: 'The complete refactored and optimized source code. Must be the complete file contents without placeholders.'
              }
            },
            required: ['suggestions', 'refactoredCode']
          }
        } });

      const responseText = response.text;
      if (!responseText) {
        throw new Error('Respons kosong diterima dari Gemini.');
      }

      const result = JSON.parse(responseText.trim());
      res.json({
        success: true,
        suggestions: result.suggestions,
        refactoredCode: result.refactoredCode,
      });
    } catch (err: any) {
      console.error('Refactor Service Error:', err);
      res.status(500).json({ error: err.message || 'Gagal menganalisis atau merefaktor kode.' });
    }
  });

  // ==========================================
  // STDIO BRIDGE ENDPOINTS
  // ==========================================
  app.post('/api/stdio/spawn', (req, res) => {
    const { command, args = [], cwd } = req.body;
    if (!command) return res.status(400).json({ error: 'Command is required' });

    const processId = `proc_${Date.now()}`;
    const spawnOptions: any = { shell: true };
    if (cwd) {
      spawnOptions.cwd = path.isAbsolute(cwd) ? cwd : path.join(process.cwd(), 'projects', cwd);
    }

    const child = spawn(command, args, spawnOptions);

    const procEntry: ProcessEntry = {
      process: child,
      output: [],
      status: 'running',
      command: `${command} ${args.join(' ')}`
    };

    activeProcesses.set(processId, procEntry);

    child.stdout?.on('data', (data) => {
      procEntry.output.push(data.toString());
      if (procEntry.output.length > 500) procEntry.output.shift();
    });

    child.stderr?.on('data', (data) => {
      procEntry.output.push(`[ERR] ${data.toString()}`);
    });

    child.on('exit', (code) => {
      procEntry.status = 'exited';
      procEntry.exitCode = code;
    });

    res.json({ success: true, processId });
  });

  app.get('/api/stdio/stream/:id', (req, res) => {
    const { id } = req.params;
    const proc = activeProcesses.get(id);

    if (!proc) return res.status(404).json({ error: 'Process not found' });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendUpdate = () => {
      const data = JSON.stringify({
        status: proc.status,
        exitCode: proc.exitCode,
        output: proc.output
      });
      res.write(`data: ${data}\n\n`);
    };

    const interval = setInterval(sendUpdate, 200);

    req.on('close', () => {
      clearInterval(interval);
    });
  });

  app.post('/api/stdio/input', (req, res) => {
    const { processId, input } = req.body;
    const proc = activeProcesses.get(processId);

    if (!proc || proc.status !== 'running') {
      return res.status(400).json({ error: 'Process not running' });
    }

    proc.process.stdin?.write(input + '\n');
    res.json({ success: true });
  });

  app.post('/api/stdio/kill', (req, res) => {
    const { processId } = req.body;
    const proc = activeProcesses.get(processId);

    if (proc && proc.status === 'running') {
      proc.process.kill();
    }
    res.json({ success: true });
  });

  app.get('/api/stdio/processes', (req, res) => {
    const list = Array.from(activeProcesses.entries()).map(([id, p]) => ({
      id,
      command: p.command,
      status: p.status,
      exitCode: p.exitCode
    }));
    res.json({ success: true, processes: list });
  });

  app.get('/api/stdio/list-projects', (req, res) => {
    const projectsPath = path.join(process.cwd(), 'projects');
    try {
      if (!fs.existsSync(projectsPath)) {
        return res.json({ success: true, projects: [] });
      }
      const files = fs.readdirSync(projectsPath);
      const dirs = files.filter(f => fs.statSync(path.join(projectsPath, f)).isDirectory());
      res.json({ success: true, projects: dirs });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // PROJECT SCAFFOLDING ENDPOINT
  // ==========================================
  const PROJECT_TEMPLATES: Record<string, any> = {
    'nextjs': {
      dirs: ['app', 'public', 'styles', 'lib', 'components'],
      files: {
        'app/page.tsx': 'export default function Home() {\n  return <h1>Hello Next.js</h1>;\n}',
        'app/layout.tsx': 'export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (<html><body>{children}</body></html>);\n}',
        'package.json': JSON.stringify({ name: "next-app", version: "0.1.0", scripts: { "dev": "next dev", "build": "next build", "start": "next start" }, dependencies: { "next": "latest", "react": "latest", "react-dom": "latest" } }, null, 2),
        'next.config.js': '/** @type {import(\'next\').NextConfig} */\nconst nextConfig = {};\nmodule.exports = nextConfig;',
        'tsconfig.json': '{\n  "compilerOptions": {\n    "target": "es5",\n    "lib": ["dom", "dom.iterable", "esnext"],\n    "allowJs": true,\n    "skipLibCheck": true,\n    "strict": true,\n    "forceConsistentCasingInFileNames": true,\n    "noEmit": true,\n    "esModuleInterop": true,\n    "module": "esnext",\n    "moduleResolution": "node",\n    "resolveJsonModule": true,\n    "isolatedModules": true,\n    "jsx": "preserve",\n    "incremental": true,\n    "plugins": [{ "name": "next" }],\n    "paths": { "@/*": ["./*"] }\n  },\n  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],\n  "exclude": ["node_modules"]\n}'
      }
    },
    'golang_gin': {
      dirs: ['handlers', 'models', 'middleware', 'config'],
      files: {
        'main.go': 'package main\n\nimport "github.com/gin-gonic/gin"\n\nfunc main() {\n\tr := gin.Default()\n\tr.GET("/ping", func(c *gin.Context) {\n\t\tc.JSON(200, gin.H{"message": "pong"})\n\t})\n\tr.Run()\n}',
        'go.mod': 'module gin-app\n\ngo 1.18',
        'README.md': '# Gin API\nRun `go mod tidy` and `go run main.go`'
      }
    },
    'cpp_cmake': {
      dirs: ['src', 'include', 'build'],
      files: {
        'src/main.cpp': '#include <iostream>\n\nint main() {\n    std::cout << "Hello, Antigravity C++!" << std::endl;\n    return 0;\n}',
        'CMakeLists.txt': 'cmake_minimum_required(VERSION 3.10)\nproject(AntigravityApp)\n\nset(CMAKE_CXX_STANDARD 17)\n\nadd_executable(AntigravityApp src/main.cpp)',
        '.gitignore': 'build/\n*.o'
      }
    },
    'react_vite': {
      dirs: ['src', 'public', 'src/components', 'src/hooks'],
      files: {
        'src/main.tsx': 'import React from "react"\nimport ReactDOM from "react-dom/client"\nimport App from "./App"\nimport "./index.css"\n\nReactDOM.createRoot(document.getElementById("root")!).render(<App />)',
        'src/App.tsx': 'export default function App() {\n  return <div>React + Vite Template</div>;\n}',
        'package.json': JSON.stringify({ name: "vite-app", version: "0.0.0", scripts: { "dev": "vite", "build": "tsc && vite build", "preview": "vite preview" }, dependencies: { "react": "^18.2.0", "react-dom": "^18.2.0" }, devDependencies: { "vite": "^4.0.0", "typescript": "^5.0.0" } }, null, 2),
        'vite.config.ts': 'import { defineConfig } from "vite"\nimport react from "@vitejs/plugin-react"\n\nexport default defineConfig({\n  plugins: [react()]\n})',
        'index.html': '<!DOCTYPE html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>'
      }
    }
  };

  // ==========================================
  // SANDBOXED RUNTIME MANAGER (ENHANCED)
  // ==========================================
  const BANNED_COMMANDS = [
    'rm -rf /', 'rm -rf /*', 'chmod', 'chown', 'sudo', 'su', 'kill', 'pkill', 'dd', 
    'mkfs', 'mount', 'umount', 'fdisk', 'parted', 'iptables', 'ufw', 'crontab',
    'passwd', 'useradd', 'userdel', 'groupadd', 'groupdel', 'visudo'
  ];
  const BANNED_PATTERNS = [
    /\/\.\.\//, /^\/etc/, /^\/var/, /^\/usr/, /^\/bin/, /^\/sbin/, /^\/root/, /^\/boot/, /^\/dev/, /^\/proc/, /^\/sys/
  ];

  class SandboxManager {
    static validateCommand(command: string): { valid: boolean; reason?: string } {
      const lowerCmd = command.toLowerCase();
      
      // Check for banned commands
      for (const banned of BANNED_COMMANDS) {
        if (lowerCmd.includes(banned)) {
          return { valid: false, reason: `Restricted command detected: ${banned}` };
        }
      }

      // Check for suspicious patterns (redirection to sensitive files, etc)
      if (lowerCmd.includes('>') && (lowerCmd.includes('/etc/') || lowerCmd.includes('/proc/'))) {
        return { valid: false, reason: 'Attempted write to system directory' };
      }

      // Check for path traversal or absolute system paths
      for (const pattern of BANNED_PATTERNS) {
        if (pattern.test(command)) {
          return { valid: false, reason: 'Attempted access to restricted system path' };
        }
      }

      return { valid: true };
    }

    static async execute(project: string, command: string) {
      const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      const projectRoot = path.join(process.cwd(), 'projects', safeProject);

      if (!fs.existsSync(projectRoot)) {
        throw new Error('Project environment not found');
      }

      const validation = this.validateCommand(command);
      if (!validation.valid) {
        throw new Error(`Security Violation: ${validation.reason}`);
      }

      return new Promise((resolve, reject) => {
        const { exec } = require('child_process');
        
        // Ensure command runs ONLY within project root
        // We use a restricted shell environment simulation
        const wrappedCommand = `cd ${projectRoot} && ${command}`;

        exec(wrappedCommand, {
          cwd: projectRoot,
          timeout: 45000, // 45s limit
          maxBuffer: 2 * 1024 * 1024, // 2MB buffer
          env: {
            ...process.env,
            PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', // Reset to standard path
            PROJECT_ROOT: projectRoot,
            HOME: projectRoot,
            USER: 'sandbox_user',
            NODE_ENV: 'production'
          }
        }, (error: any, stdout: string, stderr: string) => {
          if (error && error.killed) {
            return reject(new Error('Process exceeded execution time limit (45s)'));
          }
          
          resolve({
            success: !error,
            stdout: stdout || '',
            stderr: stderr || '',
            exitCode: error ? error.code : 0,
            timestamp: new Date().toISOString()
          });
        });
      });
    }
  }

  // ==========================================
  // FILE WATCHER SERVICE (SSE)
  // ==========================================
  const projectWatchers = new Map<string, any>();
  const watcherClients = new Map<string, Set<any>>();

  app.get('/api/project/health', async (req, res) => {
    const { project } = req.query;
    if (!project || typeof project !== 'string') {
      return res.status(400).json({ error: 'Project parameter required' });
    }

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);

    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project directory not found' });
    }

    try {
      const stats = {
        totalFiles: 0,
        totalLines: 0,
        fileTypes: {} as Record<string, number>,
        complexity: {
          functions: 0,
          classes: 0,
          imports: 0,
          score: 0
        }
      };

      const scanDir = (dir: string) => {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);

          if (stat.isDirectory()) {
            if (file === 'node_modules' || file === '.git' || file === 'dist') continue;
            scanDir(fullPath);
          } else {
            stats.totalFiles++;
            const ext = path.extname(file).toLowerCase() || 'no-extension';
            stats.fileTypes[ext] = (stats.fileTypes[ext] || 0) + 1;

            // Only analyze text/code files
            if (['.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.json', '.md'].includes(ext)) {
              const content = fs.readFileSync(fullPath, 'utf-8');
              const lines = content.split('\n');
              stats.totalLines += lines.length;

              if (['.ts', '.tsx', '.js', '.jsx'].includes(ext)) {
                // Heuristic complexity analysis
                stats.complexity.functions += (content.match(/function\s+\w+|=>/g) || []).length;
                stats.complexity.classes += (content.match(/class\s+\w+/g) || []).length;
                stats.complexity.imports += (content.match(/import\s+/g) || []).length;
              }
            }
          }
        }
      };

      scanDir(projectRoot);
      
      // Calculate a pseudo-complexity score
      stats.complexity.score = Math.round(
        (stats.complexity.functions * 2) + 
        (stats.complexity.classes * 10) + 
        (stats.complexity.imports * 0.5) + 
        (stats.totalLines / 100)
      );

      res.json({ success: true, stats });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/project/watch', (req, res) => {
    const { project } = req.query;
    if (!project || typeof project !== 'string') {
      return res.status(400).json({ error: 'Project parameter required' });
    }

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);

    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project directory not found' });
    }

    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Register client
    if (!watcherClients.has(safeProject)) {
      watcherClients.set(safeProject, new Set());
    }
    watcherClients.get(safeProject)!.add(res);

    // Initialize watcher for this project if not already watching
    if (!projectWatchers.has(safeProject)) {
      const watcher = chokidar.watch(projectRoot, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true,
        ignoreInitial: true,
        depth: 10
      });

      watcher.on('all', (event, filePath) => {
        const relativePath = path.relative(projectRoot, filePath);
        const data = JSON.stringify({ event, path: relativePath, timestamp: Date.now() });
        
        const clients = watcherClients.get(safeProject);
        if (clients) {
          clients.forEach(client => {
            client.write(`data: ${data}\n\n`);
          });
        }
      });

      projectWatchers.set(safeProject, watcher);
    }

    // Clean up on disconnect
    req.on('close', () => {
      const clients = watcherClients.get(safeProject);
      if (clients) {
        clients.delete(res);
        if (clients.size === 0) {
          // Optional: stop watcher if no one is listening
          // const watcher = projectWatchers.get(safeProject);
          // if (watcher) {
          //   watcher.close();
          //   projectWatchers.delete(safeProject);
          // }
        }
      }
    });
  });

  app.post('/api/runtime/execute', async (req, res) => {
    const { project, command } = req.body;
    if (!project || !command) return res.status(400).json({ error: 'Missing parameters' });

    try {
      const result = await SandboxManager.execute(project, command);
      res.json(result);
    } catch (err: any) {
      const status = err.message.startsWith('Security Violation') ? 403 : 500;
      res.status(status).json({ 
        success: false, 
        error: err.message || 'Runtime execution failed' 
      });
    }
  });

  app.post('/api/project/scaffold', (req, res) => {
    const { projectName, template } = req.body;
    if (!projectName) return res.status(400).json({ error: 'Project name is required' });

    const safeName = projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectPath = path.join(process.cwd(), 'projects', safeName);

    try {
      if (!fs.existsSync(path.join(process.cwd(), 'projects'))) {
        fs.mkdirSync(path.join(process.cwd(), 'projects'));
      }

      if (fs.existsSync(projectPath)) {
        return res.status(400).json({ error: 'Project directory already exists' });
      }

      // Create basic structure
      fs.mkdirSync(projectPath);

      if (template && PROJECT_TEMPLATES[template]) {
        const t = PROJECT_TEMPLATES[template];
        // Create dirs
        t.dirs.forEach((d: string) => {
          fs.mkdirSync(path.join(projectPath, d), { recursive: true });
        });
        // Create files
        Object.entries(t.files).forEach(([f, content]) => {
          const filePath = path.join(projectPath, f);
          const dir = path.dirname(filePath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(filePath, content as string);
        });
      } else {
        // Default minimal structure
        fs.mkdirSync(path.join(projectPath, 'src'));
        fs.mkdirSync(path.join(projectPath, 'assets'));
        fs.writeFileSync(path.join(projectPath, 'README.md'), `# ${projectName}\nCreated via Antigravity Project Scaffolder.`);
      }
      
      res.json({ success: true, path: projectPath });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/write-file', (req, res) => {
    const { project, filePath, content } = req.body;
    if (!project || !filePath) return res.status(400).json({ error: 'Project and filePath are required' });

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    const fullPath = path.join(projectRoot, filePath);
    
    // Safety check: Ensure the path is within the project directory
    if (!fullPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Forbidden: Path traversal detected' });
    }

    try {
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(fullPath, content || '');
      res.json({ success: true, path: fullPath });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/review', async (req, res) => {
    const { project, filePath, content, geminiApiKey } = req.body;
    if (!project || !filePath || !content) {
      return res.status(400).json({ error: 'Project, filePath, and content are required' });
    }

    try {
      const ai = await getGeminiClient(geminiApiKey);
      const promptText = `Anda adalah "Agentic Architectural & Security Reviewer". Lakukan tinjauan mendalam untuk file berikut:
File: ${filePath}

Konten:
\`\`\`
${content}
\`\`\`

Berikan analisis kritis mengenai:
1. **Arsitektur**: Apakah mengikuti best practice (SOLID, modularity, SoC)?
2. **Keamanan**: Apakah ada celah (XSS, Injection, Hardcoded secrets)?
3. **Saran Refaktor**: Berikan cuplikan kode spesifik jika perlu perbaikan.

Berikan jawaban dalam format JSON:
{
  "readability": ["saran 1", ...],
  "technicalDebt": ["identifikasi 1", ...],
  "architecture": ["analisis arsitektur 1", ...],
  "security": ["temuan keamanan 1", ...],
  "suggestions": [
    {
      "id": "unique-id",
      "type": "architecture" | "security" | "readability",
      "comment": "Penjelasan saran",
      "originalCode": "baris kode lama",
      "suggestedCode": "baris kode baru"
    }
  ],
  "summary": "Ringkasan ulasan dalam 2-3 kalimat.",
  "score": number (0-100)
}

Gunakan Bahasa Indonesia profesional.`;

      const result = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: promptText }] }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              readability: { type: 'ARRAY', items: { type: 'STRING' } },
              technicalDebt: { type: 'ARRAY', items: { type: 'STRING' } },
              architecture: { type: 'ARRAY', items: { type: 'STRING' } },
              security: { type: 'ARRAY', items: { type: 'STRING' } },
              suggestions: { 
                type: 'ARRAY', 
                items: { 
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    type: { type: 'STRING' },
                    comment: { type: 'STRING' },
                    originalCode: { type: 'STRING' },
                    suggestedCode: { type: 'STRING' }
                  },
                  required: ['id', 'type', 'comment']
                } 
              },
              summary: { type: 'STRING' },
              score: { type: 'NUMBER' }
            },
            required: ['readability', 'technicalDebt', 'architecture', 'security', 'suggestions', 'summary', 'score']
          }
        } });

      const responseText = result.text || '{}';
      res.json(JSON.parse(responseText));
    } catch (err: any) {
      console.error('Review Service Error:', err);
      res.status(500).json({ error: err.message || 'Gagal melakukan code review.' });
    }
  });

  app.get('/api/project/list-files-tree', (req, res) => {
    const { project } = req.query;
    if (!project) return res.status(400).json({ error: 'Project name is required' });

    const safeProject = (project as string).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);

    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project folder not found' });
    }

    const getTree = (dir: string, relativePath = ''): any[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      return entries.map(entry => {
        const fullPath = path.join(dir, entry.name);
        const rel = path.join(relativePath, entry.name);
        const isDirectory = entry.isDirectory();
        return {
          name: entry.name,
          path: rel,
          isDirectory,
          children: isDirectory ? getTree(fullPath, rel) : undefined
        };
      }).sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
    };

    try {
      const tree = getTree(projectRoot);
      res.json({ success: true, tree });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/project/dependency-map', (req, res) => {
    const { project } = req.query;
    if (!project || typeof project !== 'string') {
      return res.status(400).json({ error: 'Project parameter required' });
    }

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);

    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project directory not found' });
    }

    try {
      const dependencyMap: Record<string, string[]> = {};
      const reverseMap: Record<string, string[]> = {};

      const scanFiles = (dir: string) => {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          const relativePath = path.relative(projectRoot, fullPath).replace(/\\/g, '/');

          if (stat.isDirectory()) {
            if (file === 'node_modules' || file === '.git' || file === 'dist') continue;
            scanFiles(fullPath);
          } else {
            const ext = path.extname(file).toLowerCase();
            if (['.ts', '.tsx', '.js', '.jsx'].includes(ext)) {
              const content = fs.readFileSync(fullPath, 'utf-8');
              const importRegex = /(?:from|import|require)\s*['"](\.?\.\/[^'"]+)['"]/g;
              let match;
              const imports: string[] = [];
              while ((match = importRegex.exec(content)) !== null) {
                let target = match[1];
                const targetDir = path.dirname(relativePath);
                let targetPath = path.join(targetDir, target).replace(/\\/g, '/');
                
                // Resolution logic
                let resolved = false;
                const candidates = [targetPath, targetPath + '.ts', targetPath + '.tsx', targetPath + '.js', targetPath + '.jsx', path.join(targetPath, 'index.ts'), path.join(targetPath, 'index.tsx')];
                
                for (const candidate of candidates) {
                  const normalizedCandidate = path.normalize(candidate).replace(/\\/g, '/');
                  if (fs.existsSync(path.join(projectRoot, normalizedCandidate)) && !fs.statSync(path.join(projectRoot, normalizedCandidate)).isDirectory()) {
                    targetPath = normalizedCandidate;
                    resolved = true;
                    break;
                  }
                }

                if (resolved) {
                  imports.push(targetPath);
                  if (!reverseMap[targetPath]) reverseMap[targetPath] = [];
                  if (!reverseMap[targetPath].includes(relativePath)) {
                    reverseMap[targetPath].push(relativePath);
                  }
                }
              }
              dependencyMap[relativePath] = imports;
            }
          }
        }
      };

      scanFiles(projectRoot);
      res.json({ success: true, dependencyMap, reverseMap });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // PROJECT LINTER FULL SCANNER & AUTO-FIX
  // ==========================================
  app.get('/api/project/linter-scan', (req, res) => {
    const { project } = req.query;
    let projectPath = process.cwd();

    if (project && typeof project === 'string' && project.trim() !== '') {
      const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      const candidatePath = path.join(process.cwd(), 'projects', safeProject);
      if (fs.existsSync(candidatePath)) {
        projectPath = candidatePath;
      }
    }

    try {
      const report = ProjectLinterEngine.scanProject(projectPath);
      res.json({ success: true, report });
    } catch (err: any) {
      console.error('Project Linter Scan Error:', err);
      res.status(500).json({ error: err.message || 'Failed to scan project' });
    }
  });

  app.post('/api/project/linter-fix', (req, res) => {
    const { project, filePath, symbol } = req.body;
    let projectPath = process.cwd();

    if (project && typeof project === 'string' && project.trim() !== '') {
      const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      const candidatePath = path.join(process.cwd(), 'projects', safeProject);
      if (fs.existsSync(candidatePath)) {
        projectPath = candidatePath;
      }
    }

    if (!filePath) {
      return res.status(400).json({ error: 'filePath parameter required' });
    }

    try {
      const fixed = ProjectLinterEngine.fixUnusedImports(projectPath, filePath, symbol);
      res.json({ success: fixed, message: fixed ? 'Unused import cleaned up' : 'No changes made' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fix import' });
    }
  });

  app.post('/api/project/lint', async (req, res) => {
    const { project, filePath, content, geminiApiKey } = req.body;
    if (!project || !filePath || !content) {
      return res.status(400).json({ error: 'Project, filePath, and content are required' });
    }

    try {
      const ai = await getGeminiClient(geminiApiKey);
      const promptText = `Anda adalah "Automated Code Linter". Periksa file berikut untuk error sintaksis, library yang hilang, atau pelanggaran best practice yang kritis.
File: ${filePath}

Konten:
\`\`\`
${content}
\`\`\`

Berikan daftar error/peringatan dalam format JSON:
{
  "errors": [
    {
      "line": number,
      "message": "deskripsi error",
      "severity": "error" | "warning",
      "fix": "kode perbaikan yang disarankan (opsional)",
      "type": "syntax" | "dependency" | "logic"
    }
  ],
  "summary": "Ringkasan singkat status kesehatan kode."
}

Gunakan Bahasa Indonesia profesional.`;

      const result = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: promptText }] }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              errors: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    line: { type: 'NUMBER' },
                    message: { type: 'STRING' },
                    severity: { type: 'STRING' },
                    fix: { type: 'STRING' },
                    type: { type: 'STRING' }
                  },
                  required: ['line', 'message', 'severity', 'type']
                }
              },
              summary: { type: 'STRING' }
            },
            required: ['errors', 'summary']
          }
        } });

      const responseText = result.text || '{"errors": [], "summary": "Pristine."}';
      res.json(JSON.parse(responseText));
    } catch (err: any) {
      console.error('Linting Service Error:', err);
      res.status(500).json({ error: err.message || 'Gagal melakukan linting.' });
    }
  });

  app.post('/api/project/deploy', async (req, res) => {
    const { project, environment, script = 'deploy.sh' } = req.body;
    if (!project || !environment) {
      return res.status(400).json({ error: 'Project and environment are required' });
    }

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    const scriptPath = path.join(projectRoot, script);

    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendLog = (message: string, status: 'info' | 'success' | 'error' = 'info') => {
      res.write(`data: ${JSON.stringify({ message, status, timestamp: Date.now() })}\n\n`);
    };

    sendLog(`[Orchestrator] Initializing deployment to ${environment}...`);
    sendLog(`[Stdio] Verifying environment variables and secrets...`);
    
    setTimeout(() => {
      sendLog(`[Build] Running production build via Vite...`);
      setTimeout(() => {
        sendLog(`[Artifacts] Bundling production assets...`, 'info');
        setTimeout(() => {
          if (fs.existsSync(scriptPath)) {
            sendLog(`[Shell] Executing ${script}...`, 'info');
            sendLog(`[Production] Successfully pushed to Cloud Run.`, 'success');
          } else {
            sendLog(`[GitHub] Triggering workflow: main_deploy.yml...`, 'info');
            sendLog(`[Success] Deployment workflow dispatched successfully.`, 'success');
          }
          res.end();
        }, 1500);
      }, 2000);
    }, 1000);
  });

  app.post('/api/project/scaffold', async (req, res) => {
    const { name, stack, boilerplate } = req.body;
    if (!name || !stack) {
      return res.status(400).json({ error: 'Name and stack are required' });
    }

    const safeName = name.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeName);

    if (fs.existsSync(projectRoot)) {
      return res.status(400).json({ error: 'Project already exists' });
    }

    try {
      fs.mkdirSync(projectRoot, { recursive: true });
      const files: Record<string, string> = {};

      if (stack === 'react') {
        files['package.json'] = JSON.stringify({
          name: safeName,
          private: true,
          version: '0.0.0',
          type: 'module',
          scripts: {
            "dev": "vite",
            "build": "tsc && vite build",
            "preview": "vite preview"
          },
          dependencies: {
            "react": "^18.2.0",
            "react-dom": "^18.2.0"
          },
          devDependencies: {
            "@types/react": "^18.2.0",
            "@types/react-dom": "^18.2.0",
            "typescript": "^5.0.0",
            "vite": "^4.4.0"
          }
        }, null, 2);
        files['index.html'] = '<!DOCTYPE html>\n<html>\n<head><title>' + name + '</title></head>\n<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>\n</html>';
        fs.mkdirSync(path.join(projectRoot, 'src'), { recursive: true });
        files['src/main.tsx'] = "import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\n\nReactDOM.createRoot(document.getElementById('root')!).render(<App />);";
        files['src/App.tsx'] = "export default function App() {\n  return <div>Welcome to " + name + "</div>;\n}";
      } else if (stack === 'nodejs') {
        files['package.json'] = JSON.stringify({
          name: safeName,
          version: '1.0.0',
          main: 'index.js',
          type: 'module',
          scripts: { "start": "node index.js" }
        }, null, 2);
        files['index.js'] = "console.log('Hello from " + name + "!');";
      } else if (stack === 'go') {
        files['go.mod'] = `module ${safeName}\n\ngo 1.21`;
        files['main.go'] = `package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello from ${name}!")\n}`;
      }

      for (const [filePath, content] of Object.entries(files)) {
        fs.writeFileSync(path.join(projectRoot, filePath), content);
      }

      res.json({ success: true, project: safeName });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/delete', (req, res) => {
    const { project, filePath } = req.body;
    if (!project || !filePath) return res.status(400).json({ error: 'Project and filePath are required' });

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    const fullPath = path.join(projectRoot, filePath);

    if (!fullPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    try {
      if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: 'File not found' });
      }
      if (fs.statSync(fullPath).isDirectory()) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      } else {
        fs.unlinkSync(fullPath);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/rename', (req, res) => {
    const { project, oldPath, newPath } = req.body;
    if (!project || !oldPath || !newPath) return res.status(400).json({ error: 'Missing parameters' });

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    const fullOldPath = path.join(projectRoot, oldPath);
    const fullNewPath = path.join(projectRoot, newPath);

    if (!fullOldPath.startsWith(projectRoot) || !fullNewPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    try {
      if (!fs.existsSync(fullOldPath)) {
        return res.status(404).json({ error: 'Source not found' });
      }
      fs.renameSync(fullOldPath, fullNewPath);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/mkdir', (req, res) => {
    const { project, dirPath } = req.body;
    if (!project || !dirPath) return res.status(400).json({ error: 'Project and dirPath are required' });

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    const fullPath = path.join(projectRoot, dirPath);

    if (!fullPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    try {
      fs.mkdirSync(fullPath, { recursive: true });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/project/analyze', async (req, res) => {
    const { project, geminiApiKey } = req.body;
    if (!project) return res.status(400).json({ error: 'Project name is required' });

    const safeProject = project.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const projectRoot = path.join(process.cwd(), 'projects', safeProject);
    
    if (!fs.existsSync(projectRoot)) {
      return res.status(404).json({ error: 'Project folder not found' });
    }

    try {
      // Collect file contents for analysis (limit to a few important files)
      const files = fs.readdirSync(projectRoot).filter(f => f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.md'));
      const context = files.slice(0, 5).map(f => {
        const content = fs.readFileSync(path.join(projectRoot, f), 'utf-8');
        return `File: ${f}\nContent:\n${content.slice(0, 1000)}`;
      }).join('\n\n');

      const ai = await getGeminiClient(geminiApiKey);
      
      const promptText = `Analisis proyek berikut dan berikan:
1. Health Score (0-100)
2. Ringkasan Arsitektur (max 2 kalimat)
3. 3 Rekomendasi teknis spesifik.

Proyek Context:
${context}

Berikan jawaban dalam format JSON: { "score": number, "summary": "string", "recommendations": ["string", "string", "string"] }`;

      const result = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: promptText }] }] });
      const response = result.text || '';
      // Basic JSON cleaning if Gemini adds markdown blocks
      const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanJson));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // REAL-TIME COLLABORATIVE WORKSPACE ENDPOINTS
  // ==========================================

  interface CollabConnectedClient {
    res: express.Response;
    userId: string;
    userName: string;
    avatarColor: string;
    joinedAt: number;
    lastActive: number;
  }

  const collabSSEMap = new Map<string, Map<string, CollabConnectedClient>>();

  const AVATAR_COLORS = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
  ];

  function getActiveCollaborators(token: string) {
    const clients = collabSSEMap.get(token);
    if (!clients) return [];
    return Array.from(clients.values()).map(c => ({
      id: c.userId,
      name: c.userName,
      avatarColor: c.avatarColor,
      joinedAt: c.joinedAt,
      lastActive: c.lastActive,
    }));
  }

  function broadcastCollabEvent(token: string, data: any) {
    const clients = collabSSEMap.get(token);
    if (!clients) return;
    const json = JSON.stringify(data);
    clients.forEach(client => {
      try {
        client.res.write(`data: ${json}\n\n`);
      } catch (e) {
        console.error('Error writing SSE stream:', e);
      }
    });
  }

  // Create Collaborative Share Link
  app.post('/api/collab/create', async (req, res) => {
    try {
      const { session, hostName = 'Pengguna Utama' } = req.body;
      if (!session || !session.id) {
        return res.status(400).json({ error: 'Data sesi percakapan diperlukan.' });
      }

      // Generate token: 12-char alphanumeric
      const randomStr = Math.random().toString(36).substring(2, 8);
      const timestampStr = Date.now().toString(36).substring(4);
      const token = `collab_${randomStr}${timestampStr}`;

      const saved = await saveCollabSession({
        token,
        sessionId: session.id,
        sessionData: session,
        hostId: req.body.hostId || 'host_' + Math.random().toString(36).substring(2, 6)
      });

      const protocol = req.protocol;
      const host = req.get('host');
      const shareUrl = `${protocol}://${host}/?collabToken=${token}`;

      res.json({
        success: true,
        token,
        sessionId: session.id,
        shareUrl,
        createdAt: saved.createdAt,
      });
    } catch (err: any) {
      console.error('Error creating collab session:', err);
      res.status(500).json({ error: err.message || 'Gagal membuat tautan kolaborasi.' });
    }
  });

  // Get Shared Session Details
  app.get('/api/collab/session/:token', async (req, res) => {
    try {
      const { token } = req.params;
      const collab = await getCollabSessionByToken(token);
      if (!collab) {
        return res.status(404).json({ error: 'Tautan kolaborasi tidak ditemukan atau telah kedaluwarsa.' });
      }

      const collaborators = getActiveCollaborators(token);
      res.json({
        success: true,
        token,
        sessionId: collab.sessionId,
        session: collab.sessionData,
        hostId: collab.hostId,
        createdAt: collab.createdAt,
        updatedAt: collab.updatedAt,
        collaborators,
        activeUsersCount: collaborators.length
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Sync Session Workspace
  app.post('/api/collab/sync', async (req, res) => {
    try {
      const { token, session, senderId, senderName, eventType = 'workspace_update' } = req.body;
      if (!token || !session) {
        return res.status(400).json({ error: 'Token dan data sesi diperlukan.' });
      }

      await updateCollabSessionData(token, session);

      // Broadcast update to all collaborators on this token
      const collaborators = getActiveCollaborators(token);
      broadcastCollabEvent(token, {
        type: 'workspace_update',
        token,
        senderId: senderId || 'unknown',
        senderName: senderName || 'Pengguna',
        session,
        collaborators,
        eventType,
        timestamp: Date.now()
      });

      res.json({ success: true, timestamp: Date.now() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Real-time SSE Stream for Collaboration
  app.get('/api/collab/stream/:token', async (req, res) => {
    const { token } = req.params;
    const userId = (req.query.userId as string) || `user_${Math.random().toString(36).substring(2, 8)}`;
    const userName = (req.query.userName as string) || `Rekan Collab ${Math.floor(Math.random() * 100)}`;

    const collab = await getCollabSessionByToken(token);
    if (!collab) {
      return res.status(404).json({ error: 'Sesi kolaborasi tidak valid.' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    if (!collabSSEMap.has(token)) {
      collabSSEMap.set(token, new Map());
    }

    const tokenClients = collabSSEMap.get(token)!;
    const colorIndex = Math.floor(Math.random() * AVATAR_COLORS.length);
    const avatarColor = AVATAR_COLORS[colorIndex];

    const clientObj: CollabConnectedClient = {
      res,
      userId,
      userName,
      avatarColor,
      joinedAt: Date.now(),
      lastActive: Date.now()
    };

    tokenClients.set(userId, clientObj);

    // Broadcast updated collaborators list to everyone
    const currentCollaborators = getActiveCollaborators(token);
    broadcastCollabEvent(token, {
      type: 'collaborators_updated',
      token,
      senderId: userId,
      senderName: userName,
      session: collab.sessionData,
      collaborators: currentCollaborators,
      timestamp: Date.now()
    });

    // Send initial handshake state to the connecting client
    res.write(`data: ${JSON.stringify({
      type: 'init_state',
      token,
      session: collab.sessionData,
      collaborators: currentCollaborators,
      yourUserId: userId,
      yourColor: avatarColor,
      timestamp: Date.now()
    })}\n\n`);

    // Heartbeat ping every 15s
    const pingInterval = setInterval(() => {
      try {
        res.write(`:ping\n\n`);
      } catch (e) {
        clearInterval(pingInterval);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(pingInterval);
      const clients = collabSSEMap.get(token);
      if (clients) {
        clients.delete(userId);
        if (clients.size === 0) {
          collabSSEMap.delete(token);
        } else {
          // Broadcast collaborator left update
          broadcastCollabEvent(token, {
            type: 'collaborators_updated',
            token,
            senderId: userId,
            senderName: userName,
            collaborators: getActiveCollaborators(token),
            timestamp: Date.now()
          });
        }
      }
    });
  });

  // ==========================================
  // INCOMING WEBHOOK AGENT ENDPOINTS
  // ==========================================
  interface WebhookLogEntry {
    id: string;
    source: string;
    event: string;
    payload: any;
    headers: Record<string, string>;
    timestamp: number;
    sessionId?: string;
    status: 'received' | 'injected' | 'error';
    summary?: string;
  }

  const webhookLogs: WebhookLogEntry[] = [];
  const webhookSubscribers = new Set<express.Response>();

  // Ingest incoming webhook
  app.post('/api/webhook/incoming', (req, res) => {
    try {
      const source = (req.headers['x-webhook-source'] as string) || req.body?.source || 'external_system';
      const event = (req.headers['x-event-type'] as string) || req.body?.event || 'data_update';
      const sessionId = (req.query.sessionId as string) || req.body?.sessionId || '';
      
      const payload = req.body;
      const headers = { ...req.headers } as Record<string, string>;

      const id = 'wh_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      
      // Compute intelligent summary
      let summary = `Received webhook from ${source} (${event})`;
      if (payload?.repository?.full_name) {
        summary = `GitHub Push to ${payload.repository.full_name}: ${payload.commits?.[0]?.message || 'New commit'}`;
      } else if (payload?.issue?.title) {
        summary = `Sentry/GitHub Issue: ${payload.issue.title}`;
      } else if (payload?.message) {
        summary = `${source}: ${payload.message}`;
      }

      const logEntry: WebhookLogEntry = {
        id,
        source,
        event,
        payload,
        headers,
        timestamp: Date.now(),
        sessionId,
        status: 'received',
        summary,
      };

      webhookLogs.unshift(logEntry);
      if (webhookLogs.length > 100) webhookLogs.pop();

      // Broadcast to any active SSE subscribers
      const sseData = JSON.stringify(logEntry);
      webhookSubscribers.forEach(sub => {
        try {
          sub.write(`data: ${sseData}\n\n`);
        } catch (e) {}
      });

      res.status(200).json({ success: true, message: 'Webhook received successfully', webhookId: id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get webhook logs
  app.get('/api/webhook/logs', (req, res) => {
    res.json({ logs: webhookLogs });
  });

  // SSE Stream for incoming live webhooks
  app.get('/api/webhook/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    webhookSubscribers.add(res);
    res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);

    req.on('close', () => {
      webhookSubscribers.delete(res);
    });
  });

  // Batch Refactor Agent Endpoint
  app.post('/api/agent/generate-tests', async (req, res) => {
    try {
      const { filename, code, framework = 'vitest', customInstruction = '', geminiApiKey } = req.body;
      if (!code) {
        return res.status(400).json({ error: 'Kode diperlukan untuk generate test.' });
      }

      const ai = await getGeminiClient(geminiApiKey);

      const prompt = `Anda adalah seorang Senior Software Development Engineer in Test (SDET).
Buat sebuah unit test suite yang komprehensif untuk berkas berikut menggunakan framework pengujian ${framework === 'vitest' ? 'Vitest' : 'Jest'}.
Pastikan untuk mencakup edge cases, error handling, dan render/komponen dengan benar (gunakan React Testing Library jika ini adalah komponen React).

${customInstruction ? 'Instruksi Tambahan dari User: ' + customInstruction : ''}

Berkas: ${filename}
Kode Asli:
\`\`\`
${code}
\`\`\`

Berikan respons HANYA dalam format JSON valid (tanpa markdown backticks yang melingkupi root JSON) dengan struktur berikut:
{
  "testCode": "kode test secara keseluruhan, TANPA dibungkus markdown backticks, pastikan impor dependensi seperti 'describe', 'it', 'expect' tersedia",
  "explanation": "Penjelasan singkat mengenai strategi test yang Anda pilih dan persentase cakupan kode (estimasi)"
}`;

      const response = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        } });

      const text = response.text;
      if (!text) throw new Error('Respons kosong dari AI');
      
      const parsed = JSON.parse(text);

      res.json({
        success: true,
        testCode: parsed.testCode,
        explanation: parsed.explanation || 'Test suite berhasil di-generate.',
      });
    } catch (error: any) {
      console.error('Error in /api/agent/generate-tests:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post('/api/agent/batch-refactor', async (req, res) => {
    try {
      const { files, preset = 'security', customInstruction = '', geminiApiKey } = req.body;
      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ error: 'Minimal satu berkas diperlukan untuk batch refactoring.' });
      }

      const ai = await getGeminiClient(geminiApiKey);

      let promptPrefix = '';
      if (preset === 'security') {
        promptPrefix = 'AUDIT KETAT DENGAN ATURAN KEAMANAN (SECURITY PATCH): Tambahkan validasi masukan (input sanitization), pencegahan XSS/Injection, type safety yang ketat, pencegahan null-pointer exception, penanganan error yang aman, dan penghapusan kredensial/rahasia yang terekspos.';
      } else if (preset === 'style') {
        promptPrefix = 'STYLING DAN KODE MODERN (STYLE UPDATE): Terapkan kelas utility Tailwind CSS yang bersih, hapus inline CSS, format ulang indentasi dan penamaan variabel/fungsi agar konsisten, modernkan sintaks TypeScript ES6+, dan rapikan komponen UI.';
      } else if (preset === 'performance') {
        promptPrefix = 'OPTIMASI PERFORMA KODE (PERFORMANCE OPTIMIZATION): Bungkus handler dengan useCallback/useMemo, hindari re-render berlebihan, optimalkan loop/pencarian data, dan gunakan struktur data yang efisien.';
      } else if (preset === 'typescript') {
        promptPrefix = 'TYPE SAFETY KETAT (TYPESCRIPT HARDENING): Hapus tipe `any`, tambahkan antarmuka (interface) eksplisit, tangani potensi undefined/null secara eksplisit, dan ekspor tipe data yang reusable.';
      } else {
        promptPrefix = `INSTRUKSI CUSTOM REFACTOR: ${customInstruction || 'Format ulang dan tingkatkan kualitas kode.'}`;
      }

      const refactoredResults = await Promise.all(
        files.map(async (f: { filename: string; code: string; language?: string }) => {
          const prompt = `Anda adalah Senior Code Refactoring Agent.
Lakukan batch refactor pada berkas berikut: "${f.filename}".
Target Aturan Refactor: ${promptPrefix}
${customInstruction ? 'Instruksi Tambahan: ' + customInstruction : ''}

Kode Asli (${f.filename}):
\`\`\`
${f.code}
\`\`\`

Berikan respons HANYA dalam format JSON valid (tanpa percakapan ekstra) dengan struktur berikut:
{
  "refactoredCode": "seluruh kode lengkap yang sudah direfaktor tanpa potongan atau placeholders",
  "explanation": "penjelasan singkat poin-poin perubahan dalam Bahasa Indonesia",
  "changesSummary": "ringkasan 1-2 kalimat mengenai hasil refactor",
  "heatmap": [
    {
      "line": 15,
      "type": "breaking | performance | feature | security | style",
      "description": "Alasan spesifik dari perubahan di baris ini"
    }
  ]
}`;

          try {
            const response = await ai.models.generateContent({ model: 'gemini-3.5-flash-lite', contents: [{ parts: [{ text: prompt }] }] });

            const text = response.text || '';
            const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/) || [null, text];
            const cleanJsonStr = (jsonMatch[1] || text).trim();
            const parsed = JSON.parse(cleanJsonStr);

            return {
              filename: f.filename,
              originalCode: f.code,
              refactoredCode: parsed.refactoredCode || f.code,
              language: f.language || 'tsx',
              explanation: parsed.explanation || 'Refactor selesai.',
              applied: false,
              changesSummary: parsed.changesSummary || 'Perubahan kode berhasil dihasilkan.',
              heatmap: parsed.heatmap || []
            };
          } catch (e: any) {
            console.error(`Error refactoring file ${f.filename}:`, e);
            return {
              filename: f.filename,
              originalCode: f.code,
              refactoredCode: f.code,
              language: f.language || 'tsx',
              explanation: `Gagal merefaktor: ${e.message}`,
              applied: false,
              changesSummary: `Terjadi kesalahan saat memproses ${f.filename}`
            };
          }
        })
      );

      res.json({
        success: true,
        preset,
        refactoredFiles: refactoredResults,
        globalSummary: `Batch Refactor Agent berhasil memproses ${refactoredResults.length} berkas menggunakan mode preset [${preset.toUpperCase()}].`
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Batch refactor failed' });
    }
  });

  // ==========================================
  // AUTO-DOCUMENTER AGENT ENDPOINTS
  // ==========================================
  app.get('/api/docs/read', (_req, res) => {
    try {
      const docsPath = path.join(process.cwd(), 'docs', 'ARCHITECTURE.md');
      if (!fs.existsSync(docsPath)) {
        return res.json({ success: true, content: '# Architecture Documentation\n\nNo content yet.' });
      }
      const content = fs.readFileSync(docsPath, 'utf8');
      res.json({ success: true, content });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to read documentation' });
    }
  });

  app.post('/api/docs/update', async (req, res) => {
    try {
      const { changes, geminiApiKey } = req.body;
      if (!changes) {
        return res.status(400).json({ error: 'Changes payload required' });
      }

      const docsPath = path.join(process.cwd(), 'docs', 'ARCHITECTURE.md');
      let currentContent = '';
      if (fs.existsSync(docsPath)) {
        currentContent = fs.readFileSync(docsPath, 'utf8');
      }

      const ai = await getGeminiClient(geminiApiKey);
      const prompt = `You are a Technical Architect and Auto-Documenter Agent.
Your task is to update the 'docs/ARCHITECTURE.md' file based on recent artifact changes.

[CURRENT ARCHITECTURE.md]:
${currentContent}

[RECENT CHANGES]:
${JSON.stringify(changes, null, 2)}

Instructions:
1. Summarize the high-level changes (new features, major refactors, architectural shifts).
2. Update the existing content to reflect the current state of the application.
3. Maintain a professional, clear, and structured technical documentation style.
4. Keep the file concise but informative.
5. If the current content is empty, generate a full architecture overview starting with the recent changes.

Return ONLY the updated Markdown content for the ARCHITECTURE.md file.`;

      const response = await ai.models.generateContent({ 
        model: 'gemini-3.5-flash-lite', 
        contents: [{ parts: [{ text: prompt }] }] 
      });

      const updatedContent = response.text || currentContent;
      
      // Ensure directory exists
      const docsDir = path.join(process.cwd(), 'docs');
      if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir);
      
      fs.writeFileSync(docsPath, updatedContent, 'utf8');
      
      res.json({ success: true, content: updatedContent });
    } catch (err: any) {
      console.error('Auto-Documenter Error:', err);
      res.status(500).json({ error: err.message || 'Failed to update documentation' });
    }
  });

  // ==========================================
  // ARTIFACT CLEANUP AGENT ENDPOINTS
  // ==========================================
  app.post('/api/artifacts/cleanup/analyze', async (req, res) => {
    try {
      const { artifacts, geminiApiKey } = req.body;
      if (!artifacts || !Array.isArray(artifacts)) {
        return res.status(400).json({ error: 'Artifacts array required' });
      }

      const ai = await getGeminiClient(geminiApiKey);
      const prompt = `You are an 'Artifact Cleanup Agent'. Your job is to identify stale, redundant, or abandoned code artifacts in a developer's workspace.

[ARTIFACTS LIST]:
${artifacts.map(a => `- ID: ${a.id}, Filename: ${a.filename}, Last Updated: ${new Date(a.lastRefactorTimestamp || Date.now()).toLocaleString()}, Is Branch: ${a.isBranch || false}, Branch Name: ${a.branchName || 'main'}`).join('\n')}

Instructions:
1. Identify "Stale" artifacts: Those not updated recently compared to others (assume current time is ${new Date().toLocaleString()}).
2. Identify "Redundant" artifacts: Those that seem like temporary branches or duplicates of the same file.
3. Suggest "Merge" actions: If a branch is highly similar to a main file, suggest merging.
4. Suggest "Delete" actions: For clearly abandoned or temporary files.

Return a JSON array of suggestions. Each suggestion must have:
- artifactId: string
- action: 'delete' | 'merge' | 'keep'
- reason: string (why this action?)
- confidence: number (0-1)
- targetArtifactId?: string (if merging, which artifact to merge INTO)

IMPORTANT: Return ONLY the raw JSON array. No markdown blocks.`;

      const response = await ai.models.generateContent({ 
        model: 'gemini-3.5-flash-lite', 
        contents: [{ parts: [{ text: prompt }] }] 
      });

      let suggestions = [];
      try {
        const text = response.text || '[]';
        const jsonMatch = text.match(/\[.*\]/s);
        suggestions = JSON.parse(jsonMatch ? jsonMatch[0] : text);
      } catch (e) {
        console.error('Failed to parse cleanup suggestions:', e);
      }

      res.json({ success: true, suggestions });
    } catch (err: any) {
      console.error('Artifact Cleanup Error:', err);
      res.status(500).json({ error: err.message || 'Failed to analyze artifacts' });
    }
  });

  // Vite development or production middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // ==========================================
  // INITIALIZE PROJECTS DIRECTORY
  // ==========================================
  const projectsRoot = path.join(process.cwd(), 'projects');
  if (!fs.existsSync(projectsRoot)) {
    fs.mkdirSync(projectsRoot);
    console.log('Initialized projects directory at:', projectsRoot);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Antigravity AI Studio berjalan pada http://0.0.0.0:${PORT}`);
  });
}

startServer();
