/**
 * Serverless Workflow DSL Importer
 *
 * Converts Serverless Workflow DSL JSON to canonical WorkflowDefinition.
 * Reverse of ServerlessWorkflowExporter.
 */

import type {
  WorkflowDefinition,
  WorkflowStep,
  WorkflowLink,
} from '@workflow-builder/shared-types'
import { createEmptyWorkflowDefinition, createWorkflowStep, createWorkflowLink } from '@workflow-builder/shared-types'
import type { ServerlessWorkflow, WorkflowState, WorkflowFunction } from '../export/ServerlessWorkflowExporter'

/**
 * Import Serverless Workflow DSL to WorkflowDefinition
 */
export function importFromServerlessWorkflow(dsl: ServerlessWorkflow): WorkflowDefinition {
  // Create workflow definition
  const workflow = createEmptyWorkflowDefinition(
    dsl.id || `workflow-${Date.now()}`,
    dsl.name || 'Imported Workflow'
  )

  workflow.version = dsl.version || '1.0.0'
  workflow.description = dsl.description
  workflow.config = dsl.constants

  // Map states to steps
  const stateMap = new Map<string, WorkflowStep>()
  const links: WorkflowLink[] = []

  dsl.states.forEach((state, index) => {
    const step = mapStateToStep(state, index, dsl.functions)
    stateMap.set(state.name, step)
  })

  // Find start step
  const startStateName = dsl.start || dsl.states[0]?.name
  const startStep = Array.from(stateMap.values()).find(s => s.name === startStateName)
  workflow.startStepId = startStep?.id || ''

  // Build links from state transitions
  dsl.states.forEach((state) => {
    const sourceStep = stateMap.get(state.name)
    if (!sourceStep) return

    const outgoingLinks = extractTransitions(state, stateMap)
    links.push(...outgoingLinks)
  })

  workflow.steps = Array.from(stateMap.values())
  workflow.links = links

  return workflow
}

/**
 * Map a Serverless Workflow state to a WorkflowStep
 */
function mapStateToStep(
  state: WorkflowState,
  index: number,
  functions?: WorkflowFunction[]
): WorkflowStep {
  const stepId = `step-${state.name.toLowerCase().replace(/\s+/g, '-')}-${index}`

  // Determine node type from state type
  const { nodeType, config } = mapStateTypeToNodeType(state, functions)

  return createWorkflowStep(stepId, nodeType, state.name, config)
}

/**
 * Map Serverless Workflow state type to node type
 */
function mapStateTypeToNodeType(
  state: WorkflowState,
  functions?: WorkflowFunction[]
): { nodeType: string; config: Record<string, unknown> } {
  const baseConfig: Record<string, unknown> = {
    ...state.metadata,
  }

  switch (state.type) {
    case 'event':
      // Check if it's a webhook trigger
      if (state.onEvents?.some(e => e.eventRefs?.includes('WebhookEvent'))) {
        return {
          nodeType: 'trigger:webhook',
          config: {
            ...baseConfig,
            label: state.name,
          },
        }
      }
      // Event trigger
      return {
        nodeType: 'trigger:event',
        config: {
          ...baseConfig,
          label: state.name,
          eventType: state.onEvents?.[0]?.eventRefs?.[0] || 'CustomEvent',
        },
      }

    case 'operation':
      return mapOperationState(state, functions)

    case 'switch':
      return mapSwitchState(state)

    case 'sleep':
      // Could be delay or schedule trigger
      if (state.duration?.startsWith('cron:') || state.duration?.includes('*')) {
        return {
          nodeType: 'trigger:schedule',
          config: {
            ...baseConfig,
            label: state.name,
            cron: state.duration,
          },
        }
      }
      // Parse duration like "PT5S" to milliseconds
      return {
        nodeType: 'flow:delay',
        config: {
          ...baseConfig,
          label: state.name,
          duration: parseDuration(state.duration),
        },
      }

    case 'foreach':
      return {
        nodeType: 'logic:for-each',
        config: {
          ...baseConfig,
          label: state.name,
          arrayExpression: state.inputCollection || '$',
          itemVariable: state.iterationParam || 'item',
        },
      }

    case 'parallel':
      return {
        nodeType: 'flow:parallel',
        config: {
          ...baseConfig,
          label: state.name,
          branches: state.branches?.length || 2,
          waitFor: state.completionType === 'or' ? 'any' : 'all',
        },
      }

    case 'callback':
      return {
        nodeType: 'flow:wait-event',
        config: {
          ...baseConfig,
          label: state.name,
          eventType: state.eventRef || 'CallbackEvent',
        },
      }

    case 'end':
      return {
        nodeType: 'flow:end',
        config: {
          ...baseConfig,
          label: state.name,
          status: 'success',
        },
      }

    default: {
      const unknownState = state as { name: string; type?: string }
      return {
        nodeType: 'action:log',
        config: {
          ...baseConfig,
          label: unknownState.name,
          level: 'info',
          message: `Unknown state type: ${unknownState.type || 'unknown'}`,
        },
      }
    }
  }
}

