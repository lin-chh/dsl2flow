/**
 * Serverless Workflow DSL Exporter
 *
 * Converts canonical WorkflowDefinition to Serverless Workflow DSL JSON.
 * Follows the CNCF Serverless Workflow Specification v0.8+
 *
 * Specification: https://github.com/serverlessworkflow/specification
 */

import type {
  WorkflowDefinition,
  WorkflowStep,
  WorkflowLink,
} from '@workflow-builder/shared-types'
import { getNodeRegistry } from '../registry'

// Serverless Workflow DSL types
export interface ServerlessWorkflow {
  id: string
  name: string
  version: string
  description?: string
  start: string
  states: WorkflowState[]
  functions?: WorkflowFunction[]
  events?: WorkflowEvent[]
  retries?: RetryPolicy[]
  secrets?: string[]
  constants?: Record<string, unknown>
  timeouts?: WorkflowTimeouts
  errors?: ErrorHandler[]
}

export type WorkflowState =
  | EventState
  | OperationState
  | SwitchState
  | SleepState
  | ParallelState
  | ForEachState
  | CallbackState
  | EndState

export interface BaseState {
  name: string
  type: string
  end?: boolean | EndDefinition
  transition?: string | TransitionDefinition
  metadata?: Record<string, unknown>
}

export interface EventState extends BaseState {
  type: 'event'
  onEvents: OnEventDefinition[]
}

export interface OperationState extends BaseState {
  type: 'operation'
  actions: ActionDefinition[]
}

export interface SwitchState extends BaseState {
  type: 'switch'
  dataConditions?: DataConditionDefinition[]
  eventConditions?: EventConditionDefinition[]
  defaultCondition?: DefaultConditionDefinition
}

export interface SleepState extends BaseState {
  type: 'sleep'
  duration: string
}

export interface ParallelState extends BaseState {
  type: 'parallel'
  branches: BranchDefinition[]
  completionType?: 'and' | 'or'
}

export interface ForEachState extends BaseState {
  type: 'foreach'
  inputCollection: string
  iterationParam: string
  actions: ActionDefinition[]
}

export interface CallbackState extends BaseState {
  type: 'callback'
  action: ActionDefinition
  eventRef: string
}

export interface EndState extends BaseState {
  type: 'end'
  compensate?: boolean
  produceEvents?: ProduceEventDefinition[]
}

// Supporting definitions
export interface EndDefinition {
  produceEvents?: ProduceEventDefinition[]
  compensate?: boolean
  continueAs?: ContinueAsDefinition
}

export interface TransitionDefinition {
  nextState: string
  produceEvents?: ProduceEventDefinition[]
  compensate?: boolean
}

export interface ProduceEventDefinition {
  eventRef: string
  data?: string
}

export interface ContinueAsDefinition {
  workflowId: string
  version?: string
  data?: string
  workflowExecTimeout?: string
}

export interface OnEventDefinition {
  eventRefs: string[]
  actions?: ActionDefinition[]
  eventDataFilter?: EventDataFilter
}

export interface EventDataFilter {
  data: string
  toStateData?: string
}

export interface ActionDefinition {
  name?: string
  functionRef?: string | FunctionRefDefinition
  eventRef?: string
  subFlowRef?: string | SubFlowRefDefinition
  sleep?: SleepDefinition
  retryRef?: string
  nonRetryableErrors?: string[]
  retryableErrors?: string[]
  actionDataFilter?: ActionDataFilter
  condition?: string
}

export interface FunctionRefDefinition {
  refName: string
  arguments?: Record<string, unknown>
}

export interface SubFlowRefDefinition {
  workflowId: string
  version?: string
  waitForCompletion?: boolean
}

export interface SleepDefinition {
  before?: string
  after?: string
}

export interface ActionDataFilter {
  fromStateData?: string
  results: string
  toStateData?: string
}

export interface DataConditionDefinition {
  name?: string
  condition: string
  transition?: string | TransitionDefinition
  end?: boolean | EndDefinition
}

