/**
 * Graph Transformers
 *
 * Converts between Editor Graph Model (React Flow) and Canonical Workflow Model.
 * This layer ensures clean separation between UI concerns and domain logic.
 */

import type { Node, Edge } from '@xyflow/react'
import type {
  WorkflowDefinition,
  WorkflowStep,
  WorkflowLink,
  ConditionExpression,
} from '@workflow-builder/shared-types'
import { createEmptyWorkflowDefinition, createWorkflowStep, createWorkflowLink } from '@workflow-builder/shared-types'

/**
 * Extract domain-relevant config from node data
 * Filters out editor-only metadata
 */
function extractNodeConfig(data: Record<string, unknown>): Record<string, unknown> {
  const editorKeys = ['_color', '_validationErrors', '_validationWarnings', 'selected', 'dragging', 'hidden', 'nodeType']
  const config: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(data)) {
    if (!editorKeys.includes(key)) {
      config[key] = value
    }
  }

  return config
}

/**
 * Determine the transition kind for a link based on edge and node context
 */
function determineTransitionKind(
  edge: Edge,
  sourceNode?: Node<Record<string, unknown>>
): { type: WorkflowLink['type']; condition?: ConditionExpression } {
  const sourcePortId = edge.sourceHandle

  // Error transitions
  if (sourcePortId === 'error' || sourcePortId?.includes('error')) {
    return { type: 'error' }
  }

  // Check if source is a condition node
  const nodeType = sourceNode?.data?.nodeType as string
  if (nodeType?.startsWith('logic:') && sourceNode) {
    // If/Else conditions
    if (nodeType === 'logic:if-else') {
      if (sourcePortId === 'true') {
        return {
          type: 'default',
          condition: {
            language: 'jsonata',
            expression: (sourceNode.data?.condition as string) || '',
            description: 'True branch',
          },
        }
      }
      if (sourcePortId === 'false') {
        return {
          type: 'default',
          condition: {
            language: 'jsonata',
            expression: `not(${String(sourceNode.data?.condition || '')})`,
            description: 'False branch',
          },
        }
      }
    }

    // Switch cases
    if (nodeType === 'logic:switch') {
      return {
        type: 'default',
        condition: {
          language: 'jsonata',
          expression:
            sourcePortId === 'default'
              ? 'true'
              : `${String(sourceNode.data?.expression || '$')} = "${sourcePortId}"`,
          description: sourcePortId === 'default' ? 'Default case' : `Case: ${sourcePortId}`,
        },
      }
    }
  }

  // Default transition
  return { type: 'default' }
}

/**
 * Convert a React Flow node to a canonical WorkflowStep
 */
export function flowNodeToWorkflowStep(node: Node<Record<string, unknown>>): WorkflowStep {
  const nodeType = node.data?.nodeType as string || node.type || 'unknown'
  const label = (node.data?.label as string) || nodeType

  return createWorkflowStep(
    node.id,
    nodeType,
    label,
    extractNodeConfig(node.data || {})
  )
}

/**
 * Convert a React Flow edge to a canonical WorkflowLink
 */
export function flowEdgeToWorkflowLink(
  edge: Edge,
  nodes: Node<Record<string, unknown>>[]
): WorkflowLink {
  const sourceNode = nodes.find(n => n.id === edge.source)
  const { type, condition } = determineTransitionKind(edge, sourceNode)

  return createWorkflowLink(
    edge.id,
    edge.source,
    edge.target,
    {
      sourcePortId: edge.sourceHandle || undefined,
      targetPortId: edge.targetHandle || undefined,
      type,
      condition,
      metadata: {
        // Preserve editor-specific edge styling for round-trip conversion
        _editorLabel: edge.label,
        _editorAnimated: edge.animated,
      },
    }
  )
}

/**
 * Convert editor graph to canonical workflow definition
 */
