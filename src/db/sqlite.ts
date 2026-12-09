import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'antigravity.sqlite');

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    try {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
      // Run a quick integrity test query to proactively catch "database disk image is malformed"
      db.exec("SELECT name FROM sqlite_master LIMIT 1;");
    } catch (dbErr) {
      console.error('Error loading SQLite database file. It might be malformed:', dbErr);
      const backupPath = `${DB_PATH}.malformed.${Date.now()}`;
      try {
        fs.renameSync(DB_PATH, backupPath);
        console.log(`Renamed malformed database to ${backupPath}`);
      } catch (renameErr) {
        console.error('Failed to rename malformed database:', renameErr);
      }
      db = new SQL.Database();
      persistDb();
    }
  } else {
    db = new SQL.Database();
    persistDb();
  }

  // Initialize schema
  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      system_prompt TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      pinned INTEGER DEFAULT 0,
      folder_id TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      provider TEXT,
      model TEXT,
      thinking_process TEXT,
      grounding_urls TEXT,
      image_attachment TEXT,
      status TEXT,
      reaction TEXT,
      bookmarked INTEGER DEFAULT 0,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collab_sessions (
      token TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      session_data TEXT NOT NULL,
      host_id TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflow_snapshots (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      label TEXT NOT NULL,
      prompt TEXT,
      nodes TEXT NOT NULL,
      logs TEXT NOT NULL,
      current_node_idx INTEGER DEFAULT -1,
      is_step_mode INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mcp_tools (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      schema TEXT NOT NULL,
      category TEXT,
      enabled INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS mcp_docs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT NOT NULL,
      content TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mcp_apis (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      method TEXT NOT NULL,
      description TEXT NOT NULL,
      response_mock TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automated_recordings (
      id TEXT PRIMARY KEY,
      session_id TEXT,
      timestamp TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      steps_json TEXT NOT NULL,
      frames_json TEXT NOT NULL,
      status TEXT DEFAULT 'success'
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password TEXT NOT NULL,
      photo_url TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  // Seed default manager user if users table is empty
  try {
    const userCheck = db.exec(`SELECT COUNT(*) FROM users`);
    if (userCheck.length && userCheck[0].values[0][0] === 0) {
      db.run(`
        INSERT INTO users (id, email, display_name, password, photo_url, created_at)
        VALUES ('user_manager', 'manager@sempatin.ai', 'System Manager', 'kuncipintu', null, ?)
      `, [Date.now()]);
    }
  } catch (uErr) {
    console.error('Failed to seed default user:', uErr);
  }

  // Seed default MCP items if they are empty
  try {
    const toolsCheck = db.exec(`SELECT COUNT(*) FROM mcp_tools`);
    if (toolsCheck.length && toolsCheck[0].values[0][0] === 0) {
      db.run(`
        INSERT INTO mcp_tools (id, name, description, schema, category, enabled) VALUES
        ('tool_weather', 'weather_fetcher', 'Mengambil prakiraan cuaca real-time untuk koordinat lokasi geografis tertentu.', '{"location": "string", "unit": "celsius|fahrenheit"}', 'Utility', 1),
        ('tool_db_clean', 'database_cleaner', 'Membersihkan entri log yang sudah kedaluwarsa atau entri terfragmentasi di database.', '{"older_than_days": "number", "dry_run": "boolean"}', 'Database', 1),
        ('tool_git_commit', 'git_auto_commit', 'Membuat commit git otomatis dengan pesan yang diproduksi AI berdasarkan modifikasi workspace.', '{"target_files": "array", "author": "string"}', 'System API', 1),
        ('tool_sys_stats', 'system_stats_fetcher', 'Mengambil log statistik server backend, penggunaan memori CPU, dan sisa disk workspace.', '{"verbose": "boolean"}', 'System API', 1)
      `);
    }

    const docsCheck = db.exec(`SELECT COUNT(*) FROM mcp_docs`);
    if (docsCheck.length && docsCheck[0].values[0][0] === 0) {
      db.run(`
        INSERT INTO mcp_docs (id, title, url, description, content) VALUES
        ('doc_langgraph', 'LangGraph JS API Reference', 'https://langchain-ai.github.io/langgraphjs/', 'Dokumentasi orkestrasi model agen LangGraph JS.', '# LangGraph JS\n\nLangGraph adalah pustaka untuk membangun aplikasi stateful, multi-agent dengan LLMs.\n\n## Konsep Utama\n- **StateGraph**: Menentukan alur transisi state.\n- **Nodes**: Fungsi eksekutor yang menerima state dan mengembalikan state baru.\n- **Edges**: Mengarahkan node satu ke node lainnya.\n- **Conditional Edges**: Percabangan kondisional berdasarkan output fungsi.'),
        ('doc_sqlite', 'SQLite CLI and Commands Guide', 'https://www.sqlite.org/cli.html', 'Referensi perintah dasar SQLite dan sintaksis manajemen query.', '# SQLite CLI\n\nPanduan CLI SQLite untuk manajemen data lokal secara instan.\n\n- \`.tables\`: List semua tabel.\n- \`.schema TABLE\`: Tampilkan query pembuatan tabel.\n- \`.mode column\`: Format tampilan kolom.'),
        ('doc_tailwind', 'Tailwind CSS v4.0 Specification', 'https://tailwindcss.com/docs', 'Aturan style utilitas, spacing, dan layout desain responsif.', '# Tailwind CSS v4.0\n\nAturan desain modern menggunakan engine compiler berkecepatan tinggi.\n\n- Gunakan @import "tailwindcss" di file CSS utama.\n- Desain mobile-first dengan prefiks \`sm:\`, \`md:\`, \`lg:\`.\n- Gunakan class warna kontras tinggi untuk aksesibilitas WCAG.')
      `);
    }

    const apisCheck = db.exec(`SELECT COUNT(*) FROM mcp_apis`);
    if (apisCheck.length && apisCheck[0].values[0][0] === 0) {
      db.run(`
        INSERT INTO mcp_apis (id, name, path, method, description, response_mock) VALUES
        ('api_workspace', 'Google Workspace Sync', '/api/mcp/system/workspace-sync', 'POST', 'Sinkronisasi event kalender dan file google drive terkini.', '{"status": "synchronized", "synced_files": 12, "last_synced": "2026-08-01T03:11:52Z"}'),
        ('api_metrics', 'Real-time Metrics Pipeline', '/api/mcp/system/metrics', 'GET', 'Mengalirkan statistik throughput server aktif.', '{"cpu_load_percent": 18.4, "ram_usage_gb": 4.12, "disk_free_gb": 82.5, "uptime_hours": 124.5}')
      `);
    }
  } catch (seedErr) {
    console.error('Failed to seed MCP tables:', seedErr);
  }

  try {
    db.run(`ALTER TABLE sessions ADD COLUMN pinned INTEGER DEFAULT 0`);
  } catch (_e) {
    // Column already exists
  }

  try {
    db.run(`ALTER TABLE sessions ADD COLUMN folder_id TEXT`);
  } catch (_e) {
    // Column already exists
  }

  try {
    db.run(`ALTER TABLE messages ADD COLUMN reaction TEXT`);
  } catch (_e) {
    // Column already exists
  }

  try {
    db.run(`ALTER TABLE messages ADD COLUMN bookmarked INTEGER DEFAULT 0`);
  } catch (_e) {
    // Column already exists
  }

  persistDb();
  console.log('SQLite Database connected and ready at:', DB_PATH);
  return db;
}

export function persistDb(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  const tempPath = `${DB_PATH}.tmp`;
  try {
    fs.writeFileSync(tempPath, buffer);
    fs.renameSync(tempPath, DB_PATH);
  } catch (err) {
    console.error('Error persisting database:', err);
  }
}

// Session Helpers
export async function getAllSessions() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM sessions ORDER BY updated_at DESC`);
  if (!res.length) return [];

  const columns = res[0].columns;
  const rows = res[0].values;

  const sessions = rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });

    // Get messages for each session
    const msgRes = database.exec(
      `SELECT * FROM messages WHERE session_id = '${obj.id}' ORDER BY timestamp ASC`
    );
    let messages: any[] = [];
    if (msgRes.length) {
      const msgCols = msgRes[0].columns;
      messages = msgRes[0].values.map((mRow) => {
        const mObj: any = {};
        msgCols.forEach((col, idx) => {
          mObj[col] = mRow[idx];
        });
        return {
          id: mObj.id,
          role: mObj.role,
          content: mObj.content,
          timestamp: mObj.timestamp,
          provider: mObj.provider,
          model: mObj.model,
          thinkingProcess: mObj.thinking_process ? JSON.parse(mObj.thinking_process) : undefined,
          groundingUrls: mObj.grounding_urls ? JSON.parse(mObj.grounding_urls) : undefined,
          imageAttachment: mObj.image_attachment,
          status: mObj.status,
          reaction: mObj.reaction || null,
          bookmarked: mObj.bookmarked === 1,
        };
      });
    }

    return {
      id: obj.id,
      title: obj.title,
      provider: obj.provider,
      model: obj.model,
      systemPrompt: obj.system_prompt || '',
      createdAt: obj.created_at,
      updatedAt: obj.updated_at,
      pinned: obj.pinned === 1,
      folderId: obj.folder_id || null,
      messages,
    };
  });

  return sessions;
}

export async function saveSession(session: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO sessions (id, title, provider, model, system_prompt, created_at, updated_at, pinned, folder_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    session.id,
    session.title,
    session.provider,
    session.model,
    session.systemPrompt || '',
    session.createdAt,
    session.updatedAt,
    session.pinned ? 1 : 0,
    session.folderId || null,
  ]);
  stmt.free();

  // Save messages
  if (Array.isArray(session.messages)) {
    for (const m of session.messages) {
      const msgStmt = database.prepare(`
        INSERT OR REPLACE INTO messages (id, session_id, role, content, timestamp, provider, model, thinking_process, grounding_urls, image_attachment, status, reaction, bookmarked)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      msgStmt.run([
        m.id,
        session.id,
        m.role,
        m.content,
        m.timestamp,
        m.provider || session.provider,
        m.model || session.model,
        m.thinkingProcess ? JSON.stringify(m.thinkingProcess) : null,
        m.groundingUrls ? JSON.stringify(m.groundingUrls) : null,
        m.imageAttachment || null,
        m.status || 'done',
        m.reaction || null,
        m.bookmarked ? 1 : 0,
      ]);
      msgStmt.free();
    }
  }

  persistDb();
}

export async function deleteSession(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM messages WHERE session_id = '${id}'`);
  database.run(`DELETE FROM sessions WHERE id = '${id}'`);
  persistDb();
}

export async function getSetting(key: string) {
  const database = await getDb();
  const res = database.exec(`SELECT value FROM settings WHERE key = '${key}'`);
  if (res.length && res[0].values.length) {
    return res[0].values[0][0];
  }
  return null;
}

export async function setSetting(key: string, value: string) {
  const database = await getDb();
  const stmt = database.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
  stmt.run([key, value]);
  stmt.free();
  persistDb();
}

// Snapshot Helpers
export async function getAllSnapshots() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM workflow_snapshots ORDER BY timestamp DESC`);
  if (!res.length) return [];

  const columns = res[0].columns;
  const rows = res[0].values;

  return rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });

    return {
      id: obj.id,
      timestamp: obj.timestamp,
      label: obj.label,
      prompt: obj.prompt || '',
      nodes: JSON.parse(obj.nodes),
      logs: JSON.parse(obj.logs),
      currentNodeIdx: obj.current_node_idx !== undefined ? Number(obj.current_node_idx) : -1,
      isStepMode: obj.is_step_mode === 1,
    };
  });
}

