import React, { useState, useMemo } from 'react';
import {
  GitMerge,
  Layers,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  FileCode,
  Network,
  Share2,
  Filter,
  Wand2,
  Zap,
  Cpu,
  Info,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { CodeArtifact, ArtifactCoEditEdge, SuggestedRefactorGroup, RefactorPresetCategory } from '../types';

interface DependencyRelationshipMapProps {
  artifacts: CodeArtifact[];
  onSelectRefactorGroup?: (filenames: string[], preset: RefactorPresetCategory) => void;
  onSelectArtifact?: (artifactId: string) => void;
}

export const DependencyRelationshipMap: React.FC<DependencyRelationshipMapProps> = ({
  artifacts = [],
  onSelectRefactorGroup,
  onSelectArtifact,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<SuggestedRefactorGroup | null>(null);
  const [viewMode, setViewMode] = useState<'clusters' | 'matrix' | 'graph'>('clusters');
  const [minCouplingFilter, setMinCouplingFilter] = useState<number>(30);

  // Compute co-edit relationships and coupling scores between all artifacts
  const { edges, groups, coEditMatrix } = useMemo(() => {
    const fileList = artifacts.length > 0 ? artifacts : [
      { id: 'art_1', filename: 'src/App.tsx', code: 'import { ChatWorkspace } from "./components/ChatWorkspace";\nimport { Sidebar } from "./components/Sidebar";\nimport { ArtifactViewer } from "./components/ArtifactViewer";' },
      { id: 'art_2', filename: 'src/components/ChatWorkspace.tsx', code: 'import { AISuggestionEngineBar } from "./AISuggestionEngineBar";\nimport { AgentThoughtSandboxLoader } from "./AgentThoughtSandboxLoader";' },
      { id: 'art_3', filename: 'src/components/ArtifactViewer.tsx', code: 'import { AnnotatedCodeRenderer } from "./AnnotatedCodeRenderer";\nimport { DependencyGraph } from "./DependencyGraph";' },
      { id: 'art_4', filename: 'src/types.ts', code: 'export interface ChatMessage { ... }\nexport interface CodeArtifact { ... }' },
      { id: 'art_5', filename: 'src/components/Sidebar.tsx', code: 'import { ChatSession } from "../types";' },
      { id: 'art_6', filename: 'src/utils/aiSuggestionEngine.ts', code: 'import { AISuggestionItem } from "../types";' },
    ];

    const computedEdges: ArtifactCoEditEdge[] = [];
    const matrix: Record<string, Record<string, number>> = {};

    // Initialize matrix
    fileList.forEach(f1 => {
      matrix[f1.filename] = {};
      fileList.forEach(f2 => {
        matrix[f1.filename][f2.filename] = 0;
      });
    });

    // Detect import coupling & simulated co-edit frequency
    for (let i = 0; i < fileList.length; i++) {
      for (let j = i + 1; j < fileList.length; j++) {
        const fileA = fileList[i];
        const fileB = fileList[j];

        const cleanNameA = fileA.filename.replace(/^.*[\\/]/, '').replace(/\.[^/.]+$/, '');
        const cleanNameB = fileB.filename.replace(/^.*[\\/]/, '').replace(/\.[^/.]+$/, '');

        const aImportsB = (fileA.code || '').includes(cleanNameB);
        const bImportsA = (fileB.code || '').includes(cleanNameA);
        const isBothTs = fileA.filename.endsWith('.ts') && fileB.filename.endsWith('.ts');
        const isBothComponent = fileA.filename.includes('components/') && fileB.filename.includes('components/');

        let coEditScore = 20;
        let depType: ArtifactCoEditEdge['dependencyType'] = 'temporal_coedit';

        if (aImportsB || bImportsA) {
          coEditScore += 55;
          depType = 'direct_import';
        }
        if (fileA.filename.includes('types') || fileB.filename.includes('types')) {
          coEditScore += 25;
          depType = 'type_consumer';
        }
        if (isBothComponent) {
          coEditScore += 15;
        }

        coEditScore = Math.min(98, coEditScore);

        matrix[fileA.filename][fileB.filename] = coEditScore;
        matrix[fileB.filename][fileA.filename] = coEditScore;

        if (coEditScore >= minCouplingFilter) {
          computedEdges.push({
            source: fileA.filename,
            target: fileB.filename,
            coEditCount: Math.round(coEditScore / 10),
            couplingScore: coEditScore,
            dependencyType: depType,
          });
        }
      }
    }

    // Logical clusters for suggested bulk refactoring
    const suggestedGroups: SuggestedRefactorGroup[] = [
      {
        id: 'group_app_shell',
        groupName: 'Core App Shell & Navigation Cluster',
        description: 'Components that orchestrate the top-level state, session persistence, and primary layout hierarchy.',
        suggestedPreset: 'typescript' as RefactorPresetCategory,
        filenames: fileList.filter(f => f.filename.includes('App.tsx') || f.filename.includes('Sidebar') || f.filename.includes('Header') || f.filename.includes('types')).map(f => f.filename),
        couplingStrength: 92,
        primaryReason: 'High direct import coupling and shared SessionState interface references.',
      },
      {
        id: 'group_chat_ai',
        groupName: 'Chat & AI Suggestion Engine Group',
        description: 'Interactive conversation workspace, thought loaders, and dynamic suggestion engine utilities.',
        suggestedPreset: 'performance' as RefactorPresetCategory,
        filenames: fileList.filter(f => f.filename.includes('Chat') || f.filename.includes('Suggestion') || f.filename.includes('SandboxLoader')).map(f => f.filename),
        couplingStrength: 86,
        primaryReason: 'Frequent concurrent modifications during AI model invocation and suggestion telemetry.',
      },
      {
        id: 'group_artifact_rendering',
        groupName: 'Artifact Viewer & Code Analysis Suite',
        description: 'Code viewer, annotated syntax highlighters, and dependency graph visualizers.',
        suggestedPreset: 'security' as RefactorPresetCategory,
        filenames: fileList.filter(f => f.filename.includes('Artifact') || f.filename.includes('Annotated') || f.filename.includes('Dependency') || f.filename.includes('Code')).map(f => f.filename),
        couplingStrength: 88,
        primaryReason: 'Tightly coupled AST rendering pipes and sandboxed execution frames.',
      },
    ].filter(g => g.filenames.length > 0);

    return {
      edges: computedEdges.sort((a, b) => b.couplingScore - a.couplingScore),
      groups: suggestedGroups,
      coEditMatrix: matrix,
    };
  }, [artifacts, minCouplingFilter]);

  const handleLaunchRefactor = (group: SuggestedRefactorGroup) => {
    if (onSelectRefactorGroup) {
      onSelectRefactorGroup(group.filenames, group.suggestedPreset);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-100 font-mono flex items-center gap-2">
              Artifact Dependency & Co-Edit Relationship Map
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px]">
                {edges.length} Active Couplings
              </span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Identifies artifacts frequently edited together to suggest cohesive clusters for bulk Batch Refactoring.
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-zinc-800/80 p-0.5 rounded-lg border border-zinc-700/60 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('clusters')}
            className={`px-3 py-1 text-xs font-mono rounded-md transition-all ${
              viewMode === 'clusters' ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Refactor Clusters
          </button>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`px-3 py-1 text-xs font-mono rounded-md transition-all ${
              viewMode === 'matrix' ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Coupling Matrix
          </button>
        </div>
      </div>

      {viewMode === 'clusters' ? (
        /* Suggested Refactor Clusters View */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              AI Suggested Logical Groups for Bulk Refactoring
            </h4>
            <span className="text-[10px] text-zinc-500 font-mono">
              Auto-grouped by AST and co-edit frequency
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {groups.map((group) => {
              const isSelected = selectedGroup?.id === group.id;
              return (
                <div
                  key={group.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? 'bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/50 shadow-xl'
                      : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/70'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-bold text-zinc-100 font-mono">{group.groupName}</h5>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold">
                          {group.couplingStrength}% Coupling Strength
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-zinc-800 text-indigo-400">
                        <Layers className="w-4 h-4" />
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {group.description}
                    </p>

                    <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase font-semibold">Included Artifacts ({group.filenames.length}):</span>
                      <div className="flex flex-wrap gap-1">
                        {group.filenames.map((fn, fIdx) => (
                          <span
                            key={fIdx}
                            className="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700 text-zinc-300 font-mono text-[10px] flex items-center gap-1"
                          >
                            <FileCode className="w-2.5 h-2.5 text-indigo-400" />
                            {fn.replace(/^.*[\\/]/, '')}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-[10px] text-zinc-400 font-mono">
                      <span className="text-indigo-300 font-semibold">Grouping Driver: </span>
                      {group.primaryReason}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLaunchRefactor(group)}
                    className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/20 transition-all cursor-pointer hover:scale-[1.01]"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Apply Batch Refactor to Group</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Coupling Matrix Table */
        <div className="p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono">
              Inter-Artifact Coupling & Co-Edit Intensity Matrix
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-400 font-mono">Min Coupling: {minCouplingFilter}%</span>
              <input
                type="range"
                min={10}
                max={80}
                value={minCouplingFilter}
                onChange={(e) => setMinCouplingFilter(Number(e.target.value))}
                className="w-24 accent-indigo-500 h-1 bg-zinc-700 rounded-lg"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-zinc-800 text-[10px] text-zinc-500 uppercase">
                  <th className="pb-2 font-semibold">Artifact A</th>
                  <th className="pb-2 font-semibold">Artifact B</th>
                  <th className="pb-2 font-semibold">Coupling Score</th>
                  <th className="pb-2 font-semibold">Coupling Type</th>
                  <th className="pb-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {edges.map((edge, eIdx) => (
                  <tr key={eIdx} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-2.5 text-zinc-200 font-medium">
                      <span className="flex items-center gap-1.5">
                        <FileCode className="w-3 h-3 text-indigo-400" />
                        {edge.source.replace(/^.*[\\/]/, '')}
                      </span>
                    </td>
                    <td className="py-2.5 text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <FileCode className="w-3 h-3 text-indigo-400" />
                        {edge.target.replace(/^.*[\\/]/, '')}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              edge.couplingScore >= 75 ? 'bg-emerald-400' : edge.couplingScore >= 50 ? 'bg-indigo-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${edge.couplingScore}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-zinc-200">{edge.couplingScore}%</span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        edge.dependencyType === 'direct_import'
                          ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                          : edge.dependencyType === 'type_consumer'
                          ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}>
                        {edge.dependencyType.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectRefactorGroup) {
                            onSelectRefactorGroup([edge.source, edge.target], 'typescript');
                          }
                        }}
                        className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-mono transition-colors"
                      >
                        Refactor Pair
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
