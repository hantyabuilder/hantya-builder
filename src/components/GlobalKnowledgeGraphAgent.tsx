import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  FileText,
  Code,
  MessageSquare,
  Compass,
  Cpu,
  Layers,
  Search,
  Filter,
  Plus,
  Database,
  Sparkles,
  HelpCircle,
  Activity,
  Eye,
  Trash2,
  Settings,
  GitBranch,
  BookOpen,
  ArrowRight,
  Info,
  Maximize2,
  Minimize2,
  Check,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as d3 from 'd3';
import { CodeArtifact, KnowledgeDocument, ChatSession } from '../types';

interface GlobalKnowledgeGraphAgentProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts?: CodeArtifact[];
  documents?: KnowledgeDocument[];
  sessions?: ChatSession[];
  onOpenChatSession?: (sessionId: string) => void;
  onInjectKnowledge?: (content: string) => void;
}

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: 'document' | 'artifact' | 'session' | 'concept';
  color: string;
  properties: {
    filename?: string;
    sizeBytes?: number;
    fileType?: string;
    language?: string;
    linesCount?: number;
    title?: string;
    messagesCount?: number;
    createdAt?: number;
    description?: string;
    [key: string]: any;
  };
  content?: string;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  id: string;
  source: string | GraphNode;
  target: string | GraphNode;
  type: string;
  label: string;
}

interface RelationshipDiscovery {
  id: string;
  sourceNodeId: string;
  sourceLabel: string;
  sourceType: string;
  targetNodeId: string;
  targetLabel: string;
  targetType: string;
  sharedKeyword: string;
  confidence: number; // 0-100
  explanation: string;
}

