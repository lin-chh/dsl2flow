import type { ComponentType } from 'react'
import type { NodeProps } from '@xyflow/react'

// Re-export all node components
export { TriggerNode } from './TriggerNode'
export { ActionNode } from './ActionNode'
export { LogicNode } from './LogicNode'
export { EndNode } from './EndNode'
export { DefaultNode } from './DefaultNode'
export { SignoffNode } from './SignoffNode'

// Import for node type mapping
import { TriggerNode } from './TriggerNode'
import { ActionNode } from './ActionNode'
import { LogicNode } from './LogicNode'
import { SignoffNode } from './SignoffNode'

const nodeTypeMap: Record<string, ComponentType<NodeProps>> = {
  'trigger:manual': TriggerNode,
  'trigger:webhook': TriggerNode,
  'trigger:schedule': TriggerNode,
  'trigger:event': TriggerNode,
  'action:http': ActionNode,
  'action:database': ActionNode,
  'action:transform': ActionNode,
  'action:log': ActionNode,
  'action:set-variable': ActionNode,
  'action:signoff': SignoffNode,
  'logic:if-else': LogicNode,
  'logic:switch': LogicNode,
  'logic:for-each': LogicNode,
  'logic:while': LogicNode,
  'logic:try-catch': LogicNode,
  'flow:delay': ActionNode,
  'flow:wait-event': ActionNode,
  'flow:parallel': ActionNode,
  'flow:join': ActionNode,
  'flow:subflow': ActionNode,
  'integration:email': ActionNode,
  'integration:slack': ActionNode,
  'integration:webhook-out': ActionNode,
  'integration:s3': ActionNode,
}

export function getNodeTypes(): Record<string, ComponentType<NodeProps>> {
  return nodeTypeMap
}

export type { NodeProps } from '@xyflow/react'