export async function saveSnapshot(snapshot: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO workflow_snapshots (id, timestamp, label, prompt, nodes, logs, current_node_idx, is_step_mode)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    snapshot.id,
    snapshot.timestamp,
    snapshot.label,
    snapshot.prompt || '',
    JSON.stringify(snapshot.nodes),
    JSON.stringify(snapshot.logs),
    snapshot.currentNodeIdx !== undefined ? snapshot.currentNodeIdx : -1,
    snapshot.isStepMode ? 1 : 0,
  ]);
  stmt.free();
  persistDb();
}

export async function deleteSnapshot(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM workflow_snapshots WHERE id = '${id}'`);
  persistDb();
}

// MCP Tools Helpers
export async function getAllMcpTools() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM mcp_tools`);
  if (!res.length) return [];
  const columns = res[0].columns;
  const rows = res[0].values;
  return rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return {
      id: obj.id,
      name: obj.name,
      description: obj.description,
      schema: obj.schema,
      category: obj.category,
      enabled: obj.enabled === 1,
    };
  });
}

export async function saveMcpTool(tool: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO mcp_tools (id, name, description, schema, category, enabled)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    tool.id,
    tool.name,
    tool.description,
    tool.schema,
    tool.category || 'Utility',
    tool.enabled ? 1 : 0,
  ]);
  stmt.free();
  persistDb();
}

