import { create } from 'zustand'
import type { Node, Edge, XYPosition, Connection } from '@xyflow/react'
import type { WorkflowDefinition } from '@workflow-builder/shared-types'
import { getNodeRegistry } from '../core/registry'
import {
  validateWorkflow,
  type WorkflowValidationResult,
} from '../core/validation/ValidationEngine'
import { workflowDefinitionToEditorGraph } from '../core/transforms/GraphTransformers'
import { autoLayout, needsAutoLayout } from '../core/layout/AutoLayout'

interface UIData {
  label?: string
  nodeType: string
  description?: string
  _validationErrors?: string[]
  _validationWarnings?: string[]
  [key: string]: unknown
}

interface WorkflowState {
  nodes: Node<UIData>[]
  edges: Edge[]
  selectedNodeId: string | null
  selectedEdgeId: string | null
  viewport: { x: number; y: number; zoom: number }
  workflowId: string
  workflowName: string
  workflowVersion: string
  isDirty: boolean
  validationResult: WorkflowValidationResult
  autoValidate: boolean
}

interface WorkflowActions {
  addNode: (type: string, position: XYPosition, data?: Partial<UIData>) => Node<UIData> | null
  updateNodeData: (id: string, data: Partial<UIData>) => void
  updateNodePosition: (id: string, position: XYPosition) => void
  removeNode: (id: string) => void
  removeNodes: (ids: string[]) => void
  duplicateNode: (id: string) => void
  addEdge: (source: string, target: string, options?: Partial<Edge>) => void
  removeEdge: (id: string) => void
  removeEdges: (ids: string[]) => void
  updateEdge: (id: string, updates: Partial<Edge>) => void
  onConnect: (connection: Connection) => void
  selectNode: (id: string | null) => void
  selectEdge: (id: string | null) => void
  clearSelection: () => void
  setViewport: (viewport: { x: number; y: number; zoom: number }) => void
  setWorkflowName: (name: string) => void
  setWorkflowMetadata: (metadata: { id?: string; name?: string; version?: string }) => void
  markDirty: (dirty?: boolean) => void
  clearWorkflow: () => void
  validate: () => WorkflowValidationResult
  setAutoValidate: (enabled: boolean) => void
  loadWorkflow: (workflow: WorkflowDefinition) => void
}

type WorkflowStore = WorkflowState & WorkflowActions

