/**
 * Node Registry and Plugin System
 *
 * Central exports for the node plugin architecture.
 */

// Core registry
export {
  getNodeRegistry,
  setNodeRegistry,
  resetNodeRegistry,
  defineNode,
  type UINodeDefinition,
  type JSONSchema,
  type JSONSchemaProperty,
  type UiSchema,
  type UiSchemaProperty,
  type INodeRegistry,
} from './NodeRegistry'

// Hooks
export { useNodeRegistry } from '../../hooks/useNodeRegistry'

// Plugin loader
export {
  getPluginLoader,
  setPluginLoader,
  registerNode,
  registerNodes,
  createPluginManifest,
  type IPluginLoader,
  type PluginManifest,
} from './PluginLoader'

// Built-in nodes
export {
  // Node arrays by category
  TriggerNodes,
  ActionNodes,
  LogicNodes,
  FlowControlNodes,
  IntegrationNodes,
  AllBuiltInNodes,

  // Individual nodes
  WebhookTriggerNode,
  ScheduleTriggerNode,
  EventTriggerNode,
  ManualTriggerNode,
  HttpRequestNode,
  TransformNode,
  DatabaseNode,
  LogNode,
  SetVariableNode,
  IfElseNode,
  SwitchNode,
  ForEachNode,
  WhileNode,
  TryCatchNode,
  DelayNode,
  WaitEventNode,
  ParallelNode,
  JoinNode,
  SubflowNode,
  EmailNode,
  SlackNode,
  WebhookOutNode,
  S3Node,

  // Registration
  registerBuiltInNodes,
  CategoryMetadata,
  getCategoryInfo,
  getCategoryOrder,
} from './built-in-nodes'