export function editorGraphToWorkflowDefinition(
  nodes: Node<Record<string, unknown>>[],
  edges: Edge[],
  options: {
    id?: string
    name?: string
    version?: string
    description?: string
  } = {}
): WorkflowDefinition {
  // Find start node (trigger)
  const startNode = nodes.find(n => {
    const nodeType = n.data?.nodeType as string
    return nodeType?.startsWith('trigger:')
  })

  if (!startNode) {
    throw new Error('Workflow must have at least one trigger node')
  }

  // Convert nodes to steps
  const steps = nodes.map(flowNodeToWorkflowStep)

  // Add position hints to steps for editor restoration
  nodes.forEach((node, index) => {
    if (steps[index]) {
      steps[index].position = {
        x: node.position.x,
        y: node.position.y,
      }
    }
  })

  // Convert edges to links
  const links = edges.map(edge => flowEdgeToWorkflowLink(edge, nodes))

  // Create workflow definition
  const workflow = createEmptyWorkflowDefinition(
    options.id || `workflow-${Date.now()}`,
    options.name || 'New Workflow'
  )

  return {
    ...workflow,
    version: options.version || '1.0.0',
    description: options.description,
    steps,
    links,
    startStepId: startNode?.id || (nodes[0]?.id ?? ''),
  }
}

/**
 * Convert a canonical WorkflowStep to editor FlowNode data
 */
export function workflowStepToFlowNodeData(step: WorkflowStep): Record<string, unknown> {
  return {
    ...step.config,
    label: step.name,
    nodeType: step.type,
  }
}

/**
 * Create a FlowNode from a WorkflowStep with position
 */
export function workflowStepToFlowNode(
  step: WorkflowStep,
  overrides: Partial<Node<Record<string, unknown>>> = {}
): Node<Record<string, unknown>> {
  return {
    id: step.id,
    type: step.type,
    position: step.position || { x: 0, y: 0 },
    data: workflowStepToFlowNodeData(step),
    ...overrides,
  }
}

/**
 * Convert a canonical WorkflowLink to editor Edge data
 */
export function workflowLinkToFlowEdge(link: WorkflowLink): Edge {
  const edge: Edge = {
    id: link.id,
    source: link.sourceStepId,
    target: link.targetStepId,
    sourceHandle: link.sourcePortId || null,
    targetHandle: link.targetPortId || null,
    type: 'smoothstep',
  }

  // Restore editor styling if available
  if (link.metadata?._editorAnimated) {
    edge.animated = true
  }
  if (link.metadata?._editorLabel) {
    edge.label = link.metadata._editorLabel as string
  }

  // Style based on link type
  if (link.type === 'error') {
    edge.style = { stroke: '#ef4444' }
  }

  return edge
}

/**
 * Convert canonical workflow definition to editor graph
 */
export function workflowDefinitionToEditorGraph(
  workflow: WorkflowDefinition
): {
  nodes: Node<Record<string, unknown>>[]
  edges: Edge[]
} {
  const nodes = workflow.steps.map(step =>
    workflowStepToFlowNode(step)
  )

  const edges = workflow.links.map(link =>
    workflowLinkToFlowEdge(link)
  )

  return { nodes, edges }
}

/**
 * Calculate graph bounds for auto-layout or export
 */
export function calculateGraphBounds(
  nodes: Node<Record<string, unknown>>[]
): { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number } {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 }
  }

  const positions = nodes.map(n => n.position)
  const minX = Math.min(...positions.map(p => p.x))
  const minY = Math.min(...positions.map(p => p.y))
  const maxX = Math.max(...positions.map(p => p.x))
  const maxY = Math.max(...positions.map(p => p.y))

  // Add some padding for node sizes
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX + 200,
    height: maxY - minY + 100,
  }
}

/**
 * Center viewport on graph
 */
export function centerViewportOnGraph(
  nodes: Node<Record<string, unknown>>[]
): { x: number; y: number; zoom: number } {
  const bounds = calculateGraphBounds(nodes)

  return {
    x: bounds.minX + bounds.width / 2,
    y: bounds.minY + bounds.height / 2,
    zoom: 1,
  }
}

export default {
  flowNodeToWorkflowStep,
  flowEdgeToWorkflowLink,
  editorGraphToWorkflowDefinition,
  workflowStepToFlowNode,
  workflowLinkToFlowEdge,
  workflowDefinitionToEditorGraph,
  calculateGraphBounds,
  centerViewportOnGraph,
}