export interface EventConditionDefinition {
  name?: string
  eventRef: string
  transition?: string | TransitionDefinition
  end?: boolean | EndDefinition
}

export interface DefaultConditionDefinition {
  transition?: string | TransitionDefinition
  end?: boolean | EndDefinition
}

export interface BranchDefinition {
  name: string
  actions: ActionDefinition[]
}

export interface WorkflowFunction {
  name: string
  operation: string
  type?: 'rest' | 'asyncapi' | 'rpc' | 'expression' | 'custom'
  metadata?: Record<string, unknown>
}

export interface WorkflowEvent {
  name: string
  type: string
  source?: string
  correlation?: CorrelationDefinition[]
}

export interface CorrelationDefinition {
  contextAttributeName: string
  contextAttributeValue?: string
}

export interface RetryPolicy {
  name: string
  delay: string
  maxDelay?: string
  increment?: string
  multiplier?: number
  maxAttempts: number
  jitter?: number
}

export interface WorkflowTimeouts {
  workflowExecTimeout?: string | WorkflowExecTimeout
  stateExecTimeout?: string
  actionExecTimeout?: string
  branchExecTimeout?: string
  eventTimeout?: string
}

export interface WorkflowExecTimeout {
  duration: string
  interrupt?: boolean
  runBefore?: string
}

export interface ErrorHandler {
  errorRef?: string
  errorRefs?: string[]
  transition?: string | TransitionDefinition
  end?: boolean | EndDefinition
}

/**
 * Export a workflow definition to Serverless Workflow DSL
 */
export function exportToServerlessWorkflow(
  workflow: WorkflowDefinition
): ServerlessWorkflow {
  const registry = getNodeRegistry()

  // Build states from workflow steps
  const states = workflow.steps.map(step => {
    // Check if node definition has custom toDsl handler
    const nodeDef = registry.get(step.type)
    if (nodeDef?.toDsl) {
      try {
        const context: import('@workflow-builder/shared-types').NodeDslContext = {
          nodeId: step.id,
          nodeType: step.type,
          nodeName: step.name,
          data: step.config,
          incomingLinks: workflow.links
            .filter(l => l.targetStepId === step.id)
            .map(l => ({
              id: l.id,
              sourceStepId: l.sourceStepId,
              condition: l.condition?.expression,
            })),
          outgoingLinks: workflow.links
            .filter(l => l.sourceStepId === step.id)
            .map(l => ({
              id: l.id,
              targetStepId: l.targetStepId,
              condition: l.condition?.expression,
            })),
          format: 'serverless-workflow',
          generateChildDsl: () => null,
        }
        const customState = nodeDef.toDsl(context) as WorkflowState
        if (customState) {
          return { ...customState, name: step.name }
        }
      } catch (err) {
        console.warn(`Custom DSL export failed for ${step.type}, using default mapping`, err)
      }
    }

    // Use default mapping
    return mapStepToState(step, workflow.links)
  })

  // Check if any state transitions to an End state (that doesn't exist yet)
  const hasTransitionToEnd = states.some(s => s.transition === 'End')

  // Check if we already have an end state or end definition
  const hasExplicitEnd = states.some(s => s.end || s.type === 'end')

  // Add implicit End state if needed
  if (!hasExplicitEnd && hasTransitionToEnd) {
    states.push({
      name: 'End',
      type: 'end',
      end: true,
    })
  }

  // Find start state
  const startStep = workflow.steps.find(s => s.id === workflow.startStepId)
  const startStateName = startStep?.name || states[0]?.name || 'Start'

  return {
    id: workflow.id,
    name: workflow.name,
    version: workflow.version,
    description: workflow.description,
    start: startStateName,
    states,
    functions: extractFunctions(workflow),
    events: extractEvents(workflow),
    constants: workflow.config,
  }
}

/**
 * Map a workflow step to a Serverless Workflow state
 */
