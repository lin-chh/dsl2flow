import { describe, it, expect, beforeEach } from 'vitest'
import type { WorkflowDefinition } from '@workflow-builder/shared-types'
import {
  exportToServerlessWorkflow,
  exportToJson,
} from '../ServerlessWorkflowExporter'

describe('ServerlessWorkflowExporter', () => {
  let baseWorkflow: WorkflowDefinition

  beforeEach(() => {
    baseWorkflow = {
      id: 'test-workflow',
      name: 'Test Workflow',
      version: '1.0.0',
      schemaVersion: '1.0',
      steps: [],
      links: [],
      startStepId: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  })

  describe('basic workflow export', () => {
    it('should export a minimal workflow', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      expect(dsl.id).toBe('test-workflow')
      expect(dsl.name).toBe('Test Workflow')
      expect(dsl.version).toBe('1.0.0')
      expect(dsl.start).toBe('Start')
      expect(dsl.states).toHaveLength(2) // Start + End
    })

    it('should include description when provided', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        description: 'A test workflow',
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      expect(dsl.description).toBe('A test workflow')
    })

    it('should export workflow as JSON string', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
        ],
        startStepId: 'trigger-1',
      }

      const json = exportToJson(workflow)
      const parsed = JSON.parse(json)

      expect(parsed.id).toBe('test-workflow')
      expect(parsed.states).toBeDefined()
    })
  })

  describe('trigger node mapping', () => {
    it('should map manual trigger to operation state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'ManualStart',
            config: {},
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0]

      expect(state.type).toBe('operation')
      expect(state.name).toBe('ManualStart')
    })

    it('should map webhook trigger to event state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:webhook',
            name: 'WebhookStart',
            config: { path: '/webhook' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; onEvents: { eventRefs: string[] }[] }

      expect(state.type).toBe('event')
      expect(state.onEvents[0]?.eventRefs[0]).toBe('WebhookEvent')
    })

    it('should map schedule trigger to sleep state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:schedule',
            name: 'ScheduleStart',
            config: { cron: '0 0 * * *' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; duration: string }

      expect(state.type).toBe('sleep')
      expect(state.duration).toBe('0 0 * * *')
    })

    it('should map event trigger to event state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:event',
            name: 'EventStart',
            config: { eventType: 'user.created' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; onEvents: { eventRefs: string[] }[] }

      expect(state.type).toBe('event')
      expect(state.onEvents[0]?.eventRefs[0]).toBe('user.created')
    })
  })

  describe('action node mapping', () => {
    it('should map HTTP action to operation state with functionRef', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
          {
            id: 'action-1',
            type: 'action:http',
            name: 'API Call',
            config: {
              url: 'https://api.example.com/data',
              method: 'POST',
              body: '{"key": "value"}',
            },
          },
        ],
        links: [
          { id: 'link-1', sourceStepId: 'trigger-1', targetStepId: 'action-1' },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[1] as { type: string; actions: { functionRef: { refName: string; arguments: Record<string, unknown> } }[] }

      expect(state.type).toBe('operation')
      expect(state.actions[0]?.functionRef.refName).toBe('http-api-call')
      expect(state.actions[0]?.functionRef.arguments.url).toBe('https://api.example.com/data')
      expect(state.actions[0]?.functionRef.arguments.method).toBe('POST')
    })

    it('should map log action to operation state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'action:log',
            name: 'LogMessage',
            config: {
              level: 'info',
              message: 'Processing started',
            },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; actions: { functionRef: { refName: string; arguments: Record<string, unknown> } }[] }

      expect(state.type).toBe('operation')
      expect(state.actions[0]?.functionRef.refName).toBe('log')
      expect(state.actions[0]?.functionRef.arguments.level).toBe('info')
    })

    it('should map transform action to operation state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'action:transform',
            name: 'TransformData',
            config: {
              language: 'jsonata',
              expression: '{"result": $.data}',
            },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; actions: { functionRef: { refName: string; arguments: Record<string, unknown> } }[] }

      expect(state.type).toBe('operation')
      expect(state.actions[0]?.functionRef.arguments.language).toBe('jsonata')
      expect(state.actions[0]?.functionRef.arguments.expression).toBe('{"result": $.data}')
    })

    it('should map database action to operation state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'action:database',
            name: 'QueryDB',
            config: {
              connection: 'primary-db',
              operation: 'query',
              sql: 'SELECT * FROM users WHERE id = ?',
            },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; actions: { functionRef: { arguments: Record<string, unknown> } }[] }

      expect(state.type).toBe('operation')
      expect(state.actions[0]?.functionRef.arguments.connection).toBe('primary-db')
      expect(state.actions[0]?.functionRef.arguments.sql).toBe('SELECT * FROM users WHERE id = ?')
    })

    it('should map delay to sleep state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'flow:delay',
            name: 'Wait5s',
            config: { duration: 5000 },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; duration: string }

      expect(state.type).toBe('sleep')
      expect(state.duration).toBe('PT5S')
    })

    it('should map subflow to operation state with subFlowRef', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'flow:subflow',
            name: 'CallSubflow',
            config: {
              workflowId: 'child-workflow',
              version: '2.0.0',
              waitForCompletion: true,
            },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; actions: { subFlowRef: { workflowId: string; version: string } }[] }

      expect(state.type).toBe('operation')
      expect(state.actions[0]?.subFlowRef.workflowId).toBe('child-workflow')
      expect(state.actions[0]?.subFlowRef.version).toBe('2.0.0')
    })
  })

  describe('logic node mapping', () => {
    it('should map if-else to switch state with conditions', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
          {
            id: 'condition-1',
            type: 'logic:if-else',
            name: 'CheckStatus',
            config: { condition: '$.status == "active"' },
          },
          {
            id: 'action-1',
            type: 'action:http',
            name: 'ProcessActive',
            config: { url: 'https://api.example.com/active' },
          },
          {
            id: 'action-2',
            type: 'action:http',
            name: 'ProcessInactive',
            config: { url: 'https://api.example.com/inactive' },
          },
        ],
        links: [
          { id: 'link-1', sourceStepId: 'trigger-1', targetStepId: 'condition-1' },
          {
            id: 'link-2',
            sourceStepId: 'condition-1',
            targetStepId: 'action-1',
            condition: { language: 'jsonata', expression: '$.status == "active"' },
          },
          {
            id: 'link-3',
            sourceStepId: 'condition-1',
            targetStepId: 'action-2',
            condition: { language: 'jsonata', expression: 'not($.status == "active")' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const switchState = dsl.states[1] as { type: string; dataConditions: { condition: string; transition: string }[] }

      expect(switchState.type).toBe('switch')
      expect(switchState.dataConditions).toHaveLength(2)
      expect(switchState.dataConditions[0]?.condition).toBe('$.status == "active"')
      expect(switchState.dataConditions[0]?.transition).toBe('action-1')
    })

    it('should map switch to switch state with multiple conditions', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'switch-1',
            type: 'logic:switch',
            name: 'RouteByType',
            config: { expression: '$.type' },
          },
          {
            id: 'case-a',
            type: 'action:http',
            name: 'HandleA',
            config: { url: 'https://api.example.com/a' },
          },
          {
            id: 'case-b',
            type: 'action:http',
            name: 'HandleB',
            config: { url: 'https://api.example.com/b' },
          },
        ],
        links: [
          {
            id: 'link-1',
            sourceStepId: 'switch-1',
            targetStepId: 'case-a',
            condition: { language: 'jsonata', expression: '$.type = "A"' },
          },
          {
            id: 'link-2',
            sourceStepId: 'switch-1',
            targetStepId: 'case-b',
            condition: { language: 'jsonata', expression: '$.type = "B"' },
          },
        ],
        startStepId: 'switch-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const switchState = dsl.states[0] as { type: string; dataConditions: { condition: string }[] }

      expect(switchState.type).toBe('switch')
      expect(switchState.dataConditions).toHaveLength(2)
      expect(switchState.dataConditions[0]?.condition).toBe('$.type = "A"')
      expect(switchState.dataConditions[1]?.condition).toBe('$.type = "B"')
    })

    it('should map for-each to foreach state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'loop-1',
            type: 'logic:for-each',
            name: 'ProcessItems',
            config: {
              arrayExpression: '$.items',
              itemVariable: 'item',
            },
          },
        ],
        startStepId: 'loop-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; inputCollection: string; iterationParam: string }

      expect(state.type).toBe('foreach')
      expect(state.inputCollection).toBe('$.items')
      expect(state.iterationParam).toBe('item')
    })

    it('should map parallel to parallel state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'parallel-1',
            type: 'flow:parallel',
            name: 'RunParallel',
            config: { waitFor: 'all' },
          },
          {
            id: 'branch-1',
            type: 'action:http',
            name: 'Branch1',
            config: {},
          },
          {
            id: 'branch-2',
            type: 'action:http',
            name: 'Branch2',
            config: {},
          },
        ],
        links: [
          { id: 'link-1', sourceStepId: 'parallel-1', targetStepId: 'branch-1' },
          { id: 'link-2', sourceStepId: 'parallel-1', targetStepId: 'branch-2' },
        ],
        startStepId: 'parallel-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; branches: { name: string }[]; completionType: string }

      expect(state.type).toBe('parallel')
      expect(state.branches).toHaveLength(2)
      expect(state.completionType).toBe('and')
    })
  })

  describe('transition handling', () => {
    it('should create transitions for single outgoing link', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'step-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
          {
            id: 'step-2',
            type: 'action:http',
            name: 'Next',
            config: {},
          },
        ],
        links: [
          { id: 'link-1', sourceStepId: 'step-1', targetStepId: 'step-2' },
        ],
        startStepId: 'step-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { transition: string }

      expect(state.transition).toBe('step-2')
    })

    it('should mark state as end when no outgoing links', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'step-1',
            type: 'action:http',
            name: 'Final',
            config: {},
          },
        ],
        startStepId: 'step-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { end: boolean }

      expect(state.end).toBe(true)
    })

    it('should add implicit end state', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'step-1',
            type: 'trigger:manual',
            name: 'Start',
            config: {},
          },
        ],
        startStepId: 'step-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const lastState = dsl.states[dsl.states.length - 1]

      expect(lastState?.type).toBe('end')
    })
  })

  describe('function extraction', () => {
    it('should extract HTTP functions', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'action-1',
            type: 'action:http',
            name: 'Get Users',
            config: { url: 'https://api.example.com/users' },
          },
        ],
        startStepId: 'action-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      expect(dsl.functions).toHaveLength(1)
      expect(dsl.functions?.[0]?.name).toBe('http-get-users')
      expect(dsl.functions?.[0]?.operation).toBe('https://api.example.com/users')
      expect(dsl.functions?.[0]?.type).toBe('rest')
    })

    it('should extract log function once', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          { id: 'a1', type: 'action:log', name: 'Log1', config: {} },
          { id: 'a2', type: 'action:log', name: 'Log2', config: {} },
        ],
        startStepId: 'a1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      // Both steps reference the same function
      const logFunctions = dsl.functions?.filter(f => f.name === 'log')
      expect(logFunctions?.length).toBe(1)
    })
  })

  describe('event extraction', () => {
    it('should extract webhook events', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:webhook',
            name: 'Webhook',
            config: { path: '/webhook/orders' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      expect(dsl.events).toHaveLength(1)
      expect(dsl.events?.[0]?.name).toBe('WebhookEvent')
      expect(dsl.events?.[0]?.type).toBe('webhook')
    })

    it('should extract custom events', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'trigger-1',
            type: 'trigger:event',
            name: 'EventStart',
            config: { eventType: 'order.created' },
          },
        ],
        startStepId: 'trigger-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)

      expect(dsl.events?.[0]?.name).toBe('order.created')
      expect(dsl.events?.[0]?.type).toBe('order.created')
    })
  })

  describe('end state mapping', () => {
    it('should map end nodes to end states', () => {
      const workflow: WorkflowDefinition = {
        ...baseWorkflow,
        steps: [
          {
            id: 'end-1',
            type: 'end:success',
            name: 'Success',
            config: { status: 'success' },
          },
        ],
        startStepId: 'end-1',
      }

      const dsl = exportToServerlessWorkflow(workflow)
      const state = dsl.states[0] as { type: string; end: { produceEvents: { eventRef: string }[] } }

      expect(state.type).toBe('end')
      expect(state.end.produceEvents?.[0]?.eventRef).toBe('WorkflowCompleted')
    })
  })
})
