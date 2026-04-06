/**
 * Workflow Validation Engine
 *
 * Provides comprehensive validation across three layers:
 * 1. Graph Validation - Structural checks on the workflow graph
 * 2. Node Schema Validation - JSON Schema validation for node data
 * 3. Node-specific Semantic Validation - Custom validation rules per node type
 */

import type { Node, Edge } from '@xyflow/react'
import Ajv from 'ajv'
import type { NodeValidationContext } from '@workflow-builder/shared-types'
import type { UINodeDefinition } from '../registry/NodeRegistry'
import { getNodeRegistry } from '../registry'

const ajv = new Ajv({ allErrors: true, strict: false })

/**
 * Validation issue with location information
 */
export interface ValidationIssueWithLocation {
  level: 'error' | 'warning'
  code: string
  message: string
  nodeId?: string
  edgeId?: string
  field?: string
}

/**
 * Complete validation result
 */
export interface WorkflowValidationResult {
  valid: boolean
  errors: ValidationIssueWithLocation[]
  warnings: ValidationIssueWithLocation[]
  issues: ValidationIssueWithLocation[]
}

/**
 * Validate a complete workflow
 */
export function validateWorkflow(
  nodes: Node<Record<string, unknown>>[],
  edges: Edge[]
): WorkflowValidationResult {
  const allIssues: ValidationIssueWithLocation[] = []

  // Layer 1: Graph Validation
  const graphIssues = validateGraphStructure(nodes, edges)
  allIssues.push(...graphIssues)

  // Layer 2 & 3: Node Validation (Schema + Semantic)
  for (const node of nodes) {
    const nodeIssues = validateNode(node, nodes, edges)
    allIssues.push(...nodeIssues)
  }

  // Layer 1: Edge Validation
  const edgeIssues = validateEdges(edges, nodes)
  allIssues.push(...edgeIssues)

  const errors = allIssues.filter((i) => i.level === 'error')
  const warnings = allIssues.filter((i) => i.level === 'warning')

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    issues: allIssues,
  }
}

/**
 * Layer 1: Graph Structure Validation
 */
function validateGraphStructure(
  nodes: Node<Record<string, unknown>>[],
  edges: Edge[]
): ValidationIssueWithLocation[] {
  const issues: ValidationIssueWithLocation[] = []

  // Must have at least one node
  if (nodes.length === 0) {
    issues.push({
      level: 'error',
      code: 'GRAPH_NO_NODES',
      message: 'Workflow must contain at least one node',
    })
    return issues
  }

  // Must have exactly one start node (trigger)
  const startNodes = nodes.filter((n) => (n.data?.nodeType as string)?.startsWith('trigger:'))
  if (startNodes.length === 0) {
    issues.push({
      level: 'error',
      code: 'GRAPH_NO_START',
      message: 'Workflow must have at least one trigger node',
    })
  } else if (startNodes.length > 1) {
    startNodes.forEach((node, index) => {
      if (index > 0) {
        issues.push({
          level: 'warning',
          code: 'GRAPH_MULTIPLE_STARTS',
          message: 'Multiple trigger nodes detected. Only the first will be used.',
          nodeId: node.id,
        })
      }
    })
  }

  // Should have at least one end node
  const endNodes = nodes.filter((n) => {
    const nodeType = n.data?.nodeType as string
    return nodeType?.startsWith('end:') || nodeType === 'flow:end'
  })
  if (endNodes.length === 0) {
    issues.push({
      level: 'warning',
      code: 'GRAPH_NO_END',
      message: 'Workflow has no end node',
    })
  }

  // Check for isolated nodes (no connections)
  const connectedNodeIds = new Set<string>()
  edges.forEach((edge) => {
    connectedNodeIds.add(edge.source)
    connectedNodeIds.add(edge.target)
  })

  // Start nodes don't need incoming connections
  nodes.forEach((node) => {
    const isStartNode = (node.data?.nodeType as string)?.startsWith('trigger:')
    const hasConnections = connectedNodeIds.has(node.id)

    if (!isStartNode && !hasConnections) {
      issues.push({
        level: 'warning',
        code: 'GRAPH_ISOLATED_NODE',
        message: 'Node has no connections',
        nodeId: node.id,
      })
    }
  })

  return issues
}

/**
 * Validate edges
 */