function mapStepToState(step: WorkflowStep, links: WorkflowLink[]): WorkflowState {
  const outgoingLinks = links.filter(l => l.sourceStepId === step.id)
  // Base state properties that are common to all state types
  const baseState: Pick<BaseState, 'name' | 'metadata'> = {
    name: step.name,
    metadata: step.metadata,
  }

  // Map by step type
  switch (true) {
    case step.type.startsWith('trigger:'):
      return mapTriggerState(step, outgoingLinks, baseState)

    case step.type.startsWith('action:'):
      return mapActionState(step, outgoingLinks, baseState)

    case step.type.startsWith('logic:'):
      return mapLogicState(step, outgoingLinks, baseState)

    case step.type.startsWith('flow:'):
      return mapFlowState(step, outgoingLinks, baseState)

    case step.type.startsWith('end:'):
      return mapEndState(step, baseState)

    default:
      // Default to operation state
      return mapActionState(step, outgoingLinks, baseState)
  }
}

/**
 * Map trigger nodes to event states
 */
function mapTriggerState(
  step: WorkflowStep,
  outgoingLinks: WorkflowLink[],
  base: Pick<BaseState, 'name' | 'metadata'>
): WorkflowState {
  // Triggers use implicit End state (transition to 'End') rather than end: true
  const transitions = buildTransitions(outgoingLinks, true)

  switch (step.type) {
    case 'trigger:webhook':
      return {
        ...base,
        type: 'event',
        onEvents: [
          {
            eventRefs: ['WebhookEvent'],
            actions: [],
          },
        ],
        ...transitions,
      }

    case 'trigger:schedule':
      return {
        ...base,
        type: 'sleep',
        duration: step.config.cron as string || 'PT1H',
        ...transitions,
      }

    case 'trigger:event':
      return {
        ...base,
        type: 'event',
        onEvents: [
          {
            eventRefs: [step.config.eventType as string || 'CustomEvent'],
            actions: [],
          },
        ],
        ...transitions,
      }

    case 'trigger:manual':
    default:
      return {
        ...base,
        type: 'operation',
        actions: [],
        ...transitions,
      }
  }
}

/**
 * Map action nodes to operation states
 */
function mapActionState(
  step: WorkflowStep,
  outgoingLinks: WorkflowLink[],
  base: Pick<BaseState, 'name' | 'metadata'>
): WorkflowState {
  // Actions use end: true directly when there are no outgoing links
  const transitions = buildTransitions(outgoingLinks, false)
  const actions: ActionDefinition[] = []

  switch (step.type) {
    case 'action:http': {
      const functionName = `http-${step.name.toLowerCase().replace(/\s+/g, '-')}`
      actions.push({
        name: step.name,
        functionRef: {
          refName: functionName,
          arguments: {
            url: step.config.url,
            method: step.config.method,
            headers: step.config.headers,
            body: step.config.body,
          },
        },
      })
      break
    }

    case 'action:database': {
      const functionName = `db-${step.name.toLowerCase().replace(/\s+/g, '-')}`
      actions.push({
        name: step.name,
        functionRef: {
          refName: functionName,
          arguments: {
            connection: step.config.connection,
            operation: step.config.operation,
            sql: step.config.sql,
            parameters: step.config.parameters,
          },
        },
      })
      break
    }

    case 'action:log': {
      actions.push({
        name: step.name,
        functionRef: {
          refName: 'log',
          arguments: {
            level: step.config.level,
            message: step.config.message,
          },
        },
      })
      break
    }

    case 'action:transform': {
      actions.push({
        name: step.name,
        functionRef: {
          refName: 'transform',
          arguments: {
            language: step.config.language,
            expression: step.config.expression,
          },
        },
      })
      break
    }

    case 'action:set-variable': {
      actions.push({
        name: step.name,
        functionRef: {
          refName: 'set-variable',
          arguments: {
            name: step.config.name,
            value: step.config.value,
            scope: step.config.scope,
          },
        },
      })
      break
    }

    case 'action:signoff': {
      actions.push({
        name: step.name,
        functionRef: {
          refName: 'signoff',
          arguments: {
            title: step.config.title,
            assigneeType: step.config.assigneeType,
            owner: step.config.owner,
            formFields: step.config.formFields,
            outcomes: step.config.outcomes,
          },
        },
      })
      break
    }

    case 'flow:delay': {
      return {
        ...base,
        type: 'sleep',
        duration: `PT${(step.config.duration as number || 5000) / 1000}S`,
        ...transitions,
      }
    }

    case 'flow:subflow': {
      actions.push({
        name: step.name,
        subFlowRef: {
          workflowId: step.config.workflowId as string,
          version: (step.config.version as string) || 'latest',
          waitForCompletion: step.config.waitForCompletion !== false,
        },
      })
      break
    }

    default:
      actions.push({
        name: step.name,
        functionRef: step.type,
      })
  }

  // Note: Error handling transitions would be processed here
  // Serverless Workflow spec uses onErrors at state level for error handling

  return {
    ...base,
    type: 'operation',
    actions,
    ...transitions,
  }
}

