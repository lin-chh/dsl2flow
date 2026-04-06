import { describe, it, expect } from 'vitest'
import type { Node, Edge } from '@xyflow/react'
import type { WorkflowDefinition, WorkflowStep, WorkflowLink } from '@workflow-builder/shared-types'
import {
  flowNodeToWorkflowStep,
  flowEdgeToWorkflowLink,
  editorGraphToWorkflowDefinition,
  workflowStepToFlowNode,
  workflowLinkToFlowEdge,
  workflowDefinitionToEditorGraph,
  calculateGraphBounds,
  centerViewportOnGraph,
} from '../GraphTransformers'

describe('GraphTransformers', () => {
  describe('flowNodeToWorkflowStep', () => {
    it('should convert a basic node to a workflow step', () => {
      const node: Node = {
        id: 'node-1',
        type: 'action:http',
        position: { x: 100, y: 200 },
        data: {
          label: 'HTTP Request',
          nodeType: 'action:http',
          url: 'https://api.example.com',
          method: 'GET',
        },
      }

      const step = flowNodeToWorkflowStep(node)

      expect(step.id).toBe('node-1')
      expect(step.type).toBe('action:http')
      expect(step.name).toBe('HTTP Request')
      expect(step.config.url).toBe('https://api.example.com')
      expect(step.config.method).toBe('GET')
    })

    it('should filter out editor-only metadata', () => {
      const node: Node = {
        id: 'node-1',
        type: 'action:http',
        position: { x: 0, y: 0 },
        data: {
          label: 'Test',
          nodeType: 'action:http',
          _color: { bg: '#fff', border: '#000', text: '#333' },
          _validationErrors: ['error1'],
          _validationWarnings: ['warning1'],
          selected: true,
          dragging: false,
          actualConfig: 'value',
        },
      }

      const step = flowNodeToWorkflowStep(node)

      expect(step.config._color).toBeUndefined()
      expect(step.config._validationErrors).toBeUndefined()
      expect(step.config._validationWarnings).toBeUndefined()
      expect(step.config.selected).toBeUndefined()
      expect(step.config.dragging).toBeUndefined()
      expect(step.config.actualConfig).toBe('value')
    })

    it('should use nodeType as fallback for name', () => {
      const node: Node = {
        id: 'node-1',
        type: 'trigger:manual',
        position: { x: 0, y: 0 },
        data: {
          nodeType: 'trigger:manual',
        },
      }

      const step = flowNodeToWorkflowStep(node)

      expect(step.name).toBe('trigger:manual')
      expect(step.type).toBe('trigger:manual')
    })
  })

  describe('flowEdgeToWorkflowLink', () => {
    it('should convert a basic edge to a workflow link', () => {
      const edge: Edge = {
        id: 'edge-1',
        source: 'node-a',
        target: 'node-b',
        type: 'default',
      }

      const link = flowEdgeToWorkflowLink(edge, [])

      expect(link.id).toBe('edge-1')
      expect(link.sourceStepId).toBe('node-a')
      expect(link.targetStepId).toBe('node-b')
      expect(link.type).toBe('default')
    })

    it('should handle error transitions', () => {
      const edge: Edge = {
        id: 'edge-1',
        source: 'node-a',
        target: 'node-b',
        sourceHandle: 'error',
      }

      const link = flowEdgeToWorkflowLink(edge, [])

      expect(link.type).toBe('error')
    })

    it('should detect If/Else true branch', () => {
      const nodes: Node[] = [
        {
          id: 'condition-1',
          type: 'logic:if-else',
          position: { x: 0, y: 0 },
          data: {
            nodeType: 'logic:if-else',
            condition: '$.status == "active"',
          },
        },
      ]
      const edge: Edge = {
        id: 'edge-1',
        source: 'condition-1',
        target: 'node-b',
        sourceHandle: 'true',
      }

      const link = flowEdgeToWorkflowLink(edge, nodes)

      expect(link.type).toBe('default')
      expect(link.condition?.language).toBe('jsonata')
      expect(link.condition?.expression).toBe('$.status == "active"')
      expect(link.condition?.description).toBe('True branch')
    })

    it('should detect If/Else false branch', () => {
      const nodes: Node[] = [
        {
          id: 'condition-1',
          type: 'logic:if-else',
          position: { x: 0, y: 0 },
          data: {
            nodeType: 'logic:if-else',
            condition: '$.status == "active"',
          },
        },
      ]
      const edge: Edge = {
        id: 'edge-1',
        source: 'condition-1',
        target: 'node-b',
        sourceHandle: 'false',
      }

      const link = flowEdgeToWorkflowLink(edge, nodes)

      expect(link.type).toBe('default')
      expect(link.condition?.expression).toBe('not($.status == "active")')
      expect(link.condition?.description).toBe('False branch')
    })

    it('should detect Switch case branch', () => {
      const nodes: Node[] = [
        {
          id: 'switch-1',
          type: 'logic:switch',
          position: { x: 0, y: 0 },
          data: {
            nodeType: 'logic:switch',
            expression: '$.type',
          },
        },
      ]
      const edge: Edge = {
        id: 'edge-1',
        source: 'switch-1',
        target: 'node-b',
        sourceHandle: 'case-a',
      }

      const link = flowEdgeToWorkflowLink(edge, nodes)

      expect(link.type).toBe('default')
      expect(link.condition?.expression).toBe('$.type = "case-a"')
      expect(link.condition?.description).toBe('Case: case-a')
    })

    it('should detect Switch default branch', () => {
      const nodes: Node[] = [
        {
          id: 'switch-1',
          type: 'logic:switch',
          position: { x: 0, y: 0 },
          data: {
            nodeType: 'logic:switch',
            expression: '$.type',
          },
        },
      ]
      const edge: Edge = {
        id: 'edge-1',
        source: 'switch-1',
        target: 'node-b',
        sourceHandle: 'default',
      }

      const link = flowEdgeToWorkflowLink(edge, nodes)

      expect(link.condition?.expression).toBe('true')
      expect(link.condition?.description).toBe('Default case')
    })

    it('should preserve editor metadata', () => {
      const edge: Edge = {
        id: 'edge-1',
        source: 'node-a',
        target: 'node-b',
        label: 'Success',
        animated: true,
      }

      const link = flowEdgeToWorkflowLink(edge, [])

      expect(link.metadata?._editorLabel).toBe('Success')
      expect(link.metadata?._editorAnimated).toBe(true)
    })
  })

  describe('editorGraphToWorkflowDefinition', () => {
    it('should convert a complete graph to workflow definition', () => {
      const nodes: Node[] = [
        {
          id: 'trigger-1',
          type: 'trigger:manual',
          position: { x: 100, y: 100 },
          data: {
            label: 'Start',
            nodeType: 'trigger:manual',
          },
        },
        {
          id: 'action-1',
          type: 'action:http',
          position: { x: 300, y: 100 },
          data: {
            label: 'API Call',
            nodeType: 'action:http',
            url: 'https://api.example.com',
          },
        },
      ]

      const edges: Edge[] = [
        {
          id: 'edge-1',
          source: 'trigger-1',
          target: 'action-1',
        },
      ]

      const workflow = editorGraphToWorkflowDefinition(nodes, edges, {
        id: 'wf-1',
        name: 'Test Workflow',
        description: 'A test workflow',
      })

      expect(workflow.id).toBe('wf-1')
      expect(workflow.name).toBe('Test Workflow')
      expect(workflow.description).toBe('A test workflow')
      expect(workflow.steps).toHaveLength(2)
      expect(workflow.links).toHaveLength(1)
      expect(workflow.startStepId).toBe('trigger-1')
      expect(workflow.steps[0]?.position).toEqual({ x: 100, y: 100 })
    })

    it('should throw error if no trigger node exists', () => {
      const nodes: Node[] = [
        {
          id: 'action-1',
          type: 'action:http',
          position: { x: 0, y: 0 },
          data: { nodeType: 'action:http' },
        },
      ]

      expect(() => editorGraphToWorkflowDefinition(nodes, [])).toThrow(
        'Workflow must have at least one trigger node'
      )
    })

    it('should handle empty graph', () => {
      expect(() => editorGraphToWorkflowDefinition([], [])).toThrow(
        'Workflow must have at least one trigger node'
      )
    })

    it('should include position hints for round-trip conversion', () => {
      const nodes: Node[] = [
        {
          id: 'trigger-1',
          type: 'trigger:webhook',
          position: { x: 150, y: 250 },
          data: {
            nodeType: 'trigger:webhook',
            label: 'Webhook',
            path: '/webhook',
          },
        },
      ]

      const workflow = editorGraphToWorkflowDefinition(nodes, [], {
        id: 'wf-1',
        name: 'Test',
      })

      expect(workflow.steps[0]?.position).toEqual({ x: 150, y: 250 })
    })
  })

  describe('workflowStepToFlowNode', () => {
    it('should convert a workflow step to a FlowNode', () => {
      const step: WorkflowStep = {
        id: 'step-1',
        type: 'action:http',
        name: 'API Call',
        config: {
          url: 'https://api.example.com',
          method: 'POST',
        },
        position: { x: 100, y: 200 },
      }

      const node = workflowStepToFlowNode(step)

      expect(node.id).toBe('step-1')
      expect(node.type).toBe('action:http')
      expect(node.position).toEqual({ x: 100, y: 200 })
      expect(node.data.label).toBe('API Call')
      expect(node.data.nodeType).toBe('action:http')
      expect(node.data.url).toBe('https://api.example.com')
    })

    it('should apply overrides correctly', () => {
      const step: WorkflowStep = {
        id: 'step-1',
        type: 'action:http',
        name: 'API Call',
        config: {},
      }

      const node = workflowStepToFlowNode(step, {
        selected: true,
        position: { x: 500, y: 500 },
      })

      expect(node.selected).toBe(true)
      expect(node.position).toEqual({ x: 500, y: 500 })
    })

    it('should handle missing position', () => {
      const step: WorkflowStep = {
        id: 'step-1',
        type: 'action:http',
        name: 'API Call',
        config: {},
      }

      const node = workflowStepToFlowNode(step)

      expect(node.position).toEqual({ x: 0, y: 0 })
    })
  })

  describe('workflowLinkToFlowEdge', () => {
    it('should convert a basic workflow link to an edge', () => {
      const link: WorkflowLink = {
        id: 'link-1',
        sourceStepId: 'step-a',
        targetStepId: 'step-b',
        type: 'default',
      }

      const edge = workflowLinkToFlowEdge(link)

      expect(edge.id).toBe('link-1')
      expect(edge.source).toBe('step-a')
      expect(edge.target).toBe('step-b')
      expect(edge.type).toBe('smoothstep')
    })

    it('should restore editor metadata', () => {
      const link: WorkflowLink = {
        id: 'link-1',
        sourceStepId: 'step-a',
        targetStepId: 'step-b',
        metadata: {
          _editorLabel: 'Success Path',
          _editorAnimated: true,
        },
      }

      const edge = workflowLinkToFlowEdge(link)

      expect(edge.label).toBe('Success Path')
      expect(edge.animated).toBe(true)
    })

    it('should style error links', () => {
      const link: WorkflowLink = {
        id: 'link-1',
        sourceStepId: 'step-a',
        targetStepId: 'step-b',
        type: 'error',
      }

      const edge = workflowLinkToFlowEdge(link)

      expect(edge.style?.stroke).toBe('#ef4444')
    })

    it('should preserve port IDs', () => {
      const link: WorkflowLink = {
        id: 'link-1',
        sourceStepId: 'step-a',
        targetStepId: 'step-b',
        sourcePortId: 'output-1',
        targetPortId: 'input-1',
      }

      const edge = workflowLinkToFlowEdge(link)

      expect(edge.sourceHandle).toBe('output-1')
      expect(edge.targetHandle).toBe('input-1')
    })
  })

  describe('workflowDefinitionToEditorGraph', () => {
    it('should convert workflow definition to editor graph', () => {
      const workflow: WorkflowDefinition = {
        id: 'wf-1',
        name: 'Test Workflow',
        version: '1.0.0',
        schemaVersion: '1.0',
        steps: [
          {
            id: 'step-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
            position: { x: 100, y: 100 },
          },
          {
            id: 'step-2',
            type: 'action:http',
            name: 'API Call',
            config: { url: 'https://api.example.com' },
            position: { x: 300, y: 100 },
          },
        ],
        links: [
          {
            id: 'link-1',
            sourceStepId: 'step-1',
            targetStepId: 'step-2',
          },
        ],
        startStepId: 'step-1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const { nodes, edges } = workflowDefinitionToEditorGraph(workflow)

      expect(nodes).toHaveLength(2)
      expect(edges).toHaveLength(1)
      expect(nodes[0]?.data.label).toBe('Start')
      expect(nodes[1]?.data.url).toBe('https://api.example.com')
    })

    it('should maintain round-trip fidelity', () => {
      const originalNodes: Node[] = [
        {
          id: 'trigger-1',
          type: 'trigger:webhook',
          position: { x: 100, y: 200 },
          data: {
            nodeType: 'trigger:webhook',
            label: 'Webhook',
            path: '/webhook',
          },
        },
        {
          id: 'action-1',
          type: 'action:http',
          position: { x: 350, y: 200 },
          data: {
            nodeType: 'action:http',
            label: 'API Call',
            url: 'https://api.example.com/data',
            method: 'POST',
          },
        },
      ]

      const originalEdges: Edge[] = [
        {
          id: 'edge-1',
          source: 'trigger-1',
          target: 'action-1',
          animated: true,
        },
      ]

      // Convert to workflow and back
      const workflow = editorGraphToWorkflowDefinition(originalNodes, originalEdges)
      const { nodes: restoredNodes, edges: restoredEdges } = workflowDefinitionToEditorGraph(workflow)

      // Check node preservation
      expect(restoredNodes).toHaveLength(originalNodes.length)
      expect(restoredNodes[0]?.id).toBe('trigger-1')
      expect(restoredNodes[0]?.data.label).toBe('Webhook')
      expect(restoredNodes[0]?.data.path).toBe('/webhook')
      expect(restoredNodes[0]?.position).toEqual({ x: 100, y: 200 })

      // Check edge preservation
      expect(restoredEdges).toHaveLength(originalEdges.length)
      expect(restoredEdges[0]?.source).toBe('trigger-1')
      expect(restoredEdges[0]?.target).toBe('action-1')
      expect(restoredEdges[0]?.animated).toBe(true)
    })
  })

  describe('calculateGraphBounds', () => {
    it('should calculate bounds for multiple nodes', () => {
      const nodes: Node[] = [
        { id: 'a', type: 'default', position: { x: 100, y: 100 }, data: {} },
        { id: 'b', type: 'default', position: { x: 300, y: 50 }, data: {} },
        { id: 'c', type: 'default', position: { x: 150, y: 250 }, data: {} },
      ]

      const bounds = calculateGraphBounds(nodes)

      expect(bounds.minX).toBe(100)
      expect(bounds.minY).toBe(50)
      expect(bounds.maxX).toBe(300)
      expect(bounds.maxY).toBe(250)
      expect(bounds.width).toBe(400) // 300 - 100 + 200 (padding)
      expect(bounds.height).toBe(300) // 250 - 50 + 100 (padding)
    })

    it('should handle empty nodes array', () => {
      const bounds = calculateGraphBounds([])

      expect(bounds.minX).toBe(0)
      expect(bounds.minY).toBe(0)
      expect(bounds.width).toBe(0)
      expect(bounds.height).toBe(0)
    })

    it('should handle single node', () => {
      const nodes: Node[] = [
        { id: 'a', type: 'default', position: { x: 500, y: 300 }, data: {} },
      ]

      const bounds = calculateGraphBounds(nodes)

      expect(bounds.minX).toBe(500)
      expect(bounds.maxX).toBe(500)
      expect(bounds.width).toBe(200) // Just padding
    })
  })

  describe('centerViewportOnGraph', () => {
    it('should calculate center point for graph', () => {
      const nodes: Node[] = [
        { id: 'a', type: 'default', position: { x: 0, y: 0 }, data: {} },
        { id: 'b', type: 'default', position: { x: 200, y: 100 }, data: {} },
      ]

      const viewport = centerViewportOnGraph(nodes)

      expect(viewport.x).toBe(200) // minX (0) + width (400) / 2
      expect(viewport.y).toBe(100) // minY (0) + height (200) / 2
      expect(viewport.zoom).toBe(1)
    })

    it('should handle empty graph', () => {
      const viewport = centerViewportOnGraph([])

      expect(viewport.x).toBe(0)
      expect(viewport.y).toBe(0)
    })
  })
})