function validateEdges(
  edges: Edge[],
  nodes: Node<Record<string, unknown>>[]
): ValidationIssueWithLocation[] {
  const issues: ValidationIssueWithLocation[] = []
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))

  // Check for invalid edge references
  edges.forEach((edge) => {
    if (!nodeMap.has(edge.source)) {
      issues.push({
        level: 'error',
        code: 'EDGE_INVALID_SOURCE',
        message: `Edge references non-existent source node: ${edge.source}`,
        edgeId: edge.id,
      })
    }
    if (!nodeMap.has(edge.target)) {
      issues.push({
        level: 'error',
        code: 'EDGE_INVALID_TARGET',
        message: `Edge references non-existent target node: ${edge.target}`,
        edgeId: edge.id,
      })
    }
  })

  // Check for duplicate edges
  const edgePairs = new Set<string>()
  edges.forEach((edge) => {
    const pairKey = `${edge.source}->${edge.target}`
    if (edgePairs.has(pairKey)) {
      issues.push({
        level: 'warning',
        code: 'EDGE_DUPLICATE',
        message: 'Duplicate connection between nodes',
        edgeId: edge.id,
      })
    }
    edgePairs.add(pairKey)
  })

  return issues
}

/**
 * Layer 2 & 3: Validate a single node
 */
function validateNode(
  node: Node<Record<string, unknown>>,
  allNodes: Node<Record<string, unknown>>[],
  allEdges: Edge[]
): ValidationIssueWithLocation[] {
  const issues: ValidationIssueWithLocation[] = []
  const registry = getNodeRegistry()
  const nodeDef = registry.get(node.data?.nodeType as string)

  if (!nodeDef) {
    issues.push({
      level: 'error',
      code: 'NODE_UNKNOWN_TYPE',
      message: `Unknown node type: ${String(node.data?.nodeType)}`,
      nodeId: node.id,
    })
    return issues
  }

  // Layer 2: Schema Validation
  const schemaIssues = validateNodeSchema(node, nodeDef)
  issues.push(...schemaIssues)

  // Layer 3: Node-specific Semantic Validation
  const semanticIssues = validateNodeSemantics(node, nodeDef, allEdges)
  issues.push(...semanticIssues)

  // Call custom validation if defined in node definition
  if (nodeDef.validate) {
    const context: NodeValidationContext = {
      nodeId: node.id,
      nodeType: node.data?.nodeType as string,
      data: node.data || {},
      workflow: {
        steps: allNodes.map((n) => ({
          id: n.id,
          type: String(n.data?.nodeType),
          name: String(n.data?.label || n.id),
        })),
        links: allEdges.map((e) => ({
          id: e.id,
          sourceStepId: e.source,
          targetStepId: e.target,
        })),
      },
    }

    try {
      const customIssues = nodeDef.validate(context)
      customIssues.forEach((issue) => {
        issues.push({
          level: issue.severity === 'error' ? 'error' : 'warning',
          code: issue.code,
          message: issue.message,
          nodeId: node.id,
          field: issue.path,
        })
      })
    } catch (err) {
      issues.push({
        level: 'error',
        code: 'NODE_VALIDATION_ERROR',
        message: err instanceof Error ? err.message : 'Custom validation failed',
        nodeId: node.id,
      })
    }
  }

  return issues
}

/**
 * Layer 2: JSON Schema Validation
 */