/**
 * Map logic nodes to switch states
 */
function mapLogicState(
  step: WorkflowStep,
  outgoingLinks: WorkflowLink[],
  base: Pick<BaseState, 'name' | 'metadata'>
): WorkflowState {
  switch (step.type) {
    case 'logic:if-else':
    case 'logic:switch': {
      const dataConditions: DataConditionDefinition[] = []
      let defaultCondition: DefaultConditionDefinition | undefined

      outgoingLinks.forEach(link => {
        if (link.condition?.expression) {
          const transitions = buildTransitions([link], true)
          dataConditions.push({
            name: link.targetStepId,
            condition: link.condition.expression,
            ...transitions,
          })
        } else {
          const transitions = buildTransitions([link], true)
          defaultCondition = transitions
        }
      })

      return {
        ...base,
        type: 'switch',
        dataConditions,
        defaultCondition,
      }
    }

    case 'logic:for-each': {
      return {
        ...base,
        type: 'foreach',
        inputCollection: step.config.arrayExpression as string || '$',
        iterationParam: (step.config.itemVariable as string) || 'item',
        actions: [],
        ...buildTransitions(outgoingLinks, true),
      }
    }

    case 'logic:while': {
      // While loops are modeled as operation + switch combination
      // For simplicity, we map to a switch state
      const dataConditions: DataConditionDefinition[] = []

      outgoingLinks.forEach(link => {
        const transitions = buildTransitions([link], true)
        dataConditions.push({
          condition: step.config.condition as string || 'true',
          ...transitions,
        })
      })

      return {
        ...base,
        type: 'switch',
        dataConditions,
      }
    }

    case 'logic:try-catch': {
      // Try-catch is modeled with error handlers
      return {
        ...base,
        type: 'operation',
        actions: [],
        ...buildTransitions(outgoingLinks, true),
      }
    }

    default:
      return {
        ...base,
        type: 'operation',
        actions: [],
        ...buildTransitions(outgoingLinks, true),
      }
  }
}

/**
 * Map flow control nodes
 */
function mapFlowState(
  step: WorkflowStep,
  outgoingLinks: WorkflowLink[],
  base: Pick<BaseState, 'name' | 'metadata'>
): WorkflowState {
  switch (step.type) {
    case 'flow:delay':
      return {
        ...base,
        type: 'sleep',
        duration: `PT${(step.config.duration as number || 5000) / 1000}S`,
        ...buildTransitions(outgoingLinks, true),
      }

    case 'flow:parallel': {
      const branches: BranchDefinition[] = outgoingLinks.map(link => ({
        name: link.targetStepId,
        actions: [],
      }))

      return {
        ...base,
        type: 'parallel',
        branches,
        completionType: (step.config.waitFor as string) === 'any' ? 'or' : 'and',
        ...buildTransitions(outgoingLinks, true),
      }
    }

    case 'flow:wait-event': {
      return {
        ...base,
        type: 'event',
        onEvents: [
          {
            eventRefs: [step.config.eventType as string || 'WaitEvent'],
          },
        ],
        ...buildTransitions(outgoingLinks, true),
      }
    }

    case 'flow:subflow': {
      return {
        ...base,
        type: 'operation',
        actions: [
          {
            name: step.name,
            subFlowRef: {
              workflowId: step.config.workflowId as string,
              version: (step.config.version as string) || 'latest',
              waitForCompletion: step.config.waitForCompletion !== false,
            },
          },
        ],
        ...buildTransitions(outgoingLinks, true),
      }
    }

    default:
      return {
        ...base,
        type: 'operation',
        actions: [],
        ...buildTransitions(outgoingLinks, true),
      }
  }
}

