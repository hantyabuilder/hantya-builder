import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface SubAgent {
  id: string;
  name: string;
  role: string;
  status: string;
  progress: number;
  dependencies: string[];
  currentHook: string;
  microTask: string;
}

interface AgentInteractionGraphProps {
  subAgents: SubAgent[];
  isPipelineRunning: boolean;
}

export const AgentInteractionGraph: React.FC<AgentInteractionGraphProps> = ({ subAgents, isPipelineRunning }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = 300;

    d3.select(containerRef.current).selectAll('*').remove();

    const svg = d3.select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .style('background', 'transparent');

    const nodes = [
      { id: 'orchestrator', label: 'Orchestrator', group: 'core', status: isPipelineRunning ? 'working' : 'idle' },
      ...subAgents.map(a => ({
        id: a.id,
        label: a.name,
        group: 'sub-agent',
        status: a.status
      }))
    ];

    const links = subAgents.map(a => ({
      source: 'orchestrator',
      target: a.id,
      value: 1,
      active: a.status === 'working' || a.status === 'awaiting_deps'
    }));

    // Add inter-agent dependencies
    subAgents.forEach(a => {
      a.dependencies.forEach(depName => {
        const depAgent = subAgents.find(sa => sa.name === depName);
        if (depAgent) {
          links.push({
            source: depAgent.id,
            target: a.id,
            value: 0.5,
            active: depAgent.status === 'working' && a.status === 'awaiting_deps'
          });
        }
      });
    });

    const simulation = d3.forceSimulation(nodes as any)
      .force('link', d3.forceLink(links).id((d: any) => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(30));

    // Defs for arrows
    svg.append('defs').selectAll('marker')
      .data(['arrow-idle', 'arrow-active'])
      .enter().append('marker')
      .attr('id', String)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 18)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('fill', d => d === 'arrow-active' ? '#a855f7' : '#3f3f46')
      .attr('d', 'M0,-5L10,0L0,5');

    const link = svg.append('g')
      .selectAll('path')
      .data(links)
      .enter().append('path')
      .attr('fill', 'none')
      .attr('stroke', (d) => d.active ? '#a855f7' : '#3f3f46')
      .attr('stroke-width', (d) => d.active ? 2 : 1)
      .attr('stroke-opacity', (d) => d.active ? 0.8 : 0.4)
      .attr('stroke-dasharray', (d) => d.active ? '5,5' : 'none')
      .attr('marker-end', (d) => d.active ? 'url(#arrow-active)' : 'url(#arrow-idle)');

    // Add CSS animation for marching ants on active links
    svg.append('style').text(`
      @keyframes dash {
        to { stroke-dashoffset: -10; }
      }
      .link-active {
        animation: dash 0.5s linear infinite;
      }
    `);

    link.classed('link-active', (d) => d.active);

    const node = svg.append('g')
      .selectAll('g')
      .data(nodes)
      .enter().append('g')
      .call(d3.drag()
        .on('start', (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (event, d: any) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', (event, d: any) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }) as any);

    const getNodeColor = (d: any) => {
        if (d.id === 'orchestrator') return '#3b82f6';
        if (d.status === 'working') return '#10b981';
        if (d.status === 'awaiting_deps') return '#f59e0b';
        if (d.status === 'completed') return '#3b82f6';
        if (d.status === 'error') return '#f43f5e';
        return '#71717a';
    };

    node.append('circle')
      .attr('r', (d) => d.id === 'orchestrator' ? 20 : 12)
      .attr('fill', (d) => d.status === 'working' ? getNodeColor(d) : '#18181b')
      .attr('stroke', (d) => getNodeColor(d))
      .attr('stroke-width', 2);

    node.append('text')
      .text((d) => d.label)
      .attr('dy', (d) => d.id === 'orchestrator' ? 32 : 24)
      .attr('text-anchor', 'middle')
      .style('font-size', '9px')
      .style('font-family', 'monospace')
      .style('font-weight', 'bold')
      .style('fill', '#e4e4e7');

    node.append('text')
      .text((d) => d.status.toUpperCase())
      .attr('dy', (d) => d.id === 'orchestrator' ? 42 : 34)
      .attr('text-anchor', 'middle')
      .style('font-size', '7px')
      .style('font-family', 'monospace')
      .style('fill', (d) => d.status === 'working' ? '#10b981' : '#71717a');

    simulation.on('tick', () => {
      link.attr('d', (d: any) => {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy);
        return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
      });

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [subAgents, isPipelineRunning]);

  return (
    <div className="bg-zinc-950/40 border border-zinc-800/60 rounded-xl overflow-hidden shadow-inner relative mt-4">
      <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
        <div className="text-[10px] font-mono font-bold text-zinc-300 uppercase tracking-widest bg-zinc-950/80 px-2 py-1 rounded border border-zinc-800/50 backdrop-blur-sm">
          Real-time Interaction Graph
        </div>
      </div>
      <div ref={containerRef} className="w-full h-[300px]" />
    </div>
  );
};
