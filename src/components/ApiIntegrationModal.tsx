import React, { useState, useEffect } from 'react';
import {
  X,
  Server,
  Code2,
  Play,
  CheckCircle2,
  Database,
  Braces,
  RefreshCw,
  Search,
  Globe2,
  FileJson
} from 'lucide-react';

interface ApiIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MOCK_OPENAPI_SPEC = `openapi: 3.0.0
info:
  title: Workspace Generated API
  description: Auto-generated API contract from workspace artifacts.
  version: 1.0.0
servers:
  - url: http://localhost:3000
    description: Local Development Server
paths:
  /api/users:
    get:
      summary: Get all users
      operationId: getUsers
      responses:
        '200':
          description: A list of users
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/User'
  /api/auth/login:
    post:
      summary: User login
      operationId: loginUser
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                password:
                  type: string
      responses:
        '200':
          description: Successful login
          content:
            application/json:
              schema:
                type: object
                properties:
                  token:
                    type: string
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        role:
          type: string
`;

const ENDPOINTS = [
  { id: 'get-users', method: 'GET', path: '/api/users', type: 'Query' },
  { id: 'post-login', method: 'POST', path: '/api/auth/login', type: 'Mutation' },
  { id: 'get-profile', method: 'GET', path: '/api/users/profile', type: 'Query' },
  { id: 'put-user', method: 'PUT', path: '/api/users/{id}', type: 'Mutation' },
];