function validateNodeSchema(
  node: Node<Record<string, unknown>>,
  nodeDef: UINodeDefinition
): ValidationIssueWithLocation[] {
  const issues: ValidationIssueWithLocation[] = []
  const schema = nodeDef.editor.formSchema

  try {
    const validate = ajv.compile(schema)
    const valid = validate(node.data || {})

    if (!valid && validate.errors) {
      validate.errors.forEach((err) => {
        const field = err.instancePath?.replace(/^\//, '') || 'data'
        issues.push({
          level: 'error',
          code: 'SCHEMA_VALIDATION',
          message: err.message || 'Validation failed',
          nodeId: node.id,
          field,
        })
      })
    }
  } catch (err) {
    issues.push({
      level: 'error',
      code: 'SCHEMA_ERROR',
      message: err instanceof Error ? err.message : 'Schema validation error',
      nodeId: node.id,
    })
  }

  return issues
}

/**
 * Layer 3: Semantic Validation
 */
function validateNodeSemantics(
  node: Node<Record<string, unknown>>,
  nodeDef: UINodeDefinition,
  allEdges: Edge[]
): ValidationIssueWithLocation[] {
  const issues: ValidationIssueWithLocation[] = []
  const nodeType = node.data?.nodeType as string
  const data = node.data || {}

  // Action node validation
  if (nodeType?.startsWith('action:')) {
    // HTTP action validation
    if (nodeType === 'action:http') {
      if (!data.method) {
        issues.push({
          level: 'error',
          code: 'HTTP_NO_METHOD',
          message: 'HTTP action requires a method',
          nodeId: node.id,
          field: 'method',
        })
      }
      if (!data.url) {
        issues.push({
          level: 'error',
          code: 'HTTP_NO_URL',
          message: 'HTTP action requires a URL',
          nodeId: node.id,
          field: 'url',
        })
      }
      // Validate URL format if provided
      if (data.url && typeof data.url === 'string') {
        try {
          new URL(data.url)
        } catch {
          // Allow relative URLs and template expressions
          if (!data.url.startsWith('/') && !data.url.includes('{{')) {
            issues.push({
              level: 'warning',
              code: 'HTTP_INVALID_URL',
              message: 'URL may be invalid',
              nodeId: node.id,
              field: 'url',
            })
          }
        }
      }
    }
  }

  // Condition node validation
  if (nodeType?.startsWith('logic:')) {
    if (nodeType === 'logic:if-else') {
      if (!data.condition) {
        issues.push({
          level: 'error',
          code: 'CONDITION_NO_EXPRESSION',
          message: 'If/Else node requires a condition expression',
          nodeId: node.id,
          field: 'condition',
        })
      }

      // Check if condition node has at least 2 outgoing paths
      const outgoingEdges = allEdges.filter((e) => e.source === node.id)
      if (outgoingEdges.length < 2) {
        issues.push({
          level: 'warning',
          code: 'CONDITION_SINGLE_PATH',
          message: 'Condition node should have at least two outgoing paths (true/false)',
          nodeId: node.id,
        })
      }
    }

    if (nodeType === 'logic:switch') {
      if (!data.expression) {
        issues.push({
          level: 'error',
          code: 'SWITCH_NO_EXPRESSION',
          message: 'Switch node requires an expression',
          nodeId: node.id,
          field: 'expression',
        })
      }
    }
  }

  // Database validation
  if (nodeType === 'action:database') {
    if (!data.connection) {
      issues.push({
        level: 'error',
        code: 'DB_NO_CONNECTION',
        message: 'Database action requires a connection',
        nodeId: node.id,
        field: 'connection',
      })
    }
    if (!data.sql) {
      issues.push({
        level: 'error',
        code: 'DB_NO_SQL',
        message: 'Database action requires a SQL query',
        nodeId: node.id,
        field: 'sql',
      })
    }
  }

  // Check node connectivity rules
  const incomingEdges = allEdges.filter((e) => e.target === node.id)
  const outgoingEdges = allEdges.filter((e) => e.source === node.id)

  // Nodes that can't start should have at least one incoming edge
  if (!nodeDef.graph.canStart && incomingEdges.length === 0) {
    issues.push({
      level: 'error',
      code: 'NODE_NO_INPUT',
      message: 'Node requires at least one incoming connection',
      nodeId: node.id,
    })
  }

  // Nodes that can't end should have at least one outgoing edge
  if (!nodeDef.graph.canEnd && outgoingEdges.length === 0) {
    issues.push({
      level: 'warning',
      code: 'NODE_NO_OUTPUT',
      message: 'Node has no outgoing connections',
      nodeId: node.id,
    })
  }

  return issues
}

/**
 * Get issues for a specific node
 */
export function getNodeIssues(
  nodeId: string,
  result: WorkflowValidationResult
): ValidationIssueWithLocation[] {
  return result.issues.filter((i) => i.nodeId === nodeId)
}

/**
 * Get issues for a specific edge
 */
export function getEdgeIssues(
  edgeId: string,
  result: WorkflowValidationResult
): ValidationIssueWithLocation[] {
  return result.issues.filter((i) => i.edgeId === edgeId)
}

/**
 * Check if a specific field has errors
 */
export function getFieldIssues(
  nodeId: string,
  field: string,
  result: WorkflowValidationResult
): ValidationIssueWithLocation[] {
  return result.issues.filter((i) => i.nodeId === nodeId && i.field === field)
}

export default validateWorkflow
