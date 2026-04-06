/**
 * Graph Transformation Utilities
 *
 * Functions to convert between Editor Graph (UI model) and
 * Canonical Workflow Model (domain model).
 *
 * These transformations are bidirectional:
 * - editor -> canonical: For persistence and DSL export
 * - canonical -> editor: For loading and editing
 */

import type { FlowNode, FlowEdge, EditorGraph } from '../models/editor-graph.js';
import type {
  WorkflowDefinition,
  WorkflowStep,
  WorkflowLink,
  PositionHint,
} from '../models/workflow.js';
import type { NodeDefinition } from '../registry/node-definition.js';

// ============================================================================
// Editor -> Canonical Transformations
// ============================================================================

/**
 * Convert a FlowNode to a WorkflowStep
 */
export function flowNodeToWorkflowStep(
  node: FlowNode,
  nodeDef?: NodeDefinition
): WorkflowStep {
  const { id, type, label, data, position } = node;

  // Extract node-specific config (excluding common UI fields)
  const { label: _, ...nodeConfig } = data;

  const step: WorkflowStep = {
    id,
    type,
    name: label,
    config: nodeConfig,
    position: position ? { x: position.x, y: position.y } : undefined,
    canStart: nodeDef?.graph.canStart ?? false,
    canEnd: nodeDef?.graph.canEnd ?? false,
  };

  // Add timeout and retry if present
  if (data.timeout !== undefined) {
    step.timeout = data.timeout as number;
  }

  if (data.retry !== undefined) {
    const retry = data.retry as { maxAttempts: number; delay: number };
    step.retryPolicy = {
      maxAttempts: retry.maxAttempts,
      delay: retry.delay,
    };
  }

  // Add input/output ports from node definition
  if (nodeDef) {
    const portProps = { config: data };

    if (typeof nodeDef.graph.inputs === 'function') {
      step.inputs = nodeDef.graph.inputs(portProps);
    } else {
      step.inputs = nodeDef.graph.inputs;
    }

    if (typeof nodeDef.graph.outputs === 'function') {
      step.outputs = nodeDef.graph.outputs(portProps);
    } else {
      step.outputs = nodeDef.graph.outputs;
    }
  }

  return step;
}

/**
 * Convert a FlowEdge to a WorkflowLink
 */
export function flowEdgeToWorkflowLink(edge: FlowEdge): WorkflowLink {
  return {
    id: edge.id,
    sourceStepId: edge.sourceId,
    sourcePortId: edge.sourcePortId,
    targetStepId: edge.targetId,
    targetPortId: edge.targetPortId,
    condition: edge.label
      ? {
          language: 'simple',
          expression: edge.label,
        }
      : undefined,
    type: 'default',
  };
}

/**
 * Convert an EditorGraph to a WorkflowDefinition
 */
export function editorGraphToWorkflowDefinition(
  graph: EditorGraph,
  options: {
    id?: string;
    name?: string;
    version?: string;
    nodeDefs?: Map<string, NodeDefinition>;
  } = {}
): WorkflowDefinition {
  const now = new Date().toISOString();

  // Find start node
  const startNode = graph.nodes.find((n) => {
    const nodeDef = options.nodeDefs?.get(n.type);
    return nodeDef?.graph.canStart ?? n.type === 'start';
  });

  const steps = graph.nodes.map((node) =>
    flowNodeToWorkflowStep(node, options.nodeDefs?.get(node.type))
  );

  const links = graph.edges.map(flowEdgeToWorkflowLink);

  return {
    id: options.id ?? `workflow-${Date.now()}`,
    name: options.name ?? 'Untitled Workflow',
    version: options.version ?? '1.0.0',
    schemaVersion: '1.0',
    steps,
    links,
    startStepId: startNode?.id ?? (steps[0]?.id || ''),
    createdAt: now,
    updatedAt: now,
  };
}

// ============================================================================
// Canonical -> Editor Transformations
// ============================================================================

/**
 * Convert a WorkflowStep to a FlowNode
 */
export function workflowStepToFlowNode(step: WorkflowStep): FlowNode {
  const { id, type, name, config, position } = step;

  return {
    id,
    type,
    label: name,
    position: position ?? { x: 0, y: 0 },
    data: {
      label: name,
      ...config,
    },
    draggable: true,
    selectable: true,
    connectable: true,
  };
}

/**
 * Convert a WorkflowLink to a FlowEdge
 */
export function workflowLinkToFlowEdge(link: WorkflowLink): FlowEdge {
  return {
    id: link.id,
    sourceId: link.sourceStepId,
    targetId: link.targetStepId,
    sourcePortId: link.sourcePortId,
    targetPortId: link.targetPortId,
    label: link.condition?.expression,
    type: 'bezier',
    animated: link.type === 'error',
  };
}

/**
 * Convert a WorkflowDefinition to an EditorGraph
 */
export function workflowDefinitionToEditorGraph(
  workflow: WorkflowDefinition
): EditorGraph {
  return {
    nodes: workflow.steps.map(workflowStepToFlowNode),
    edges: workflow.links.map(workflowLinkToFlowEdge),
    viewport: { x: 0, y: 0, zoom: 1 },
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Calculate the bounding box of all nodes in a graph
 */
export function calculateGraphBounds(
  nodes: FlowNode[]
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  if (nodes.length === 0) return null;

  const positions = nodes.map((n) => n.position);
  return {
    minX: Math.min(...positions.map((p) => p.x)),
    minY: Math.min(...positions.map((p) => p.y)),
    maxX: Math.max(...positions.map((p) => p.x)),
    maxY: Math.max(...positions.map((p) => p.y)),
  };
}

/**
 * Center the viewport on the graph
 */
export function centerViewportOnGraph(
  graph: EditorGraph,
  canvasWidth: number,
  canvasHeight: number
): EditorGraph {
  const bounds = calculateGraphBounds(graph.nodes);
  if (!bounds) return graph;

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  return {
    ...graph,
    viewport: {
      x: canvasWidth / 2 - centerX,
      y: canvasHeight / 2 - centerY,
      zoom: 1,
    },
  };
}

/**
 * Auto-layout nodes in a simple grid pattern
 */
export function autoLayoutNodes(
  nodes: FlowNode[],
  options: {
    columns?: number;
    xSpacing?: number;
    ySpacing?: number;
    startX?: number;
    startY?: number;
  } = {}
): FlowNode[] {
  const { columns = 3, xSpacing = 200, ySpacing = 100, startX = 50, startY = 50 } = options;

  return nodes.map((node, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);

    return {
      ...node,
      position: {
        x: startX + col * xSpacing,
        y: startY + row * ySpacing,
      },
    };
  });
}