/**
 * Map operation state to action nodes
 */
function mapOperationState(
  state: Extract<WorkflowState, { type: 'operation' }>,
  functions?: WorkflowFunction[]
): { nodeType: string; config: Record<string, unknown> } {
  const baseConfig: Record<string, unknown> = {
    label: state.name,
  }

  const action = state.actions?.[0]
  if (!action) {
    return {
      nodeType: 'action:log',
      config: { ...baseConfig, level: 'info', message: 'No action defined' },
    }
  }

  // Subflow reference
  if (action.subFlowRef) {
    const subFlow = typeof action.subFlowRef === 'string'
      ? { workflowId: action.subFlowRef, version: 'latest' }
      : action.subFlowRef
    return {
      nodeType: 'flow:subflow',
      config: {
        ...baseConfig,
        workflowId: subFlow.workflowId,
        version: subFlow.version || 'latest',
        waitForCompletion: subFlow.waitForCompletion ?? true,
      },
    }
  }

  // Function reference
  if (action.functionRef) {
    const funcRef = typeof action.functionRef === 'string'
      ? { refName: action.functionRef, arguments: {} }
      : action.functionRef

    const func = functions?.find(f => f.name === funcRef.refName)

    // Determine action type from function
    if (func?.type === 'rest' || funcRef.refName.startsWith('http-')) {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:http',
        config: {
          ...baseConfig,
          url: args.url || func?.operation || '',
          method: (args.method as string) || 'GET',
          headers: args.headers,
          body: args.body,
        },
      }
    }

    if (funcRef.refName.startsWith('db-') || func?.operation?.startsWith('database.')) {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:database',
        config: {
          ...baseConfig,
          connection: args.connection as string,
          operation: args.operation as string || 'query',
          sql: args.sql as string,
          parameters: args.parameters,
        },
      }
    }

    if (funcRef.refName === 'log') {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:log',
        config: {
          ...baseConfig,
          level: (args.level as string) || 'info',
          message: (args.message as string) || '',
        },
      }
    }

    if (funcRef.refName === 'transform') {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:transform',
        config: {
          ...baseConfig,
          language: (args.language as string) || 'jsonata',
          expression: (args.expression as string) || '',
        },
      }
    }

    if (funcRef.refName === 'set-variable') {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:set-variable',
        config: {
          ...baseConfig,
          name: (args.name as string) || '',
          value: args.value,
          scope: (args.scope as string) || 'workflow',
        },
      }
    }

    // Signoff / Approval action
    if (funcRef.refName === 'signoff') {
      const args = funcRef.arguments || {}
      return {
        nodeType: 'action:signoff',
        config: {
          ...baseConfig,
          title: (args.title as string) || 'Approval Required',
          assigneeType: (args.assigneeType as string) || 'manager',
          owner: (args.owner as string[]) || ['manager'],
          formFields: (args.formFields as string[]) || ['comment'],
          outcomes: (args.outcomes as string[]) || ['approved', 'rejected'],
        },
      }
    }
  }

  // Default to log action
  return {
    nodeType: 'action:log',
    config: { ...baseConfig, level: 'info', message: `Action: ${action.name || 'unnamed'}` },
  }
}

