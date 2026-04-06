/**
 * Built-in Node Definitions
 *
 * Pre-defined node types organized by category.
 */

import { getNodeRegistry, type UINodeDefinition } from '../NodeRegistry'

// Category exports
export { TriggerNodes } from './trigger-nodes'
export { ActionNodes } from './action-nodes'
export { LogicNodes } from './logic-nodes'
export { FlowControlNodes } from './flow-control-nodes'
export { IntegrationNodes } from './integration-nodes'

// Individual node exports
export {
  WebhookTriggerNode,
  ScheduleTriggerNode,
  EventTriggerNode,
  ManualTriggerNode,
} from './trigger-nodes'

export {
  HttpRequestNode,
  TransformNode,
  DatabaseNode,
  LogNode,
  SetVariableNode,
} from './action-nodes'

export {
  IfElseNode,
  SwitchNode,
  ForEachNode,
  WhileNode,
  TryCatchNode,
} from './logic-nodes'

export {
  DelayNode,
  WaitEventNode,
  ParallelNode,
  JoinNode,
  SubflowNode,
} from './flow-control-nodes'

export {
  EmailNode,
  SlackNode,
  WebhookOutNode,
  S3Node,
} from './integration-nodes'

// Import for registration
import { TriggerNodes } from './trigger-nodes'
import { ActionNodes } from './action-nodes'
import { LogicNodes } from './logic-nodes'
import { FlowControlNodes } from './flow-control-nodes'
import { IntegrationNodes } from './integration-nodes'

/**
 * All built-in nodes as a flat array
 */
export const AllBuiltInNodes: UINodeDefinition[] = [
  ...TriggerNodes,
  ...ActionNodes,
  ...LogicNodes,
  ...FlowControlNodes,
  ...IntegrationNodes,
]

/**
 * Register all built-in nodes with the global registry
 */
export function registerBuiltInNodes(): void {
  const registry = getNodeRegistry()

  for (const node of AllBuiltInNodes) {
    registry.register(node)
  }

  console.log(`[BuiltInNodes] Registered ${AllBuiltInNodes.length} built-in node types`)
}

/**
 * Category metadata for display
 */
export const CategoryMetadata: Record<
  string,
  { label: string; icon: string; color: string; description: string }
> = {
  trigger: {
    label: 'Triggers',
    icon: 'Zap',
    color: '#3b82f6',
    description: 'Entry points for workflows',
  },
  action: {
    label: 'Actions',
    icon: 'Play',
    color: '#10b981',
    description: 'Perform operations',
  },
  logic: {
    label: 'Logic',
    icon: 'GitBranch',
    color: '#f59e0b',
    description: 'Decision making and branching',
  },
  'flow-control': {
    label: 'Flow Control',
    icon: 'Split',
    color: '#14b8a6',
    description: 'Orchestration and timing',
  },
  integration: {
    label: 'Integrations',
    icon: 'Plug',
    color: '#ec4899',
    description: 'External services',
  },
}

/**
 * Get category display info
 */
export function getCategoryInfo(
  category: string
): { label: string; icon: string; color: string; description: string } {
  return (
    CategoryMetadata[category] || {
      label: category,
      icon: 'Box',
      color: '#6b7280',
      description: '',
    }
  )
}

/**
 * Get ordered category list
 */
export function getCategoryOrder(): string[] {
  return ['trigger', 'action', 'logic', 'flow-control', 'integration']
}
