import { ChatMessage, CodeArtifact, AISuggestionItem, AgenticSprintPlan, TaskPriority } from '../types';

export type { AISuggestionItem, AgenticSprintPlan };

/**
 * Intelligent client-side heuristic engine that dynamically analyzes the last 5 messages
 * to extract component names, functions, endpoints, and architectural concepts.
 * Used when network / API is unavailable or as instant optimistic suggestions.
 */
export function generateContextualFallbackSuggestions(messages: ChatMessage[]): AISuggestionItem[] {
  if (!messages || messages.length === 0) {
    return [
      {
        id: 'sug_init_1',
        label: 'Scaffold project architecture',
        prompt: 'Design a modular, scalable project structure with TypeScript and state management.',
        category: 'architecture',
        iconType: 'architecture',
        priority: 'high',
        assignedRole: 'architect',
        reasoning: 'Proyek baru dimulai. Membutuhkan fondasi struktur modular.',
        estimatedEffort: 'standard',
      },
      {
        id: 'sug_init_2',
        label: 'Create interactive UI component',
        prompt: 'Build a responsive, modern React component using Tailwind CSS with clean state transitions.',
        category: 'feature',
        iconType: 'feature',
        priority: 'medium',
        assignedRole: 'frontend',
        reasoning: 'Membangun antarmuka utama dengan interaksi reaktif.',
        estimatedEffort: 'quick_fix',
      },
      {
        id: 'sug_init_3',
        label: 'Setup testing & quality suite',
        prompt: 'Configure Vitest and React Testing Library suites for unit and integration testing.',
        category: 'testing',
        iconType: 'testing',
        priority: 'medium',
        assignedRole: 'qa',
        reasoning: 'Menjamin kualitas kode awal sebelum ekspansi fitur.',
        estimatedEffort: 'standard',
      }
    ];
  }

  const last5 = messages.slice(-5);
  const combinedText = last5.map(m => m.content).join('\n');

  // Extract component names (e.g., const ComponentName = ..., function UserProfile(...), export default class/function)
  const componentMatches = combinedText.match(/(?:function|const|class|interface|type)\s+([A-Z][a-zA-Z0-9]+)/g);
  const detectedComponents = componentMatches
    ? Array.from(new Set(componentMatches.map(m => m.replace(/^(?:function|const|class|interface|type)\s+/, '')))).filter(c => !['React', 'FC', 'Props', 'State', 'String', 'Number', 'Boolean', 'Array'].includes(c))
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
    : 'komponen ini';

  const secondarySubject = detectedComponents[1] || detectedFiles[1] || 'state & logic flow';
  const targetFile = detectedFiles[0] || (detectedComponents[0] ? `src/components/${detectedComponents[0]}.tsx` : undefined);

  const hasCode = combinedText.includes('```');
  const mentionsAuth = /auth|login|jwt|token|session|user/i.test(combinedText);
  const mentionsDatabase = /sql|database|query|table|prisma|drizzle|firebase|firestore/i.test(combinedText);
  const mentionsUI = /css|tailwind|style|layout|modal|button|card|grid|flex/i.test(combinedText);
  const mentionsError = /error|bug|issue|exception|fail|crash|warning/i.test(combinedText);
  const mentionsPerformance = /performance|slow|latency|speed|memo|cache|debounce/i.test(combinedText);

  const suggestions: AISuggestionItem[] = [];

  // Suggestion 1: Architecture & System Impact
  if (mentionsDatabase || mentionsAuth) {
    suggestions.push({
      id: 'sug_arch',
      label: `Audit arsitektur & isolasi data ${mainSubject}`,
      prompt: `Lakukan analisis arsitektur dan implikasi keamanan pada ${mainSubject}, khususnya terkait isolasi data pengguna, auth state, dan handling offline.`,
      category: 'architecture',
      iconType: 'architecture',
      priority: 'high',
      assignedRole: 'architect',
      targetArtifact: targetFile,
      reasoning: `Terdeteksi pembahasan otentikasi / database pada percakapan terbaru.`,
      estimatedEffort: 'standard',
    });
  } else if (mentionsPerformance) {
    suggestions.push({
      id: 'sug_opt',
      label: `Optimasi performa & re-render ${mainSubject}`,
      prompt: `Analisis bottleneck latensi dan render siklus pada ${mainSubject}, terapkan memoization (useMemo/useCallback) dan lazy-loading.`,
      category: 'optimization',
      iconType: 'optimization',
      priority: 'high',
      assignedRole: 'frontend',
      targetArtifact: targetFile,
      reasoning: `Terdeteksi indikasi latensi atau komputasi berulang dalam riwayat pesan.`,
      estimatedEffort: 'quick_fix',
    });
  } else {
    suggestions.push({
      id: 'sug_arch',
      label: `Evaluasi dampak arsitektur ${mainSubject}`,
      prompt: `Tinjau dampak arsitektural dari perubahan terakhir pada ${mainSubject}, berikan saran modularitas dan decoupled design.`,
      category: 'architecture',
      iconType: 'architecture',
      priority: 'medium',
      assignedRole: 'architect',
      targetArtifact: targetFile,
      reasoning: `Menganalisis kohesi dan decoupling kode setelah pembaruan aktif.`,
      estimatedEffort: 'standard',
    });
  }

  // Suggestion 2: Test Suite Generation & Quality
  if (hasCode || detectedComponents.length > 0) {
    suggestions.push({
      id: 'sug_test',
      label: `Generate test suite untuk ${mainSubject}`,
      prompt: `Buat unit test komprehensif menggunakan Vitest dan React Testing Library untuk ${mainSubject}, menguji kasus normal dan edge-cases.`,
      category: 'testing',
      iconType: 'testing',
      priority: 'high',
      assignedRole: 'qa',
      targetArtifact: targetFile,
      reasoning: `Komponen ${mainSubject} telah didefinisikan namun membutuhkan test coverage.`,
      estimatedEffort: 'standard',
    });
  } else if (mentionsError) {
    suggestions.push({
      id: 'sug_debug',
      label: `Mitigasi edge cases & error handling`,
      prompt: `Terapkan error boundary, graceful exception recovery, dan visual fallback untuk ${mainSubject}.`,
      category: 'security',
      iconType: 'security',
      priority: 'critical',
      assignedRole: 'backend',
      targetArtifact: targetFile,
      reasoning: `Terdeteksi pesan error atau potensi kegagalan runtime pada riwayat pesan.`,
      estimatedEffort: 'quick_fix',
    });
  } else {
    suggestions.push({
      id: 'sug_test',
      label: `Buat automated test assertions`,
      prompt: `Buat skenario test assertion dan validasi type safety untuk ${mainSubject}.`,
      category: 'testing',
      iconType: 'testing',
      priority: 'medium',
      assignedRole: 'qa',
      targetArtifact: targetFile,
      reasoning: `Menyiapkan otomasi uji untuk menjamin regresi nol.`,
      estimatedEffort: 'quick_fix',
    });
  }

  // Suggestion 3: Feature Enhancement / Hardening
  if (mentionsUI) {
    suggestions.push({
      id: 'sug_ui',
      label: `Tingkatkan responsivitas & A11Y ${mainSubject}`,
      prompt: `Lengkapi ${mainSubject} dengan styling responsive mobile/tablet/desktop, ARIA accessibility label, dan keyboard navigation.`,
      category: 'refactor',
      iconType: 'refactor',
      priority: 'medium',
      assignedRole: 'frontend',
      targetArtifact: targetFile,
      reasoning: `Memastikan kepatuhan WCAG dan pengalaman multi-device yang mulus.`,
      estimatedEffort: 'quick_fix',
    });
  } else if (mentionsAuth || mentionsDatabase) {
    suggestions.push({
      id: 'sug_sec',
      label: `Perketat validasi & keamanan ${mainSubject}`,
      prompt: `Tambahkan sanitasi input ketat, schema validation Zod/TypeScript, dan rate-limiting guard pada ${mainSubject}.`,
      category: 'security',
      iconType: 'security',
      priority: 'high',
      assignedRole: 'security',
      targetArtifact: targetFile,
      reasoning: `Cegah kerentanan payload injeksi atau bypass autentikasi.`,
      estimatedEffort: 'standard',
    });
  } else {
    suggestions.push({
      id: 'sug_refactor',
      label: `Refactor ${secondarySubject} ke Clean Code`,
      prompt: `Refactor ${mainSubject} dengan abstraksi kustom hooks, strict type definitions, dan pemisahan presentational vs container logic.`,
      category: 'refactor',
      iconType: 'refactor',
      priority: 'medium',
      assignedRole: 'frontend',
      targetArtifact: targetFile,
      reasoning: `Peningkatan readability dan kemudahan pemeliharaan jangka panjang.`,
      estimatedEffort: 'standard',
    });
  }

  return suggestions.slice(0, 3);
}

