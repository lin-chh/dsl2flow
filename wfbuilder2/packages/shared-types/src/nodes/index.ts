/**
 * Built-in node definitions
 *
 * Pre-defined node types for common workflow patterns.
 */

export { StartNode, createStartNodeDefinition, type StartNodeConfig } from './start-node.js';
export { ActionNode, createActionNodeDefinition, type ActionNodeConfig, type ActionType } from './action-node.js';
export { ConditionNode, createConditionNodeDefinition, type ConditionNodeConfig, type Condition, type ConditionOperator } from './condition-node.js';
export { EndNode, createEndNodeDefinition, type EndNodeConfig } from './end-node.js';

// New extensible node plugins
export { DelayNode, createDelayNodeDefinition, type DelayNodeConfig, type DurationFormat } from './delay-node.js';
export { EventWaitNode, createEventWaitNodeDefinition, type EventWaitNodeConfig, type EventCorrelation } from './event-wait-node.js';
export { ParallelNode, createParallelNodeDefinition, type ParallelNodeConfig, type ParallelBranch, type CompletionType } from './parallel-node.js';

/**
 * Registry of all built-in nodes
 */
import type { NodeDefinition } from '../registry/node-definition.js';
import { StartNode } from './start-node.js';
import { ActionNode } from './action-node.js';
import { ConditionNode } from './condition-node.js';
import { EndNode } from './end-node.js';
import { DelayNode } from './delay-node.js';
import { EventWaitNode } from './event-wait-node.js';
import { ParallelNode } from './parallel-node.js';

/**
 * Registry of all built-in nodes including plugin extensions.
 *
 * New nodes are automatically registered here without modifying
 * the core editor architecture. The editor discovers these nodes
 * through the registry at runtime.
 */
export const BuiltInNodes: Record<string, NodeDefinition> = {
  // Core nodes
  [StartNode.type]: StartNode,
  [ActionNode.type]: ActionNode,
  [ConditionNode.type]: ConditionNode,
  [EndNode.type]: EndNode,

  // Plugin nodes (added without core changes)
  [DelayNode.type]: DelayNode,
  [EventWaitNode.type]: EventWaitNode,
  [ParallelNode.type]: ParallelNode,
};

/**
 * Get all built-in node definitions
 */
export function getAllBuiltInNodes(): NodeDefinition[] {
  return Object.values(BuiltInNodes);
}

/**
 * Get a built-in node by type
 */
export function getBuiltInNode(type: string): NodeDefinition | undefined {
  return BuiltInNodes[type];
}