/**
 * Map end nodes
 */
function mapEndState(step: WorkflowStep, base: Pick<BaseState, 'name' | 'metadata'>): WorkflowState {
  const produceEvents: ProduceEventDefinition[] = []

  if (step.config.status === 'success') {
    produceEvents.push({
      eventRef: 'WorkflowCompleted',
    })
  }

  return {
    ...base,
    type: 'end',
    end: {
      produceEvents: produceEvents.length > 0 ? produceEvents : undefined,
      compensate: false,
    },
  }
}

/**
 * Build transition definition from outgoing links
 * When no links exist, returns transition to 'End' state (which is added implicitly)
 */
function buildTransitions(links: WorkflowLink[], useImplicitEnd = true): { transition?: string; end?: boolean } {
  if (links.length === 0) {
    if (useImplicitEnd) {
      return { transition: 'End' }
    }
    return { end: true }
  }

  if (links.length === 1) {
    return { transition: links[0]!.targetStepId }
  }

  // Multiple links - handled by parent state (switch, parallel)
  return {}
}

/**
 * Extract function definitions from workflow
 * Functions are deduplicated by name
 */
function extractFunctions(workflow: WorkflowDefinition): WorkflowFunction[] {
  const functionMap = new Map<string, WorkflowFunction>()

  workflow.steps.forEach(step => {
    switch (step.type) {
      case 'action:http': {
        const name = `http-${step.name.toLowerCase().replace(/\s+/g, '-')}`
        functionMap.set(name, {
          name,
          operation: step.config.url as string,
          type: 'rest',
        })
        break
      }

      case 'action:database': {
        const name = `db-${step.name.toLowerCase().replace(/\s+/g, '-')}`
        functionMap.set(name, {
          name,
          operation: `database.${step.config.operation}`,
          type: 'custom',
        })
        break
      }

      case 'action:log':
        functionMap.set('log', {
          name: 'log',
          operation: 'system.log',
          type: 'expression',
        })
        break

      case 'action:transform':
        functionMap.set('transform', {
          name: 'transform',
          operation: 'system.transform',
          type: 'expression',
        })
        break

      case 'action:set-variable':
        functionMap.set('set-variable', {
          name: 'set-variable',
          operation: 'system.setVariable',
          type: 'expression',
        })
        break

      case 'action:signoff':
        functionMap.set('signoff', {
          name: 'signoff',
          operation: 'system.signoff',
          type: 'custom',
        })
        break
    }
  })

  return Array.from(functionMap.values())
}

/**
 * Extract event definitions from workflow
 */
function extractEvents(workflow: WorkflowDefinition): WorkflowEvent[] {
  const events: WorkflowEvent[] = []

  workflow.steps.forEach(step => {
    if (step.type.startsWith('trigger:')) {
      switch (step.type) {
        case 'trigger:webhook':
          events.push({
            name: 'WebhookEvent',
            type: 'webhook',
            source: step.config.path as string,
          })
          break

        case 'trigger:event':
          events.push({
            name: step.config.eventType as string,
            type: step.config.eventType as string,
          })
          break

        case 'flow:wait-event':
          events.push({
            name: step.config.eventType as string,
            type: step.config.eventType as string,
          })
          break
      }
    }
  })

  return events
}

/**
 * Export workflow to JSON string
 */
export function exportToJson(workflow: WorkflowDefinition, pretty = true): string {
  const dsl = exportToServerlessWorkflow(workflow)
  return JSON.stringify(dsl, null, pretty ? 2 : undefined)
}

export default {
  exportToServerlessWorkflow,
  exportToJson,
}