/**
 * Fetch 3 AI-generated next step suggestions from the server
 */
export async function fetchAISuggestions(
  messages: ChatMessage[],
  artifacts?: CodeArtifact[],
  geminiApiKey?: string
): Promise<AISuggestionItem[]> {
  try {
    const recent5 = messages.length > 0 ? messages.slice(-5) : [{ role: 'user', content: 'Halo, saya ingin membuat aplikasi web modern.' }];

    const response = await fetch('/api/suggest-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: recent5,
        artifacts: artifacts || [],
        geminiApiKey
      })
    });

    if (!response.ok) {
      return generateContextualFallbackSuggestions(messages);
    }

    const data = await response.json();
    if (data.success && Array.isArray(data.suggestions) && data.suggestions.length > 0) {
      // Normalize into AISuggestionItem array of exactly 3 items
      const items: AISuggestionItem[] = data.suggestions.map((sug: any, idx: number) => {
        if (typeof sug === 'string') {
          let category: AISuggestionItem['category'] = 'feature';
          let iconType = 'feature';
          const lower = sug.toLowerCase();

          if (lower.includes('architect') || lower.includes('struktur') || lower.includes('pattern') || lower.includes('desain')) {
            category = 'architecture';
            iconType = 'architecture';
          } else if (lower.includes('test') || lower.includes('uji') || lower.includes('vitest') || lower.includes('jest') || lower.includes('assert')) {
            category = 'testing';
            iconType = 'testing';
          } else if (lower.includes('refactor') || lower.includes('optim') || lower.includes('bersihkan') || lower.includes('type')) {
            category = 'refactor';
            iconType = 'refactor';
          } else if (lower.includes('secur') || lower.includes('validasi') || lower.includes('aman') || lower.includes('auth')) {
            category = 'security';
            iconType = 'security';
          }

          return {
            id: `sug_${idx}_${Date.now()}`,
            label: sug,
            prompt: sug,
            category,
            iconType,
            priority: 'medium',
            assignedRole: 'frontend',
            reasoning: 'Disarankan berdasarkan analisis isi pesan aktif.',
            estimatedEffort: 'standard'
          };
        } else if (typeof sug === 'object' && sug !== null) {
          return {
            id: sug.id || `sug_${idx}_${Date.now()}`,
            label: sug.label || sug.title || sug.prompt || 'Next Step',
            prompt: sug.prompt || sug.label || sug.title || '',
            category: sug.category || 'feature',
            iconType: sug.iconType || sug.category || 'feature',
            priority: (sug.priority as TaskPriority) || 'medium',
            assignedRole: sug.assignedRole || 'frontend',
            targetArtifact: sug.targetArtifact || undefined,
            reasoning: sug.reasoning || 'Dianalisis secara agentic dari percakapan.',
            estimatedEffort: sug.estimatedEffort || 'standard'
          };
        }
        return {
          id: `sug_${idx}`,
          label: String(sug),
          prompt: String(sug),
          category: 'feature',
          priority: 'medium',
          assignedRole: 'frontend'
        };
      });

      return items.slice(0, 3);
    }

    return generateContextualFallbackSuggestions(messages);
  } catch (err) {
    return generateContextualFallbackSuggestions(messages);
  }
}