export async function deleteMcpTool(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM mcp_tools WHERE id = '${id}'`);
  persistDb();
}

// MCP Docs Helpers
export async function getAllMcpDocs() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM mcp_docs`);
  if (!res.length) return [];
  const columns = res[0].columns;
  const rows = res[0].values;
  return rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return {
      id: obj.id,
      title: obj.title,
      url: obj.url,
      description: obj.description,
      content: obj.content,
    };
  });
}

export async function saveMcpDoc(doc: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO mcp_docs (id, title, url, description, content)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run([
    doc.id,
    doc.title,
    doc.url,
    doc.description,
    doc.content,
  ]);
  stmt.free();
  persistDb();
}

export async function deleteMcpDoc(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM mcp_docs WHERE id = '${id}'`);
  persistDb();
}

// MCP APIs Helpers
export async function getAllMcpApis() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM mcp_apis`);
  if (!res.length) return [];
  const columns = res[0].columns;
  const rows = res[0].values;
  return rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return {
      id: obj.id,
      name: obj.name,
      path: obj.path,
      method: obj.method,
      description: obj.description,
      response_mock: obj.response_mock,
    };
  });
}

export async function saveMcpApi(api: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO mcp_apis (id, name, path, method, description, response_mock)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    api.id,
    api.name,
    api.path,
    api.method,
    api.description,
    api.response_mock,
  ]);
  stmt.free();
  persistDb();
}