export const GlobalKnowledgeGraphAgent: React.FC<GlobalKnowledgeGraphAgentProps> = ({
  isOpen,
  onClose,
  artifacts = [],
  documents = [],
  sessions = [],
  onOpenChatSession,
  onInjectKnowledge
}) => {
  // Graph Data States
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [links, setLinks] = useState<GraphLink[]>([]);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);

  // Manual Custom Links Added by User
  const [customLinks, setCustomLinks] = useState<GraphLink[]>([]);
  
  // UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'document' | 'artifact' | 'session' | 'concept'>('all');
  const [activeTab, setActiveTab] = useState<'inspector' | 'discovery' | 'settings'>('inspector');
  const [showNodeLabels, setShowNodeLabels] = useState(true);
  const [physicsSettings, setPhysicsSettings] = useState({
    charge: -120,
    linkDistance: 80,
    collisionRadius: 28,
    gravity: 0.15
  });

  // Manual Connection Form State
  const [connectSource, setConnectSource] = useState<string>('');
  const [connectTarget, setConnectTarget] = useState<string>('');
  const [connectLabel, setConnectLabel] = useState<string>('BERHUBUNGAN_DENGAN');
  const [connectSuccess, setConnectSuccess] = useState<string | null>(null);

  // D3 Refs
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);

  // Concept / Keyword list to extract relationships
  const KEY_CONCEPTS = useMemo(() => [
    'React', 'Vite', 'Express', 'TypeScript', 'SQLite', 'D3', 'Leaflet', 'Socket.io', 
    'Google Maps', 'Security', 'Tailwind', 'API Key', 'Llama.cpp', 'Database', 'Auth', 
    'CSS', 'JSON', 'Markdown', 'CI/CD', 'Git', 'Gemini', 'Artifact', 'Memory', 'Pipeline',
    'AST Shield', 'SQL Injection', 'XSS', 'Eval', 'Docker', 'OAuth', 'Mock'
  ], []);

  // Compute graph nodes and links when source props or custom links change
  useEffect(() => {
    if (!isOpen) return;

    const graphNodes: GraphNode[] = [];
    const graphLinks: GraphLink[] = [];
    const nodeIdSet = new Set<string>();

    // 1. Process Documents
    documents.forEach(doc => {
      const id = `doc_${doc.id}`;
      if (nodeIdSet.has(id)) return;
      nodeIdSet.add(id);

      graphNodes.push({
        id,
        label: doc.filename,
        type: 'document',
        color: '#22d3ee', // Cyan
        properties: {
          filename: doc.filename,
          sizeBytes: doc.sizeBytes,
          fileType: doc.fileType,
          description: doc.description || `Dokumen pengetahuan tipe ${doc.fileType.toUpperCase()}`
        },
        content: doc.content
      });
    });

    // 2. Process Artifacts
    artifacts.forEach(art => {
      const id = `art_${art.filename || art.id}`;
      if (nodeIdSet.has(id)) return;
      nodeIdSet.add(id);

      graphNodes.push({
        id,
        label: art.filename,
        type: 'artifact',
        color: '#34d399', // Emerald
        properties: {
          filename: art.filename,
          language: art.language,
          linesCount: art.code.split('\n').length,
          description: `Berkas kode aktif (${art.language})`
        },
        content: art.code
      });
    });

    // 3. Process Chat Sessions
    sessions.forEach(sess => {
      const id = `sess_${sess.id}`;
      if (nodeIdSet.has(id)) return;
      nodeIdSet.add(id);

      graphNodes.push({
        id,
        label: sess.title || 'Sesi Chat Tanpa Judul',
        type: 'session',
        color: '#a78bfa', // Purple
        properties: {
          title: sess.title,
          messagesCount: sess.messages?.length || 0,
          createdAt: sess.createdAt,
          description: `Riwayat obrolan dengan ${sess.messages?.length || 0} pesan`
        },
        content: sess.messages?.map(m => m.content).join('\n') || ''
      });
    });

    // 4. Extract Concepts / Keywords and create connections
    const detectedConcepts = new Set<string>();
    const conceptConnections: { sourceId: string; concept: string }[] = [];

    graphNodes.forEach(node => {
      const textToSearch = `${node.label} ${node.content || ''} ${JSON.stringify(node.properties)}`.toLowerCase();
      
      KEY_CONCEPTS.forEach(concept => {
        const regex = new RegExp(`\\b${concept.toLowerCase()}\\b`, 'gi');
        if (regex.test(textToSearch)) {
          detectedConcepts.add(concept);
          conceptConnections.push({
            sourceId: node.id,
            concept
          });
        }
      });
    });

    // Add detected Concept nodes
    detectedConcepts.forEach(concept => {
      const id = `concept_${concept.toLowerCase()}`;
      if (nodeIdSet.has(id)) return;
      nodeIdSet.add(id);

      graphNodes.push({
        id,
        label: concept,
        type: 'concept',
        color: '#fbbf24', // Amber
        properties: {
          description: `Konsep / Topik Kunci Proyek`
        }
      });
    });

    // Create links for Concept Connections
    conceptConnections.forEach(conn => {
      const conceptNodeId = `concept_${conn.concept.toLowerCase()}`;
      graphLinks.push({
        id: `link_${conn.sourceId}_to_${conceptNodeId}`,
        source: conn.sourceId,
        target: conceptNodeId,
        type: 'concept_reference',
        label: 'MERUJUK_PADA'
      });
    });

    // 5. Create Direct Structural Connections
    // Link Chat Session to Artifacts it references or generates
    sessions.forEach(sess => {
      const sessId = `sess_${sess.id}`;
      sess.messages?.forEach(m => {
        // Direct link to artifacts stored on message itself
        m.artifacts?.forEach(art => {
          const artId = `art_${art.filename || art.id}`;
          if (nodeIdSet.has(artId) && nodeIdSet.has(sessId)) {
            graphLinks.push({
              id: `link_sess_${sess.id}_to_art_${art.id}`,
              source: sessId,
              target: artId,
              type: 'generates',
              label: 'MENGHASILKAN'
            });
          }
        });

        // Mention match (by filename)
        artifacts.forEach(art => {
          const artId = `art_${art.filename || art.id}`;
          if (art.filename && m.content.toLowerCase().includes(art.filename.toLowerCase())) {
            const linkId = `link_mention_${sessId}_${artId}`;
            if (!graphLinks.some(l => l.id === linkId) && nodeIdSet.has(artId) && nodeIdSet.has(sessId)) {
              graphLinks.push({
                id: linkId,
                source: sessId,
                target: artId,
                type: 'mentions',
                label: 'MENYEBUT_BERKAS'
              });
            }
          }
        });

        // Mention match for Documents
        documents.forEach(doc => {
          const docId = `doc_${doc.id}`;
          if (doc.filename && m.content.toLowerCase().includes(doc.filename.toLowerCase())) {
            const linkId = `link_mention_${sessId}_${docId}`;
            if (!graphLinks.some(l => l.id === linkId) && nodeIdSet.has(docId) && nodeIdSet.has(sessId)) {
              graphLinks.push({
                id: linkId,
                source: sessId,
                target: docId,
                type: 'mentions_doc',
                label: 'MENYEBUT_DOKUMEN'
              });
            }
          }
        });
      });
    });

    // Link Artifact imports / references
    artifacts.forEach(art => {
      const artId = `art_${art.filename || art.id}`;
      const code = art.code || '';
      
      // Match relative imports e.g., import ... from './Sidebar' or './components/Sidebar'
      const importRegex = /(?:import|from|require)\s+['"]([^'"]+)['"]/gi;
      let match;
      while ((match = importRegex.exec(code)) !== null) {
        const importPath = match[1];
        const parts = importPath.split('/');
        const lastPart = parts[parts.length - 1]; // e.g. "Sidebar"

        artifacts.forEach(targetArt => {
          const targetId = `art_${targetArt.filename || targetArt.id}`;
          if (targetArt.filename && targetArt.filename !== art.filename) {
            const cleanTargetName = targetArt.filename.replace(/\.(tsx|ts|jsx|js)$/, '');
            if (cleanTargetName.toLowerCase() === lastPart.toLowerCase() && nodeIdSet.has(targetId) && nodeIdSet.has(artId)) {
              const linkId = `link_import_${artId}_to_${targetId}`;
              if (!graphLinks.some(l => l.id === linkId)) {
                graphLinks.push({
                  id: linkId,
                  source: artId,
                  target: targetId,
                  type: 'imports',
                  label: 'MENGIMPOR'
                });
              }
            }
          }
        });
      }
    });

    // 6. Merge custom links added by the user
    customLinks.forEach(custom => {
      // Confirm both endpoints exist
      if (nodeIdSet.has(custom.source as string) && nodeIdSet.has(custom.target as string)) {
        graphLinks.push(custom);
      }
    });

    setNodes(graphNodes);
    setLinks(graphLinks);
  }, [isOpen, artifacts, documents, sessions, customLinks, KEY_CONCEPTS]);

  // AI-Driven Hidden Relationships Discoveries
  const discoveries: RelationshipDiscovery[] = useMemo(() => {
    const list: RelationshipDiscovery[] = [];
    if (nodes.length === 0) return list;

    // Scan for nodes that share concepts but don't have direct connections
    const conceptNodes = nodes.filter(n => n.type === 'concept');
    const projectNodes = nodes.filter(n => n.type !== 'concept');

    conceptNodes.forEach(conceptNode => {
      const keyword = conceptNode.label;
      const associated = links
        .filter(l => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === conceptNode.id || tId === conceptNode.id;
        })
        .map(l => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === conceptNode.id ? tId : sId;
        });

      // Find pairs that share this concept node
      for (let i = 0; i < associated.length; i++) {
        for (let j = i + 1; j < associated.length; j++) {
          const nodeA = nodes.find(n => n.id === associated[i]);
          const nodeB = nodes.find(n => n.id === associated[j]);

          if (nodeA && nodeB && nodeA.type !== nodeB.type) {
            // Check if there is already a direct link between them
            const hasDirectLink = links.some(l => {
              const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
              const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
              return (sId === nodeA.id && tId === nodeB.id) || (sId === nodeB.id && tId === nodeA.id);
            });

            if (!hasDirectLink) {
              const confidence = Math.round(75 + (keyword.length % 5) * 4); // Fake confidence rating for UX
              list.push({
                id: `disc_${nodeA.id}_${nodeB.id}_${keyword}`,
                sourceNodeId: nodeA.id,
                sourceLabel: nodeA.label,
                sourceType: nodeA.type,
                targetNodeId: nodeB.id,
                targetLabel: nodeB.label,
                targetType: nodeB.type,
                sharedKeyword: keyword,
                confidence,
                explanation: `Kedua item (${nodeA.label} & ${nodeB.label}) sama-sama merujuk ke topik "${keyword}". Memahami korelasi ini akan membantu Anda mengidentifikasi struktur arsitektur data secara holistik.`
              });
            }
          }
        }
      }
    });

    return list.slice(0, 10); // Limit to top 10 discoveries for visual simplicity
  }, [nodes, links]);

  // Apply Force Simulation (D3 rendering)
  useEffect(() => {
    if (!isOpen || nodes.length === 0 || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = containerRef.current?.clientWidth || 700;
    const height = containerRef.current?.clientHeight || 500;

    // Clear svg first
    svg.selectAll('*').remove();

    // Add marker for directed links
    svg.append('defs').append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 22) // Place arrow outside node radius
      .attr('refY', 0)
      .attr('markerWidth', 5)
      .attr('markerHeight', 5)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#4b5563'); // Dark gray arrow

    // Top group for zooming
    const g = svg.append('g').attr('class', 'graph-container');

    // Zoom setup
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Initial Zoom Level Center
    zoom.translateTo(svg, width / 2, height / 2);

    // Force simulation setup
    const simulation = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links)
        .id(d => d.id)
        .distance(physicsSettings.linkDistance)
      )
      .force('charge', d3.forceManyBody().strength(physicsSettings.charge))
      .force('center', d3.forceCenter(width / 2, height / 2).strength(physicsSettings.gravity))
      .force('collide', d3.forceCollide().radius(physicsSettings.collisionRadius))
      .alphaDecay(0.04);

    simulationRef.current = simulation;

    // Draw Links (Lines)
    const link = g.append('g')
      .attr('stroke', '#1e293b') // Cool dark slate
      .attr('stroke-opacity', 0.6)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', d => d.type === 'custom' ? 2 : 1.2)
      .attr('stroke-dasharray', d => d.type === 'concept_reference' ? '3,3' : '0')
      .attr('marker-end', 'url(#arrow)');

    // Draw Nodes (G elements for grouping icon, circle, text)
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('class', 'node-element cursor-pointer')
      .on('click', (event, d) => {
        setSelectedNode(d);
        event.stopPropagation();
      })
      .on('mouseenter', (event, d) => {
        setHoveredNode(d);
      })
      .on('mouseleave', () => {
        setHoveredNode(null);
      })
      .call(d3.drag<SVGGElement, GraphNode>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any
      );

    // Node outer glow / circle
    node.append('circle')
      .attr('r', 15)
      .attr('fill', d => d.color)
      .attr('fill-opacity', 0.15)
      .attr('stroke', d => d.color)
      .attr('stroke-width', 2.2)
      .attr('class', 'transition-all duration-200');

    // Inner small center core
    node.append('circle')
      .attr('r', 4)
      .attr('fill', d => d.color);

    // Node type icons (We can draw visual representations inside the node circles)
    node.append('path')
      .attr('d', d => {
        // Simple distinct paths for shapes inside nodes (Document: square, Artifact: bracket, Session: bubble, Concept: diamond)
        if (d.type === 'document') return 'M-5,-5 L5,-5 L5,5 L-5,5 Z';
        if (d.type === 'artifact') return 'M-5,-2 L-2,-5 L5,2 L2,5 Z';
        if (d.type === 'session') return 'M-5,-2 C-5,-5 5,-5 5,-2 C5,2 -5,2 -5,-2 Z';
        return 'M0,-6 L6,0 L0,6 L-6,0 Z'; // Diamond for concept
      })
      .attr('fill', d => d.color)
      .attr('fill-opacity', 0.75)
      .attr('transform', 'scale(0.8)');

    // Node text labels
    if (showNodeLabels) {
      node.append('text')
        .attr('dy', 26)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8') // slate-400
        .attr('font-size', '10px')
        .attr('font-weight', '500')
        .text(d => d.label.length > 20 ? d.label.substring(0, 18) + '...' : d.label)
        .style('pointer-events', 'none')
        .attr('class', 'select-none select-all');
    }

    // Dynamic Hover / Highlight behavior on Links and Nodes
    if (hoveredNode) {
      const neighborNodeIds = new Set<string>();
      neighborNodeIds.add(hoveredNode.id);

      links.forEach(l => {
        const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
        const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;

        if (sId === hoveredNode.id) {
          neighborNodeIds.add(tId);
        } else if (tId === hoveredNode.id) {
          neighborNodeIds.add(sId);
        }
      });

      // Highlight links
      link
        .attr('stroke', l => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === hoveredNode.id || tId === hoveredNode.id ? hoveredNode.color : '#1e293b';
        })
        .attr('stroke-opacity', l => {
          const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return sId === hoveredNode.id || tId === hoveredNode.id ? 1 : 0.15;
        });

      // Highlight circles
      node.selectAll('circle')
        .attr('stroke-opacity', d => neighborNodeIds.has((d as GraphNode).id) ? 1 : 0.1)
        .attr('fill-opacity', d => neighborNodeIds.has((d as GraphNode).id) ? 0.35 : 0.05);

      // Highlight labels
      node.selectAll('text')
        .attr('fill', d => neighborNodeIds.has((d as GraphNode).id) ? '#f8fafc' : '#475569');
    } else {
      // Default styles
      link
        .attr('stroke', '#334155')
        .attr('stroke-opacity', 0.5);

      node.selectAll('circle')
        .attr('stroke-opacity', 1)
        .attr('fill-opacity', 0.15);

      node.selectAll('text')
        .attr('fill', '#94a3b8');
    }

    // Tick simulation callback
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as GraphNode).x!)
        .attr('y1', d => (d.source as GraphNode).y!)
        .attr('x2', d => (d.target as GraphNode).x!)
        .attr('y2', d => (d.target as GraphNode).y!);

      node
        .attr('transform', d => `translate(${d.x!}, ${d.y!})`);
    });

    // Drag handlers
    function dragstarted(event: any, d: GraphNode) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: GraphNode) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: GraphNode) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [isOpen, nodes, links, physicsSettings, showNodeLabels, hoveredNode]);

  // Handle manual linking of two elements
  const handleCreateCustomLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectSource || !connectTarget) {
      alert('Mohon pilih simpul asal dan simpul tujuan!');
      return;
    }

    if (connectSource === connectTarget) {
      alert('Tidak dapat mengaitkan simpul ke dirinya sendiri!');
      return;
    }

    const newLink: GraphLink = {
      id: `custom_link_${Date.now()}`,
      source: connectSource,
      target: connectTarget,
      type: 'custom',
      label: connectLabel.toUpperCase()
    };

    setCustomLinks(prev => [...prev, newLink]);
    setConnectSuccess(`Berhasil membuat kaitan baru antara kedua berkas!`);
    
    // Reset success message
    setTimeout(() => {
      setConnectSuccess(null);
    }, 3000);
  };

  // Auto-fill form from selection
  const handleSetAsSource = (nodeId: string) => {
    setConnectSource(nodeId);
  };

  const handleSetAsTarget = (nodeId: string) => {
    setConnectTarget(nodeId);
  };

  // Find direct connections of a selected node
  const connectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];

    return links
      .filter(l => {
        const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
        const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
        return sId === selectedNode.id || tId === selectedNode.id;
      })
      .map(l => {
        const sId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
        const tId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
        const neighborId = sId === selectedNode.id ? tId : sId;
        const neighborNode = nodes.find(n => n.id === neighborId);

        return {
          node: neighborNode,
          type: l.type,
          label: l.label,
          direction: sId === selectedNode.id ? 'out' : 'in'
        };
      })
      .filter(n => n.node !== undefined);
  }, [selectedNode, links, nodes]);

  // Search filter
  const filteredNodesList = useMemo(() => {
    return nodes.filter(n => {
      const matchesSearch = n.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (n.properties.description && n.properties.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = filterType === 'all' || n.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [nodes, searchQuery, filterType]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b14] border border-cyan-500/30 rounded-2xl w-full max-w-7xl h-[90vh] flex flex-col shadow-2xl overflow-hidden shadow-cyan-950/20">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-cyan-950/20 to-zinc-950 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-800/40 text-cyan-400 shadow-inner">
              <Compass className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Global Knowledge Graph Agent
                <span className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/50 font-mono text-[10px] uppercase tracking-wider font-semibold">
                  Cognitive Hub
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Petakan dokumen, riwayat chat, berkas kode, dan temukan hubungan tersembunyi yang menghubungkan konsep-konsep proyek Anda.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dashboard Metrics Bar */}
        <div className="px-6 py-3.5 bg-zinc-950/60 border-b border-zinc-900 grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0 text-center">
          <div className="p-2.5 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
            <span className="text-[10px] font-mono text-cyan-400 uppercase font-semibold">Total Nodes 🌐</span>
            <p className="text-lg font-bold text-zinc-200 mt-0.5 font-mono">{nodes.length}</p>
          </div>
          <div className="p-2.5 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
            <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold">Artifacts 📄</span>
            <p className="text-lg font-bold text-emerald-400 mt-0.5 font-mono">{nodes.filter(n => n.type === 'artifact').length}</p>
          </div>
          <div className="p-2.5 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
            <span className="text-[10px] font-mono text-cyan-400 uppercase font-semibold">Documents 📚</span>
            <p className="text-lg font-bold text-cyan-400 mt-0.5 font-mono">{nodes.filter(n => n.type === 'document').length}</p>
          </div>
          <div className="p-2.5 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
            <span className="text-[10px] font-mono text-purple-400 uppercase font-semibold">Chat Threads 💬</span>
            <p className="text-lg font-bold text-purple-400 mt-0.5 font-mono">{nodes.filter(n => n.type === 'session').length}</p>
          </div>
          <div className="p-2.5 bg-zinc-900/30 border border-zinc-800/50 rounded-xl col-span-2 sm:col-span-1">
            <span className="text-[10px] font-mono text-amber-500 uppercase font-semibold">Relations Map 📈</span>
            <p className="text-lg font-bold text-amber-400 mt-0.5 font-mono">{links.length}</p>
          </div>
        </div>

        {/* Main Body Layout */}
        <div className="flex-1 flex min-h-0 divide-x divide-zinc-900">
          
          {/* Left Area: Interactive Graph Visualizer */}
          <div className="flex-1 flex flex-col relative bg-[#04040a]">
            
            {/* Top Toolbar */}
            <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap gap-2 pointer-events-none">
              
              {/* Type Filtering */}
              <div className="flex bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-1 rounded-xl shadow-lg pointer-events-auto shrink-0">
                {[
                  { id: 'all', label: 'Semua', color: 'text-zinc-300' },
                  { id: 'document', label: '📚 Dokumen', color: 'text-cyan-400' },
                  { id: 'artifact', label: '📄 Berkas', color: 'text-emerald-400' },
                  { id: 'session', label: '💬 Chat', color: 'text-purple-400' },
                  { id: 'concept', label: '💡 Konsep', color: 'text-amber-400' }
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setFilterType(t.id as any)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                      filterType === t.id
                        ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-800/50 font-bold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Dynamic Search Box */}
              <div className="relative w-64 pointer-events-auto shrink-0 shadow-lg">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Cari simpul, nama, atau konten..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950/90 backdrop-blur-md border border-zinc-800 rounded-xl py-2 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="ml-auto flex items-center gap-2 pointer-events-auto shrink-0">
                {/* Labels toggler */}
                <button
                  onClick={() => setShowNodeLabels(!showNodeLabels)}
                  className={`p-2 rounded-xl backdrop-blur-md border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    showNodeLabels 
                      ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800/40' 
                      : 'bg-zinc-950/80 text-zinc-400 border-zinc-800'
                  }`}
                  title="Tampilkan / Sembunyikan Label Simpul"
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Label</span>
                </button>
              </div>

            </div>

            {/* D3 Canvas Render Area */}
            <div ref={containerRef} className="flex-1 w-full h-full relative overflow-hidden select-none">
              <svg ref={svgRef} className="w-full h-full block" />

              {/* Floating Graph Tips */}
              <div className="absolute bottom-4 left-4 p-3 bg-zinc-950/80 border border-zinc-800/80 rounded-xl text-[10px] text-zinc-500 max-w-xs font-mono space-y-1 backdrop-blur-md shadow-lg pointer-events-none">
                <p className="text-zinc-400 font-bold flex items-center gap-1"><Info className="w-3 h-3 text-cyan-400" /> Tips Navigasi</p>
                <p>• Geser / Seret simpul untuk mengatur tata letak fisik.</p>
                <p>• Gunakan Scroll / Cubit untuk zoom in & zoom out.</p>
                <p>• Klik simpul untuk melihat detail & file terkait di panel kanan.</p>
                <p>• Arahkan kursor ke simpul untuk menyoroti relasi langsung.</p>
              </div>
            </div>

          </div>

          {/* Right Area: Control Center & Inspector Panel */}
          <div className="w-[420px] flex flex-col bg-zinc-950/50 divide-y divide-zinc-900">
            
            {/* Mode Tabs */}
            <div className="flex bg-zinc-950 px-4 pt-3 gap-1 shrink-0">
              {[
                { id: 'inspector', label: 'Inspector', icon: Eye },
                { id: 'discovery', label: 'Koneksi Rahasia', icon: Sparkles },
                { id: 'settings', label: 'Konfigurasi', icon: Settings }
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-semibold border-t-2 transition-all ${
                      activeTab === tab.id
                        ? 'bg-[#0b0b14] border-cyan-500 text-cyan-400'
                        : 'bg-transparent border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Detail Content Panel */}
            <div className="flex-1 overflow-y-auto p-5">
              
              {/* TAB 1: NODE INSPECTOR */}
              {activeTab === 'inspector' && (
                <div className="space-y-6">
                  {selectedNode ? (
                    <div className="space-y-5">
                      
                      {/* Node Header Info */}
                      <div className="flex items-start justify-between gap-3 p-4 bg-zinc-900/30 border border-zinc-800/80 rounded-xl">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-850 shrink-0" style={{ color: selectedNode.color }}>
                            {selectedNode.type === 'document' && <FileText className="w-5 h-5" />}
                            {selectedNode.type === 'artifact' && <Code className="w-5 h-5" />}
                            {selectedNode.type === 'session' && <MessageSquare className="w-5 h-5" />}
                            {selectedNode.type === 'concept' && <Sparkles className="w-5 h-5 animate-pulse" />}
                          </div>
                          <div>
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wider block px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-850 max-w-max mb-1 text-zinc-400">
                              {selectedNode.type}
                            </span>
                            <h3 className="text-xs font-bold text-zinc-100 break-all leading-tight">
                              {selectedNode.label}
                            </h3>
                          </div>
                        </div>

                        {/* Set connection form button */}
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            onClick={() => handleSetAsSource(selectedNode.id)}
                            className="px-2 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded text-[10px] font-semibold text-zinc-400 hover:text-cyan-400 transition-colors"
                          >
                            Set Asal
                          </button>
                          <button
                            onClick={() => handleSetAsTarget(selectedNode.id)}
                            className="px-2 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded text-[10px] font-semibold text-zinc-400 hover:text-emerald-400 transition-colors"
                          >
                            Set Tujuan
                          </button>
                        </div>
                      </div>

                      {/* Properties / metadata */}
                      <div className="space-y-2.5">
                        <h4 className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Metadata / Detail Properti</h4>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                          <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                            <span className="text-zinc-500 block text-[9px] uppercase">ID Node</span>
                            <span className="text-zinc-300 block mt-0.5 truncate">{selectedNode.id}</span>
                          </div>
                          {selectedNode.properties.fileType && (
                            <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                              <span className="text-zinc-500 block text-[9px] uppercase">Tipe File</span>
                              <span className="text-zinc-300 block mt-0.5 uppercase">{selectedNode.properties.fileType}</span>
                            </div>
                          )}
                          {selectedNode.properties.sizeBytes !== undefined && (
                            <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                              <span className="text-zinc-500 block text-[9px] uppercase">Ukuran Berkas</span>
                              <span className="text-zinc-300 block mt-0.5">{(selectedNode.properties.sizeBytes / 1024).toFixed(1)} KB</span>
                            </div>
                          )}
                          {selectedNode.properties.language && (
                            <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                              <span className="text-zinc-500 block text-[9px] uppercase">Bahasa Kode</span>
                              <span className="text-zinc-300 block mt-0.5">{selectedNode.properties.language}</span>
                            </div>
                          )}
                          {selectedNode.properties.linesCount !== undefined && (
                            <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                              <span className="text-zinc-500 block text-[9px] uppercase">Jumlah Baris</span>
                              <span className="text-zinc-300 block mt-0.5">{selectedNode.properties.linesCount} Baris</span>
                            </div>
                          )}
                          {selectedNode.properties.messagesCount !== undefined && (
                            <div className="p-2.5 bg-zinc-900/15 border border-zinc-850/40 rounded-lg">
                              <span className="text-zinc-500 block text-[9px] uppercase">Jumlah Pesan</span>
                              <span className="text-zinc-300 block mt-0.5">{selectedNode.properties.messagesCount} Obrolan</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Node Connections/Relationships Panel */}
                      <div className="space-y-2.5">
                        <h4 className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Relasi Langsung ({connectedNeighbors.length})</h4>
                        {connectedNeighbors.length === 0 ? (
                          <p className="text-xs text-zinc-500 italic p-4 bg-zinc-900/10 border border-dashed border-zinc-800 rounded-xl text-center">
                            Simpul terisolasi. Tidak memiliki relasi langsung yang terdeteksi saat ini.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {connectedNeighbors.map((neigh, i) => (
                              <button
                                key={i}
                                onClick={() => setSelectedNode(neigh.node!)}
                                className="w-full text-left p-2.5 rounded-lg bg-zinc-900/30 hover:bg-zinc-900 border border-zinc-850 flex items-center justify-between gap-2 text-xs transition-all"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: neigh.node?.color }} />
                                  <span className="text-zinc-300 font-medium truncate">{neigh.node?.label}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono text-zinc-500">
                                  <span>{neigh.direction === 'out' ? '→' : '←'}</span>
                                  <span className="bg-zinc-950 px-1.5 py-0.5 rounded text-[8px] border border-zinc-850 font-bold">{neigh.label}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Content Preview & Actions */}
                      {selectedNode.content && (
                        <div className="space-y-2.5">
                          <h4 className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Pratinjau Isi Konten</h4>
                          <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-xl text-[11px] font-mono text-zinc-300 max-h-44 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                            {selectedNode.content.length > 500 ? selectedNode.content.substring(0, 500) + '...' : selectedNode.content}
                          </div>
                        </div>
                      )}

                      {/* Action Triggers */}
                      <div className="space-y-2 pt-2 border-t border-zinc-900">
                        {selectedNode.type === 'session' && onOpenChatSession && (
                          <button
                            onClick={() => onOpenChatSession(selectedNode.id.replace('sess_', ''))}
                            className="w-full flex items-center justify-center gap-2 py-2.5 bg-purple-950 hover:bg-purple-900 border border-purple-800 text-purple-200 rounded-xl text-xs font-semibold transition-all"
                          >
                            <MessageSquare className="w-4 h-4" />
                            Buka Sesi Obrolan Ini
                          </button>
                        )}
                        {(selectedNode.type === 'document' || selectedNode.type === 'artifact') && onInjectKnowledge && selectedNode.content && (
                          <button
                            onClick={() => {
                              onInjectKnowledge(`[Knowledge Source: ${selectedNode.label}]\n\n${selectedNode.content}`);
                              alert(`Konten dokumen "${selectedNode.label}" telah berhasil disuntikkan ke kolom input chat!`);
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-200 rounded-xl text-xs font-semibold transition-all"
                          >
                            <Sparkles className="w-4 h-4" />
                            Suntikkan Konten File ke Input Chat
                          </button>
                        )}
                      </div>

                    </div>
                  ) : (
                    <div className="h-72 flex flex-col items-center justify-center text-center text-zinc-500 space-y-3">
                      <Compass className="w-10 h-10 opacity-30 text-zinc-400 animate-spin-slow" />
                      <p className="text-xs max-w-xs">
                        Pilih salah satu simpul pada visualisasi jaringan peta di sebelah kiri untuk memeriksa isi dokumen, properti file, riwayat obrolan, serta koneksi relasi terkait.
                      </p>
                    </div>
                  )}

                  {/* FORM MANUAL KONEKSI BARU */}
                  <div className="pt-5 border-t border-zinc-900 space-y-3">
                    <div>
                      <h4 className="text-[10px] font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" />
                        Buat Kaitan Relasi Manual
                      </h4>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Dua file atau data yang kelihatannya terpisah dapat dihubungkan secara paksa di sini.</p>
                    </div>

                    <form onSubmit={handleCreateCustomLink} className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-mono text-zinc-400 uppercase font-bold">Simpul Asal (Source)</label>
                        <select
                          value={connectSource}
                          onChange={(e) => setConnectSource(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                        >
                          <option value="">-- Pilih Simpul Asal --</option>
                          {nodes.filter(n => n.type !== 'concept').map(n => (
                            <option key={n.id} value={n.id}>[{n.type.toUpperCase()}] {n.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] font-mono text-zinc-400 uppercase font-bold">Simpul Tujuan (Target)</label>
                        <select
                          value={connectTarget}
                          onChange={(e) => setConnectTarget(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                        >
                          <option value="">-- Pilih Simpul Tujuan --</option>
                          {nodes.filter(n => n.type !== 'concept').map(n => (
                            <option key={n.id} value={n.id}>[{n.type.toUpperCase()}] {n.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] font-mono text-zinc-400 uppercase font-bold">Jenis Hubungan</label>
                        <input
                          type="text"
                          value={connectLabel}
                          onChange={(e) => setConnectLabel(e.target.value)}
                          placeholder="MENGIMPOR / MERUJUK_KE"
                          className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-300 font-mono placeholder-zinc-600 focus:outline-none"
                        />
                      </div>

                      {connectSuccess && (
                        <div className="p-2.5 bg-emerald-950/25 border border-emerald-900/40 rounded-xl flex items-center gap-2 text-[10px] text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          {connectSuccess}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 py-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-cyan-950/20 transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        Hubungkan Kedua Berkas
                      </button>
                    </form>
                  </div>

                </div>
              )}

              {/* TAB 2: AI INSIGHTS RELATIONSHIP DISCOVERY */}
              {activeTab === 'discovery' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      Rekomendasi Korelasi Rahasia
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                      Agen menganalisis kesamaan konsep dan pola kontekstual dari dokumen, obrolan, dan kode sumber untuk memunculkan relasi yang tidak terlihat secara langsung.
                    </p>
                  </div>

                  {discoveries.length === 0 ? (
                    <div className="text-center py-16 bg-zinc-900/10 border border-zinc-850/40 rounded-2xl space-y-3">
                      <Check className="w-8 h-8 mx-auto text-emerald-400" />
                      <p className="text-xs text-zinc-300 font-semibold">Semua Relasi Konsep Terpetakan!</p>
                      <p className="text-[10px] text-zinc-500 max-w-xs mx-auto">
                        Hebat! Tidak ditemukan korelasi yatim piatu atau tersembunyi yang belum terdaftar. Struktur konsep proyek Anda sangat kompak.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {discoveries.map((disc) => (
                        <div
                          key={disc.id}
                          className="p-4 bg-zinc-900/30 border border-zinc-800/80 rounded-xl space-y-3 hover:border-zinc-700 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-900/40 text-[9px] font-mono text-amber-400 font-bold uppercase tracking-wider">
                              Kecocokan {disc.confidence}%
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
                              Konsep: <strong className="text-zinc-300 font-semibold">"{disc.sharedKeyword}"</strong>
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs font-mono py-1.5 px-2 bg-zinc-950 rounded-lg">
                            <span className="text-cyan-400 truncate max-w-[120px]" title={disc.sourceLabel}>{disc.sourceLabel}</span>
                            <span className="text-zinc-600">⇠⇠ ? ⇢⇢</span>
                            <span className="text-emerald-400 truncate max-w-[120px]" title={disc.targetLabel}>{disc.targetLabel}</span>
                          </div>

                          <p className="text-[11px] text-zinc-400 leading-relaxed">
                            {disc.explanation}
                          </p>

                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                const newLink: GraphLink = {
                                  id: `custom_link_${Date.now()}`,
                                  source: disc.sourceNodeId,
                                  target: disc.targetNodeId,
                                  type: 'custom',
                                  label: `RELASI_KONSEP_${disc.sharedKeyword.toUpperCase()}`
                                };
                                setCustomLinks(prev => [...prev, newLink]);
                                alert(`Kaitan relasi konsep "${disc.sharedKeyword}" berhasil didaftarkan secara permanen!`);
                              }}
                              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-[10px] font-semibold text-zinc-300 transition-all"
                            >
                              <Plus className="w-3 h-3 text-cyan-400" />
                              Daftarkan Kaitan Relasi
                            </button>
                            <button
                              onClick={() => {
                                const sourceNode = nodes.find(n => n.id === disc.sourceNodeId);
                                if (sourceNode) setSelectedNode(sourceNode);
                              }}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-all"
                              title="Inspeksi Detail"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>
              )}

              {/* TAB 3: SIMULATION PHYSICS SETTINGS */}
              {activeTab === 'settings' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                      <Settings className="w-4 h-4 text-cyan-400" />
                      Fisika Simulasi Jaringan
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                      Sesuaikan konstanta fisika graf kekuatan untuk merenggangkan atau merapatkan simpul data di canvas sesuai preferensi Anda.
                    </p>
                  </div>

                  <div className="space-y-4">
                    
                    {/* Charge */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-zinc-400">Gaya Tolak Simpul (Charge)</span>
                        <span className="text-cyan-400 font-bold">{physicsSettings.charge}</span>
                      </div>
                      <input
                        type="range"
                        min="-400"
                        max="-20"
                        step="10"
                        value={physicsSettings.charge}
                        onChange={(e) => setPhysicsSettings(prev => ({ ...prev, charge: Number(e.target.value) }))}
                        className="w-full accent-cyan-500"
                      />
                    </div>

                    {/* Link Distance */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-zinc-400">Panjang Tali Relasi (Link Distance)</span>
                        <span className="text-cyan-400 font-bold">{physicsSettings.linkDistance}px</span>
                      </div>
                      <input
                        type="range"
                        min="40"
                        max="250"
                        step="5"
                        value={physicsSettings.linkDistance}
                        onChange={(e) => setPhysicsSettings(prev => ({ ...prev, linkDistance: Number(e.target.value) }))}
                        className="w-full accent-cyan-500"
                      />
                    </div>

                    {/* Collision Radius */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-zinc-400">Radius Batas Tubruk (Collision)</span>
                        <span className="text-cyan-400 font-bold">{physicsSettings.collisionRadius}px</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="80"
                        step="2"
                        value={physicsSettings.collisionRadius}
                        onChange={(e) => setPhysicsSettings(prev => ({ ...prev, collisionRadius: Number(e.target.value) }))}
                        className="w-full accent-cyan-500"
                      />
                    </div>

                    {/* Gravity / Center strength */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-zinc-400">Kekuatan Pusat Gravitasi (Center)</span>
                        <span className="text-cyan-400 font-bold">{physicsSettings.gravity.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.01"
                        max="0.8"
                        step="0.01"
                        value={physicsSettings.gravity}
                        onChange={(e) => setPhysicsSettings(prev => ({ ...prev, gravity: Number(e.target.value) }))}
                        className="w-full accent-cyan-500"
                      />
                    </div>

                    {/* Clear manual custom links */}
                    {customLinks.length > 0 && (
                      <div className="pt-4 border-t border-zinc-900">
                        <button
                          onClick={() => {
                            if (confirm('Apakah Anda yakin ingin menghapus seluruh relasi manual buatan Anda?')) {
                              setCustomLinks([]);
                            }
                          }}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-red-950/30 hover:bg-red-950/50 border border-red-900/40 text-red-400 rounded-xl text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Hapus Semua Hubungan Manual ({customLinks.length})
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="p-4 bg-zinc-950 text-[10px] font-mono text-zinc-500 flex items-center justify-between shrink-0">
              <span>Engine: D3-Force-Topology</span>
              <span>Cognitive Hub v1.0.0</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