/**
 * Map switch state to if-else or switch nodes
 */
function mapSwitchState(
  state: Extract<WorkflowState, { type: 'switch' }>
): { nodeType: string; config: Record<string, unknown> } {
  const baseConfig: Record<string, unknown> = {
    label: state.name,
  }

  const conditions = state.dataConditions || []

  // If there's only one condition with a simple expression, use if-else
  if (conditions.length === 1 && state.defaultCondition) {
    return {
      nodeType: 'logic:if-else',
      config: {
        ...baseConfig,
        condition: conditions[0].condition || '',
      },
    }
  }

  // Multiple conditions = switch
  return {
    nodeType: 'logic:switch',
    config: {
      ...baseConfig,
      expression: '', // Will need to be manually set
      cases: conditions.map(c => ({
        value: c.name || c.condition || 'case',
        label: c.name || c.condition || 'Case',
      })),
      hasDefault: !!state.defaultCondition,
    },
  }
}

/**
 * Extract transitions from a state and create workflow links
 */
function extractTransitions(
  state: WorkflowState,
  stateMap: Map<string, WorkflowStep>
): WorkflowLink[] {
  const links: WorkflowLink[] = []
  const sourceStep = stateMap.get(state.name)
  if (!sourceStep) return links

  // Handle different transition patterns
  if ('transition' in state && state.transition) {
    const targetName = typeof state.transition === 'string'
      ? state.transition
      : state.transition.nextState
    const targetStep = stateMap.get(targetName)

    if (targetStep) {
      links.push(createWorkflowLink(
        `link-${sourceStep.id}-${targetStep.id}`,
        sourceStep.id,
        targetStep.id
      ))
    }
  }

  // Handle data conditions (switch states)
  if ('dataConditions' in state && state.dataConditions) {
    state.dataConditions.forEach((condition, index) => {
      const targetName = typeof condition.transition === 'string'
        ? condition.transition
        : condition.transition?.nextState

      if (targetName) {
        const targetStep = stateMap.get(targetName)
        if (targetStep) {
          const handleId = index === 0 ? 'true' : condition.name || `case-${index}`
          links.push(createWorkflowLink(
            `link-${sourceStep.id}-${targetStep.id}-${index}`,
            sourceStep.id,
            targetStep.id,
            {
              sourcePortId: handleId,
              condition: condition.condition
                ? { language: 'jsonata', expression: condition.condition }
                : undefined,
            }
          ))
        }
      }
    })
  }

  // Handle default condition
  if ('defaultCondition' in state && state.defaultCondition) {
    const defaultTransition = state.defaultCondition.transition
    const targetName = typeof defaultTransition === 'string'
      ? defaultTransition
      : defaultTransition?.nextState

    if (targetName && targetName !== 'End') {
      const targetStep = stateMap.get(targetName)
      if (targetStep) {
        links.push(createWorkflowLink(
          `link-${sourceStep.id}-${targetStep.id}-default`,
          sourceStep.id,
          targetStep.id,
          { sourcePortId: 'false' }
        ))
      }
    }
  }

  return links
}

/**
 * Parse ISO 8601 duration to milliseconds
 */
function parseDuration(duration: string): number {
  if (!duration) return 5000

  // Parse PT5S, PT1M, PT1H format
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (match) {
    const hours = parseInt(match[1] || '0', 10)
    const minutes = parseInt(match[2] || '0', 10)
    const seconds = parseInt(match[3] || '0', 10)
    return (hours * 3600 + minutes * 60 + seconds) * 1000
  }

  // Try parsing as plain number (milliseconds)
  const ms = parseInt(duration, 10)
  if (!isNaN(ms)) return ms

  return 5000 // Default 5 seconds
}

/**
 * Import workflow from JSON string
 */
export function importFromJson(json: string): WorkflowDefinition {
  const dsl = JSON.parse(json) as ServerlessWorkflow
  return importFromServerlessWorkflow(dsl)
}

export default {
  importFromServerlessWorkflow,
  importFromJson,
}