export async function deleteMcpApi(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM mcp_apis WHERE id = '${id}'`);
  persistDb();
}

// Screen Recordings Helpers
export async function getAllRecordings() {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM automated_recordings ORDER BY timestamp DESC`);
  if (!res.length) return [];
  const columns = res[0].columns;
  const rows = res[0].values;
  return rows.map((row) => {
    const obj: any = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return {
      id: obj.id,
      session_id: obj.session_id,
      timestamp: obj.timestamp,
      duration_ms: obj.duration_ms,
      steps_json: obj.steps_json,
      frames_json: obj.frames_json,
      status: obj.status,
    };
  });
}

export async function saveRecording(recording: any) {
  const database = await getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO automated_recordings (id, session_id, timestamp, duration_ms, steps_json, frames_json, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    recording.id,
    recording.session_id || null,
    recording.timestamp,
    recording.duration_ms,
    recording.steps_json,
    recording.frames_json,
    recording.status || 'success'
  ]);
  stmt.free();
  persistDb();
}

export async function deleteRecording(id: string) {
  const database = await getDb();
  database.run(`DELETE FROM automated_recordings WHERE id = '${id}'`);
  persistDb();
}

export async function mergeSessions(sessionIds: string[], newTitle: string) {
  const allSessions = await getAllSessions();
  const selectedSessions = allSessions.filter(s => sessionIds.includes(s.id));
  
  if (selectedSessions.length === 0) return null;
  
  // Extract and Sort messages
  const allMessages = selectedSessions.flatMap(s => s.messages);
  allMessages.sort((a, b) => a.timestamp - b.timestamp);
  
  // Re-index messages (generate new IDs)
  const mergedMessages = allMessages.map(m => ({
    ...m,
    id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }));
  
  // Create new session
  const newSession = {
    id: `session_${Date.now()}`,
    title: newTitle,
    provider: selectedSessions[0].provider,
    model: selectedSessions[0].model,
    systemPrompt: selectedSessions[0].systemPrompt,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: mergedMessages
  };
  
  // Save
  await saveSession(newSession);
  return newSession;
}

