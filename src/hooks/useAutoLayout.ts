import { useCallback } from 'react';
import * as dagre from '@dagrejs/dagre';
import { WorkflowNode, WorkflowEdge } from '../types';

interface LayoutOptions {
  direction?: 'horizontal' | 'vertical';
  nodeWidth?: number;
  nodeHeight?: number;
  spacingX?: number;
  spacingY?: number;
  align?: 'UL' | 'UR' | 'DL' | 'DR' | undefined;
}

export function useAutoLayout() {
  const autoLayout = useCallback((
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
    options: LayoutOptions = {}
  ): WorkflowNode[] => {
    const {
      direction = 'horizontal',
      nodeWidth = 180,
      nodeHeight = 80,
      spacingX = 250,
      spacingY = 150,
      align = undefined,
    } = options;

    if (nodes.length === 0) return nodes;

    // Create a new directed graph
    const g = new dagre.graphlib.Graph();

    // Set graph layout options
    g.setGraph({
      rankdir: direction === 'horizontal' ? 'LR' : 'TB',
      nodesep: spacingY,
      ranksep: spacingX,
      align,
      marginx: 50,
      marginy: 50,
    });

    g.setDefaultEdgeLabel(() => ({}));

    // Add nodes to the graph with their dimensions
    nodes.forEach((node) => {
      const width = (node.style?.width as number) || nodeWidth;
      const height = (node.style?.height as number) || nodeHeight;
      g.setNode(node.id, { width, height });
    });

    // Add edges to the graph
    edges.forEach((edge) => {
      if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
        g.setEdge(edge.source, edge.target);
      }
    });

    // Run the Dagre layout algorithm
    dagre.layout(g);

    // Extract the layouted positions
    return nodes.map((node) => {
      const layoutedNode = g.node(node.id);
      if (!layoutedNode) return node;

      return {
        ...node,
        position: {
          x: layoutedNode.x - layoutedNode.width / 2,
          y: layoutedNode.y - layoutedNode.height / 2,
        },
      };
    });
  }, []);

  return { autoLayout };
}