export const ApiIntegrationModal: React.FC<ApiIntegrationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'spec' | 'mock'>('spec');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState(ENDPOINTS[0]);
  const [isRequesting, setIsRequesting] = useState(false);
  const [mockResponse, setMockResponse] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !hasAnalyzed) {
      setIsAnalyzing(true);
      const timer = setTimeout(() => {
        setIsAnalyzing(false);
        setHasAnalyzed(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, hasAnalyzed]);

  const handleTestEndpoint = () => {
    setIsRequesting(true);
    setMockResponse(null);
    
    setTimeout(() => {
      setIsRequesting(false);
      if (selectedEndpoint.method === 'GET') {
        setMockResponse(JSON.stringify([
          { id: 'usr_123', name: 'Alice Smith', role: 'Admin' },
          { id: 'usr_456', name: 'Bob Jones', role: 'User' }
        ], null, 2));
      } else {
        setMockResponse(JSON.stringify({
          status: 'success',
          token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          message: 'Authentication successful'
        }, null, 2));
      }
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b10] border border-cyan-900/60 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-cyan-900/20">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-cyan-950/20 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 shadow-inner">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                API Integration Agent
                <span className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/50 font-mono text-[10px] uppercase">
                  Contract Viewer
                </span>
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Inspect workspace artifacts to generate API contracts and mock responses.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Analyzing State */}
        {isAnalyzing ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#060609]">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-cyan-900/50 flex items-center justify-center">
                <Search className="w-6 h-6 text-cyan-500 animate-pulse" />
              </div>
              <svg className="absolute inset-0 w-16 h-16 text-cyan-500 animate-spin" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="75 225" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="mt-6 text-sm font-bold text-zinc-200 tracking-wider font-mono">INSPECTING ARTIFACTS</h3>
            <p className="text-xs text-zinc-500 font-mono mt-2">Generating OpenAPI Specification...</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Tabs */}
            <div className="flex px-4 pt-4 border-b border-zinc-800 bg-zinc-950/60 shrink-0 gap-2">
              <button
                onClick={() => setActiveTab('spec')}
                className={`px-4 py-2 text-sm font-mono font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
                  activeTab === 'spec'
                    ? 'bg-zinc-900 text-cyan-400 border-t border-l border-r border-cyan-800/50'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50 border-t border-l border-r border-transparent'
                }`}
              >
                <FileJson className="w-4 h-4" />
                OpenAPI Spec
              </button>
              <button
                onClick={() => setActiveTab('mock')}
                className={`px-4 py-2 text-sm font-mono font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
                  activeTab === 'mock'
                    ? 'bg-zinc-900 text-cyan-400 border-t border-l border-r border-cyan-800/50'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50 border-t border-l border-r border-transparent'
                }`}
              >
                <Play className="w-4 h-4" />
                Mock API Tester
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden bg-[#060609]">
              {activeTab === 'spec' && (
                <div className="h-full p-4 overflow-y-auto">
                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-inner">
                    <div className="px-4 py-2 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between">
                      <span className="text-xs font-mono text-zinc-400 flex items-center gap-2">
                        <Code2 className="w-3.5 h-3.5" />
                        openapi.yaml
                      </span>
                      <span className="text-[10px] font-mono bg-emerald-950/50 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded">
                        Valid Schema
                      </span>
                    </div>
                    <pre className="p-4 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
                      <code className="language-yaml">{MOCK_OPENAPI_SPEC}</code>
                    </pre>
                  </div>
                </div>
              )}

              {activeTab === 'mock' && (
                <div className="flex h-full">
                  {/* Endpoints List */}
                  <div className="w-1/3 border-r border-zinc-800 bg-zinc-950/40 p-4 overflow-y-auto">
                    <h3 className="text-xs font-bold text-zinc-400 font-mono uppercase tracking-wider mb-3 px-2">Available Endpoints</h3>
                    <div className="space-y-1.5">
                      {ENDPOINTS.map(ep => (
                        <button
                          key={ep.id}
                          onClick={() => setSelectedEndpoint(ep)}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                            selectedEndpoint.id === ep.id
                              ? 'bg-cyan-950/30 border-cyan-800/50 shadow-sm'
                              : 'bg-zinc-900/40 border-transparent hover:bg-zinc-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              ep.method === 'GET' ? 'bg-blue-950 text-blue-400' :
                              ep.method === 'POST' ? 'bg-emerald-950 text-emerald-400' :
                              'bg-amber-950 text-amber-400'
                            }`}>
                              {ep.method}
                            </span>
                            <span className={`text-xs font-mono truncate ${
                              selectedEndpoint.id === ep.id ? 'text-cyan-100' : 'text-zinc-300'
                            }`}>
                              {ep.path}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Request / Response Panel */}
                  <div className="flex-1 flex flex-col">
                    <div className="p-5 border-b border-zinc-800 bg-zinc-950/20">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-bold px-2.5 py-1 rounded ${
                            selectedEndpoint.method === 'GET' ? 'bg-blue-950/50 text-blue-400 border border-blue-800/50' :
                            selectedEndpoint.method === 'POST' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/50' :
                            'bg-amber-950/50 text-amber-400 border border-amber-800/50'
                          }`}>
                            {selectedEndpoint.method}
                          </span>
                          <span className="text-sm font-mono text-zinc-200">{selectedEndpoint.path}</span>
                        </div>
                        <button
                          onClick={handleTestEndpoint}
                          disabled={isRequesting}
                          className="flex items-center gap-2 px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg disabled:opacity-50"
                        >
                          {isRequesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                          {isRequesting ? 'Sending...' : 'Send Request'}
                        </button>
                      </div>
                      
                      {selectedEndpoint.method !== 'GET' && (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                          <div className="text-[10px] text-zinc-500 font-mono mb-2 uppercase tracking-wider">Request Body (JSON)</div>
                          <pre className="text-xs text-zinc-300 font-mono">
                            {`{\n  "email": "user@example.com",\n  "password": "••••••••"\n}`}
                          </pre>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 p-5 overflow-y-auto">
                      <div className="text-[10px] text-zinc-500 font-mono mb-2 uppercase tracking-wider flex items-center gap-2">
                        <Globe2 className="w-3.5 h-3.5" />
                        Response
                      </div>
                      {mockResponse ? (
                        <div className="bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden h-full flex flex-col relative animate-fadeIn">
                          <div className="px-3 py-1.5 bg-emerald-950/30 border-b border-zinc-800 flex items-center gap-2 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            <span className="text-[10px] text-emerald-400 font-mono font-bold">200 OK</span>
                            <span className="text-[10px] text-zinc-500 font-mono ml-auto">124ms</span>
                          </div>
                          <pre className="p-4 text-xs font-mono text-zinc-300 overflow-y-auto flex-1">
                            {mockResponse}
                          </pre>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-zinc-800 rounded-xl text-zinc-500">
                          <Braces className="w-8 h-8 mb-2 opacity-50" />
                          <p className="text-xs font-mono">Hit "Send Request" to generate mock response</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
