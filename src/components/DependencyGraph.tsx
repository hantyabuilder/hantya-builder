import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface DependencyGraphProps {
  dependencyMap: Record<string, string[]>;
  reverseMap: Record<string, string[]>;
  treeFiles: string[]; // To find orphaned files
}

export const DependencyGraph: React.FC<DependencyGraphProps> = ({ dependencyMap, reverseMap, treeFiles }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = 400;

    d3.select(containerRef.current).selectAll('*').remove();

    const svg = d3.select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .style('background', 'transparent');

    const nodes: any[] = [];
    const links: any[] = [];
    const nodeSet = new Set<string>();

    Object.entries(dependencyMap).forEach(([source, targets]) => {
      nodeSet.add(source);
      targets.forEach(target => {
        nodeSet.add(target);
        links.push({ source, target });
      });
    });

    Object.entries(reverseMap).forEach(([target, sources]) => {
      nodeSet.add(target);
      sources.forEach(source => {
        nodeSet.add(source);
        if (!links.find(l => l.source === source && l.target === target)) {
          links.push({ source, target });
        }
      });
    });

    treeFiles.forEach(f => {
        if (f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js') || f.endsWith('.jsx')) {
            nodeSet.add(f);
        }
    });

    // Check for circular dependencies
    const isCircular = (source: string, target: string) => {
        // simple 1-step cycle check
        return dependencyMap[target]?.includes(source) || reverseMap[source]?.includes(target);
    };

    nodeSet.forEach(id => {
      nodes.push({ id });
    });

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d: any) => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2));

    const link = svg.append('g')
      .selectAll('line')
      .data(links)
      .enter().append('line')
      .attr('stroke', (d: any) => isCircular(d.source.id, d.target.id) ? '#f43f5e' : '#4f46e5')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', (d: any) => isCircular(d.source.id, d.target.id) ? 2 : 1)
      .attr('marker-end', (d: any) => isCircular(d.source.id, d.target.id) ? 'url(#arrow-red)' : 'url(#arrow)');

    svg.append('defs').selectAll('marker')
      .data(['arrow', 'arrow-red'])
      .enter().append('marker')
      .attr('id', String)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 15)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('fill', d => d === 'arrow-red' ? '#f43f5e' : '#4f46e5')
      .attr('d', 'M0,-5L10,0L0,5');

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
        
    const isOrphan = (id: string) => {
        return (!dependencyMap[id] || dependencyMap[id].length === 0) && (!reverseMap[id] || reverseMap[id].length === 0);
    };

    node.append('circle')
      .attr('r', 5)
      .attr('fill', (d: any) => isOrphan(d.id) ? '#fbbf24' : '#a8a29e');

    node.append('text')
      .text((d: any) => d.id.split('/').pop())
      .attr('x', 8)
      .attr('y', 3)
      .style('font-size', '10px')
      .style('font-family', 'monospace')
      .style('fill', (d: any) => isOrphan(d.id) ? '#fbbf24' : '#e7e5e4');

    node.append('title')
      .text((d: any) => d.id + (isOrphan(d.id) ? ' (Orphaned)' : ''));

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node
        .attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [dependencyMap, reverseMap, treeFiles]);

  return <div ref={containerRef} className="w-full bg-zinc-950/50 border border-zinc-800/50 rounded-lg overflow-hidden" />;
};