function generateId(type: string): string {
  return `${type.replace(/:/g, '-')}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function getNodeColor(type: string): { bg: string; border: string; text: string } {
  const category = type.split(':')[0]
  switch (category) {
    case 'trigger':
      return { bg: '#dbeafe', border: '#3b82f6', text: '#1e40af' }
    case 'action':
      return { bg: '#d1fae5', border: '#10b981', text: '#065f46' }
    case 'logic':
      return { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' }
    case 'flow':
      return { bg: '#ccfbf1', border: '#14b8a6', text: '#115e59' }
    case 'integration':
      return { bg: '#fce7f3', border: '#ec4899', text: '#9d174d' }
    default:
      return { bg: '#f3f4f6', border: '#6b7280', text: '#374151' }
  }
}

function annotateNodesWithValidation(
  nodes: Node<UIData>[],
  validationResult: WorkflowValidationResult
): Node<UIData>[] {
  const nodeErrors = new Map<string, string[]>()
  const nodeWarnings = new Map<string, string[]>()

  validationResult.issues.forEach((issue) => {
    if (issue.nodeId) {
      if (issue.level === 'error') {
        const errors = nodeErrors.get(issue.nodeId) || []
        errors.push(issue.message)
        nodeErrors.set(issue.nodeId, errors)
      } else {
        const warnings = nodeWarnings.get(issue.nodeId) || []
        warnings.push(issue.message)
        nodeWarnings.set(issue.nodeId, warnings)
      }
    }
  })

  return nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      _validationErrors: nodeErrors.get(node.id),
      _validationWarnings: nodeWarnings.get(node.id),
    },
  }))
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  selectedEdgeId: null,
  viewport: { x: 0, y: 0, zoom: 1 },
  workflowId: 'new-workflow',
  workflowName: 'New Workflow',
  workflowVersion: '1.0.0',
  isDirty: false,
  validationResult: {
    valid: true,
    errors: [],
    warnings: [],
    issues: [],
  },
  autoValidate: true,

  addNode: (type, position, data = {}) => {
    const registry = getNodeRegistry()
    const nodeDef = registry.get(type)

    if (!nodeDef) {
      console.warn(`Unknown node type: ${type}`)
      return null
    }

    const id = generateId(type)
    const defaultData = nodeDef.createDefaultData()
    const colors = getNodeColor(type)

    const newNode: Node<UIData> = {
      id,
      type,
      position,
      data: {
        ...defaultData,
        nodeType: type,
        ...data,
        _color: colors,
      },
      selected: false,
    }

    set((state) => {
      const newNodes = [...state.nodes, newNode]
      const validationResult = state.autoValidate
        ? validateWorkflow(newNodes, state.edges)
        : state.validationResult
      return {
        nodes: annotateNodesWithValidation(newNodes, validationResult),
        isDirty: true,
        validationResult,
      }
    })

    return newNode
  },

  updateNodeData: (id, data) => {
    set((state) => {
      const newNodes = state.nodes.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, ...data } } : node
      )
      const validationResult = state.autoValidate
        ? validateWorkflow(newNodes, state.edges)
        : state.validationResult
      return {
        nodes: annotateNodesWithValidation(newNodes, validationResult),
        isDirty: true,
        validationResult,
      }
    })
  },

  updateNodePosition: (id, position) => {
    set((state) => ({
      nodes: state.nodes.map((node) => (node.id === id ? { ...node, position } : node)),
      isDirty: true,
    }))
  },

  removeNode: (id) => {
    set((state) => {
      const newNodes = state.nodes.filter((node) => node.id !== id)
      const newEdges = state.edges.filter((edge) => edge.source !== id && edge.target !== id)
      const validationResult = state.autoValidate
        ? validateWorkflow(newNodes, newEdges)
        : state.validationResult
      return {
        nodes: annotateNodesWithValidation(newNodes, validationResult),
        edges: newEdges,
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
        isDirty: true,
        validationResult,
      }
    })
  },

  removeNodes: (ids) => {
    const idSet = new Set(ids)
    set((state) => {
      const newNodes = state.nodes.filter((node) => !idSet.has(node.id))
      const newEdges = state.edges.filter((edge) => !idSet.has(edge.source) && !idSet.has(edge.target))
      const validationResult = state.autoValidate
        ? validateWorkflow(newNodes, newEdges)
        : state.validationResult
      return {
        nodes: annotateNodesWithValidation(newNodes, validationResult),
        edges: newEdges,
        selectedNodeId: idSet.has(state.selectedNodeId || '') ? null : state.selectedNodeId,
        isDirty: true,
        validationResult,
      }
    })
  },

  duplicateNode: (id) => {
    const state = get()
    const node = state.nodes.find((n) => n.id === id)
    if (!node) return

    const newId = generateId(node.type || 'node')
    const newNode: Node<UIData> = {
      ...node,
      id: newId,
      position: {
        x: node.position.x + 50,
        y: node.position.y + 50,
      },
      data: {
        ...node.data,
        label: `${node.data.label || 'Node'} (Copy)`,
      },
      selected: false,
    }

    const newNodes = [...state.nodes, newNode]
    const validationResult = state.autoValidate
      ? validateWorkflow(newNodes, state.edges)
      : state.validationResult

    set({
      nodes: annotateNodesWithValidation(newNodes, validationResult),
      selectedNodeId: newId,
      isDirty: true,
      validationResult,
    })
  },

  addEdge: (source, target, options = {}) => {
    set((state) => {
      // Check for duplicate edge (same source, target, and handles)
      const isDuplicate = state.edges.some(
        (edge) =>
          edge.source === source &&
          edge.target === target &&
          edge.sourceHandle === (options.sourceHandle || null) &&
          edge.targetHandle === (options.targetHandle || null)
      )
      if (isDuplicate) {
        console.warn(`Edge from ${source} to ${target} already exists`)
        return state
      }

      const id = `e-${source}-${target}-${Date.now()}`
      const newEdge: Edge = {
        id,
        source,
        target,
        animated: true,
        ...options,
      }

      const newEdges = [...state.edges, newEdge]
      const validationResult = state.autoValidate
        ? validateWorkflow(state.nodes, newEdges)
        : state.validationResult
      return {
        edges: newEdges,
        nodes: annotateNodesWithValidation(state.nodes, validationResult),
        isDirty: true,
        validationResult,
      }
    })
  },

  removeEdge: (id) => {
    set((state) => {
      const newEdges = state.edges.filter((edge) => edge.id !== id)
      const validationResult = state.autoValidate
        ? validateWorkflow(state.nodes, newEdges)
        : state.validationResult
      return {
        edges: newEdges,
        nodes: annotateNodesWithValidation(state.nodes, validationResult),
        selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
        isDirty: true,
        validationResult,
      }
    })
  },

  removeEdges: (ids) => {
    const idSet = new Set(ids)
    set((state) => {
      const newEdges = state.edges.filter((edge) => !idSet.has(edge.id))
      const validationResult = state.autoValidate
        ? validateWorkflow(state.nodes, newEdges)
        : state.validationResult
      return {
        edges: newEdges,
        nodes: annotateNodesWithValidation(state.nodes, validationResult),
        selectedEdgeId: idSet.has(state.selectedEdgeId || '') ? null : state.selectedEdgeId,
        isDirty: true,
        validationResult,
      }
    })
  },

  updateEdge: (id, updates) => {
    set((state) => ({
      edges: state.edges.map((edge) => (edge.id === id ? { ...edge, ...updates } : edge)),
      isDirty: true,
    }))
  },

  onConnect: (connection) => {
    if (!connection.source || !connection.target) return

    set((state) => {
      // Check for duplicate edge (same source, target, and handles)
      const isDuplicate = state.edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          edge.sourceHandle === (connection.sourceHandle || null) &&
          edge.targetHandle === (connection.targetHandle || null)
      )
      if (isDuplicate) {
        console.warn(`Edge from ${connection.source} to ${connection.target} already exists`)
        return state
      }

      const id = `e-${connection.source}-${connection.target}-${Date.now()}`
      const newEdge: Edge = {
        id,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        animated: true,
      }

      const newEdges = [...state.edges, newEdge]
      const validationResult = state.autoValidate
        ? validateWorkflow(state.nodes, newEdges)
        : state.validationResult
      return {
        edges: newEdges,
        nodes: annotateNodesWithValidation(state.nodes, validationResult),
        isDirty: true,
        validationResult,
      }
    })
  },

  selectNode: (id) => {
    set({
      selectedNodeId: id,
      selectedEdgeId: null,
    })
  },

  selectEdge: (id) => {
    set({
      selectedEdgeId: id,
      selectedNodeId: null,
    })
  },

  clearSelection: () => {
    set({
      selectedNodeId: null,
      selectedEdgeId: null,
    })
  },

  setViewport: (viewport) => {
    set({ viewport })
  },

  setWorkflowName: (name) => {
    set({ workflowName: name, isDirty: true })
  },

  setWorkflowMetadata: (metadata) => {
    set((state) => ({
      workflowId: metadata.id ?? state.workflowId,
      workflowName: metadata.name ?? state.workflowName,
      workflowVersion: metadata.version ?? state.workflowVersion,
    }))
  },

  markDirty: (dirty = true) => {
    set({ isDirty: dirty })
  },

  clearWorkflow: () => {
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      selectedEdgeId: null,
      workflowId: 'new-workflow',
      workflowName: 'New Workflow',
      workflowVersion: '1.0.0',
      isDirty: false,
      validationResult: {
        valid: true,
        errors: [],
        warnings: [],
        issues: [],
      },
    })
  },

  validate: () => {
    const state = get()
    const validationResult = validateWorkflow(state.nodes, state.edges)
    set({
      validationResult,
      nodes: annotateNodesWithValidation(state.nodes, validationResult),
    })
    return validationResult
  },

  setAutoValidate: (enabled) => {
    set((state) => {
      if (enabled && !state.autoValidate) {
        // Re-validate when enabling auto-validate
        const validationResult = validateWorkflow(state.nodes, state.edges)
        return {
          autoValidate: enabled,
          validationResult,
          nodes: annotateNodesWithValidation(state.nodes, validationResult),
        }
      }
      return { autoValidate: enabled }
    })
  },

  loadWorkflow: (workflow) => {
    // Convert workflow definition to editor graph
    const { nodes: newNodes, edges: newEdges } = workflowDefinitionToEditorGraph(workflow)

    // Add nodeType to data for each node
    const nodesWithNodeType = newNodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        nodeType: node.type || 'unknown',
      },
    }))

    // Auto-layout if nodes don't have positions or are all stacked
    const layoutedNodes = needsAutoLayout(nodesWithNodeType)
      ? autoLayout(nodesWithNodeType, newEdges, {
          direction: 'tb',
          levelSeparation: 150,
          siblingSeparation: 220,
          startX: 400,
          startY: 50,
        })
      : nodesWithNodeType

    // Validate the loaded workflow
    const validationResult = validateWorkflow(layoutedNodes, newEdges)

    set({
      nodes: annotateNodesWithValidation(layoutedNodes, validationResult),
      edges: newEdges,
      selectedNodeId: null,
      selectedEdgeId: null,
      workflowId: workflow.id,
      workflowName: workflow.name,
      workflowVersion: workflow.version,
      isDirty: false,
      validationResult,
    })
  },
}))