/**
 * Generate a complete Agentic Sprint / Milestone Plan with sub-tasks derived from the conversation
 */
export async function generateAgenticSprintPlan(
  messages: ChatMessage[],
  geminiApiKey?: string,
  artifacts: CodeArtifact[] = []
): Promise<AgenticSprintPlan> {
  try {
    const response = await fetch('/api/ai/generate-sprint-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages.slice(-10),
        geminiApiKey,
        artifactsCount: artifacts.length,
        artifactFilenames: artifacts.map(a => a.filename)
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.plan) {
        return data.plan;
      }
    }
  } catch (e) {
    console.warn('[AI Suggestion Engine] Sprint Plan API fallback:', e);
  }

  // Robust Heuristic Fallback for Sprint Planning
  const quickSuggestions = generateContextualFallbackSuggestions(messages);
  const detectedArtifact = artifacts[0]?.filename || 'src/App.tsx';

  return {
    milestoneTitle: `Sprint: Implementasi & Stabilisasi ${detectedArtifact.split('/').pop() || 'Fitur'}`,
    milestoneDescription: `Rencana kerja terstruktur yang dirumuskan secara agentic berdasarkan konteks percakapan dan artifact aktif.`,
    rationale: `Berdasarkan percakapan terakhir, proyek memerlukan penguatan arsitektur, implementasi pengujian, dan hardening keamanan.`,
    subTasks: quickSuggestions.map((s, idx) => ({
      title: s.label,
      description: s.prompt,
      priority: (s.priority as TaskPriority) || (idx === 0 ? 'high' : 'medium'),
      assignedRole: s.assignedRole || (idx === 0 ? 'architect' : idx === 1 ? 'qa' : 'frontend'),
      targetArtifactFilename: s.targetArtifact || detectedArtifact,
      promptToExecute: s.prompt
    }))
  };
}