// User Helpers
export async function getUserByEmail(email: string) {
  const database = await getDb();
  const normalized = email.toLowerCase().trim();
  const res = database.exec(`SELECT * FROM users WHERE email = '${normalized}' OR email = '${normalized}@sempatin.ai'`);
  if (!res.length || !res[0].values.length) return null;
  const cols = res[0].columns;
  const row = res[0].values[0];
  const obj: any = {};
  cols.forEach((col, idx) => {
    obj[col] = row[idx];
  });
  return {
    id: obj.id,
    email: obj.email,
    displayName: obj.display_name,
    password: obj.password,
    photoURL: obj.photo_url,
    createdAt: obj.created_at,
  };
}

export async function getUserById(id: string) {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM users WHERE id = '${id}'`);
  if (!res.length || !res[0].values.length) return null;
  const cols = res[0].columns;
  const row = res[0].values[0];
  const obj: any = {};
  cols.forEach((col, idx) => {
    obj[col] = row[idx];
  });
  return {
    id: obj.id,
    email: obj.email,
    displayName: obj.display_name,
    password: obj.password,
    photoURL: obj.photo_url,
    createdAt: obj.created_at,
  };
}

export async function createUser(user: { id: string; email: string; displayName: string; password: string; photoURL?: string }) {
  const database = await getDb();
  const normalized = user.email.toLowerCase().trim();
  const emailFinal = normalized.includes('@') ? normalized : `${normalized}@sempatin.ai`;
  
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO users (id, email, display_name, password, photo_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    user.id,
    emailFinal,
    user.displayName,
    user.password,
    user.photoURL || null,
    Date.now(),
  ]);
  stmt.free();
  persistDb();
  return await getUserByEmail(emailFinal);
}

export async function getCollabSessionByToken(token: string) {
  const database = await getDb();
  const stmt = database.prepare(`SELECT * FROM collab_sessions WHERE token = ?`);
  stmt.bind([token]);
  let result: any = null;
  if (stmt.step()) {
    const row = stmt.getAsObject();
    result = {
      token: row.token,
      sessionId: row.session_id,
      sessionData: JSON.parse(row.session_data as string),
      hostId: row.host_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
  stmt.free();
  return result;
}

export async function saveCollabSession(data: { token: string; sessionId: string; sessionData: any; hostId?: string }) {
  const database = await getDb();
  const now = Date.now();
  const json = typeof data.sessionData === 'string' ? data.sessionData : JSON.stringify(data.sessionData);
  
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO collab_sessions (token, session_id, session_data, host_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    data.token,
    data.sessionId,
    json,
    data.hostId || 'anonymous_host',
    now,
    now
  ]);
  stmt.free();
  persistDb();
  return await getCollabSessionByToken(data.token);
}

export async function updateCollabSessionData(token: string, sessionData: any) {
  const database = await getDb();
  const now = Date.now();
  const json = typeof sessionData === 'string' ? sessionData : JSON.stringify(sessionData);

  const stmt = database.prepare(`
    UPDATE collab_sessions
    SET session_data = ?, updated_at = ?
    WHERE token = ?
  `);
  stmt.run([json, now, token]);
  stmt.free();
  persistDb();
  return await getCollabSessionByToken(token);
}

