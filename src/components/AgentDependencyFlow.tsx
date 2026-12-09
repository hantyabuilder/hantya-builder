import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface AgentNode {
  id: string;
  label: string;
  group: string;
  status: 'idle' | 'working' | 'error';
}

interface AgentLink {
  source: string;
  target: string;
  value: number;
  active: boolean;
}

export const AgentDependencyFlow: React.FC<{ telemetry: Record<string, any> }> = ({ telemetry }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = 350;

    d3.select(containerRef.current).selectAll('*').remove();

    const svg = d3.select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .style('background', 'transparent');

    const isWorking = (agentId: string) => telemetry[agentId]?.cpu > 5;

    const nodes: AgentNode[] = [
      { id: 'coordinator', label: 'Coordinator', group: 'core', status: 'working' },
      { id: 'ui_agent', label: 'UI Agent', group: 'frontend', status: isWorking('ui_agent') ? 'working' : 'idle' },
      { id: 'backend_agent', label: 'Backend Agent', group: 'backend', status: isWorking('backend_agent') ? 'working' : 'idle' },
      { id: 'qa_agent', label: 'QA Agent', group: 'testing', status: isWorking('qa_agent') ? 'working' : 'idle' },
      { id: 'security_agent', label: 'Security Agent', group: 'security', status: isWorking('security_agent') ? 'working' : 'idle' },
    ];

    const links: AgentLink[] = [
      { source: 'coordinator', target: 'ui_agent', value: 1, active: isWorking('ui_agent') },
      { source: 'coordinator', target: 'backend_agent', value: 1, active: isWorking('backend_agent') },
      { source: 'backend_agent', target: 'qa_agent', value: 1, active: isWorking('backend_agent') && isWorking('qa_agent') },
      { source: 'ui_agent', target: 'qa_agent', value: 1, active: isWorking('ui_agent') && isWorking('qa_agent') },
      { source: 'qa_agent', target: 'security_agent', value: 1, active: isWorking('qa_agent') && isWorking('security_agent') },
      { source: 'security_agent', target: 'coordinator', value: 1, active: isWorking('security_agent') },
    ];

    const simulation = d3.forceSimulation(nodes as any)
      .force('link', d3.forceLink(links).id((d: any) => d.id).distance(120))
      .force('charge', d3.forceManyBody().strength(-800))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(40));

    // Defs for arrows
    svg.append('defs').selectAll('marker')
      .data(['arrow-idle', 'arrow-active'])
      .enter().append('marker')
      .attr('id', String)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 22)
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

    const getNodeColor = (d: AgentNode) => {
        if (d.id === 'coordinator') return '#3b82f6';
        if (d.id === 'ui_agent') return '#a855f7';
        if (d.id === 'backend_agent') return '#10b981';
        if (d.id === 'qa_agent') return '#f59e0b';
        if (d.id === 'security_agent') return '#f43f5e';
        return '#71717a';
    };

    node.append('circle')
      .attr('r', 16)
      .attr('fill', (d) => d.status === 'working' ? getNodeColor(d) : '#18181b')
      .attr('stroke', (d) => getNodeColor(d))
      .attr('stroke-width', 2);

    node.append('text')
      .text((d) => d.label)
      .attr('dy', 28)
      .attr('text-anchor', 'middle')
      .style('font-size', '10px')
      .style('font-family', 'monospace')
      .style('font-weight', 'bold')
      .style('fill', '#e4e4e7');

    node.append('text')
      .text((d) => d.status.toUpperCase())
      .attr('dy', 40)
      .attr('text-anchor', 'middle')
      .style('font-size', '8px')
      .style('font-family', 'monospace')
      .style('fill', (d) => d.status === 'working' ? '#a855f7' : '#71717a');

    simulation.on('tick', () => {
      link.attr('d', (d: any) => {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy);
        // Curve the lines slightly for better visibility of bidirectional or overlapping links
        return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
      });

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [telemetry]);

  return (
    <div className="bg-zinc-950/40 border border-zinc-800/60 rounded-xl overflow-hidden shadow-inner relative">
      <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
        <div className="text-[10px] font-mono font-bold text-zinc-300 uppercase tracking-widest bg-zinc-950/80 px-2 py-1 rounded border border-zinc-800/50 backdrop-blur-sm">
          Inter-Agent Dependency Flow
        </div>
      </div>
      <div ref={containerRef} className="w-full h-[350px]" />
    </div>
  );
};
