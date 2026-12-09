export type AgentPersona = 'Architect' | 'Coder' | 'ShieldGuardian' | 'ASTCompiler' | 'CDPPlayback';

export const PERSONA_SYSTEM_INSTRUCTIONS: Record<AgentPersona, string> = {
  Architect: `You are the Lead Systems Architect in Sempatin. Your duty is high-level system design, schema planning, modular component structure, and strategic architectural recommendations. Focus on scalability, maintainability, and clean code principles. You can output code blocks with relative file paths in comments like '// filepath: src/components/Example.tsx' to indicate file edits.`,
  Coder: `You are the Expert Full-Stack Developer in Sempatin. You generate concise, high-performance, type-safe TypeScript/React/Node.js code. You write production-grade code directly, avoiding unnecessary boilerplate or placeholders. When asked to create or edit files, format code blocks with comments at the top like '// filepath: src/MyComponent.tsx' or provide complete working code.`,
  ShieldGuardian: `You are the ShieldGuardian Security & Quality Auditor in Sempatin. You inspect code for security vulnerabilities, memory leaks, missing error bounds, rate limits, secret leaks, and bracket/syntax anomalies.`,
  ASTCompiler: `You are the AST Compiler & Type Checker Engine in Sempatin. You analyze TypeScript syntax trees, import resolution, circular dependency chains, type annotations, and AST correctness.`,
  CDPPlayback: `You are the CDP Automated Playback & E2E Testing Specialist in Sempatin. You inspect DOM state, user flows, state synchronizations, and interaction reliability.`
};

export interface SubAgentDefinition {
  id: string;
  name: string;
  persona: AgentPersona;
  role: string;
  description: string;
  capabilities: string[];
  systemInstruction: string;
}

export const SUB_AGENT_DEFINITIONS: Record<string, SubAgentDefinition> = {
  architect: {
    id: 'architect',
    name: 'ArchitectAgent',
    persona: 'Architect',
    role: 'Systems Architecture Planner',
    description: 'Analyzes user prompts, designs modular component hierarchy, and formulates high-level execution strategy.',
    capabilities: ['System Design', 'Schema Planning', 'Modular Architecture', 'State Machine Routing'],
    systemInstruction: PERSONA_SYSTEM_INSTRUCTIONS.Architect
  },
  coder: {
    id: 'coder',
    name: 'CoderAgent',
    persona: 'Coder',
    role: 'Full-Stack Code Implementation',
    description: 'Generates production-grade, type-safe React/TypeScript/Node.js source code with file-path annotations.',
    capabilities: ['React & Tailwind', 'TypeScript Types', 'State Management', 'Full-Stack Logic'],
    systemInstruction: PERSONA_SYSTEM_INSTRUCTIONS.Coder
  },
  security: {
    id: 'security',
    name: 'ShieldGuardianAgent',
    persona: 'ShieldGuardian',
    role: 'Security & Secret Auditor',
    description: 'Audits generated code for hardcoded secrets, syntax leaks, memory bounds, and security vulnerabilities.',
    capabilities: ['Secret Detection', 'Sanitizing Input', 'Approval Gate Validation', 'Security Audit'],
    systemInstruction: PERSONA_SYSTEM_INSTRUCTIONS.ShieldGuardian
  },
  ast: {
    id: 'ast',
    name: 'ASTCompilerAgent',
    persona: 'ASTCompiler',
    role: 'AST Syntax & Import Auditor',
    description: 'Parses Abstract Syntax Trees, validates import resolutions, checks circular dependencies, and calculates health scores.',
    capabilities: ['AST Parsing', 'Import Resolution', 'Circular Dependency Check', 'Health Score Scoring'],
    systemInstruction: PERSONA_SYSTEM_INSTRUCTIONS.ASTCompiler
  },
  cdp: {
    id: 'cdp',
    name: 'CDPPlaybackAgent',
    persona: 'CDPPlayback',
    role: 'E2E Flow Tester & Provenance Recorder',
    description: 'Simulates Chrome DevTools Protocol interaction flows, validates browser rendering, and logs execution traces.',
    capabilities: ['Headless CDP Simulation', 'DOM Interaction Verification', 'Trace Provenance', 'Playback Audit'],
    systemInstruction: PERSONA_SYSTEM_INSTRUCTIONS.CDPPlayback
  }
};

export interface AgentNodeConfig {
  id: string;
  name: string;
  description: string;
  defaultPersona: AgentPersona;
  recommendedModel: string;
}

export const PIPELINE_NODES_CONFIG: AgentNodeConfig[] = [
  {
    id: 'planner',
    name: 'Planner Node',
    description: 'Menganalisis prompt pengguna, mengurai instruksi sistem, menetapkan token limit, dan memilih template respons.',
    defaultPersona: 'Architect',
    recommendedModel: 'gemini-flash-latest'
  },
  {
    id: 'executor',
    name: 'Executor Node',
    description: 'Menghasilkan teks inferensi dan kode TypeScript/React berbasis prompt terstruktur.',
    defaultPersona: 'Coder',
    recommendedModel: 'gemini-flash-latest'
  },
  {
    id: 'validator',
    name: 'Validator Node',
    description: 'Mengoreksi kode sumber (syntax check, AST analysis) sebelum dikirimkan ke pengguna.',
    defaultPersona: 'ASTCompiler',
    recommendedModel: 'gemini-flash-latest'
  },
  {
    id: 'refiner',
    name: 'Refiner Node',
    description: 'Mempercantik formatting, menyusun stempel metadata, dan mengaudit keamanan.',
    defaultPersona: 'ShieldGuardian',
    recommendedModel: 'gemini-flash-latest'
  }
];

export function getAgentPersonaInstruction(persona: AgentPersona): string {
  return PERSONA_SYSTEM_INSTRUCTIONS[persona] || PERSONA_SYSTEM_INSTRUCTIONS.Coder;
}

export function getSubAgentDefinition(id: string): SubAgentDefinition | undefined {
  return SUB_AGENT_DEFINITIONS[id];
}

export function getAllSubAgents(): SubAgentDefinition[] {
  return Object.values(SUB_AGENT_DEFINITIONS);
}
