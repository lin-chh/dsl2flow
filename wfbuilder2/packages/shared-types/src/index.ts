/**
 * Shared types for Workflow Builder
 * Explicit exports to avoid naming collisions
 */

// ============================================================================
// Models - Editor Graph (UI layer)
// ============================================================================
export type {
  FlowNode,
  FlowEdge,
  NodePosition,
  NodeSize,
  NodeStyle,
  NodeProps,
  PortHandle,
  Viewport,
  EditorGraph,
} from './models/editor-graph.js';
export { createFlowNode, createFlowEdge } from './models/editor-graph.js';

// ============================================================================
// Models - Canonical Workflow (Domain layer)
// ============================================================================
export type {
  WorkflowDefinition,
  WorkflowStep,
  WorkflowLink,
  PortDefinition,
  PositionHint,
  RetryPolicy,
  ConditionExpression,
  WorkflowVariable,
  VariableType,
  WorkflowConfig,
  WorkflowValidationResult,
  WorkflowValidationError,
  WorkflowValidationWarning,
} from './models/workflow.js';
export {
  createEmptyWorkflowDefinition,
  createWorkflowStep,
  createWorkflowLink,
} from './models/workflow.js';

// ============================================================================
// Registry - Node Plugin Contracts
// ============================================================================
export type {
  NodeDefinition,
  NodeCategory,
  NodeEditorConfig,
  NodeGraphConfig,
  NodePortProps,
  NodeValidationContext,
  NodeDslContext,
  JSONSchema,
  JSONSchemaProperty,
  UiSchema,
  UiSchemaProperty,
  NodeRegistry,
} from './registry/index.js';
export {
  createNodeDefinition,
  // Validation utilities
  createError,
  createWarning,
  createInfo,
  hasErrors,
  filterBySeverity,
  ValidationCodes,
  // Registry implementation
  DefaultNodeRegistry,
  getGlobalRegistry,
  resetGlobalRegistry,
} from './registry/index.js';
export type {
  ValidationIssue,
  ValidationSeverity,
} from './registry/index.js';

// ============================================================================
// Graph Transformations
// ============================================================================
export {
  flowNodeToWorkflowStep,
  flowEdgeToWorkflowLink,
  editorGraphToWorkflowDefinition,
  workflowStepToFlowNode,
  workflowLinkToFlowEdge,
  workflowDefinitionToEditorGraph,
  calculateGraphBounds,
  centerViewportOnGraph,
  autoLayoutNodes,
} from './transforms/index.js';

// ============================================================================
// Built-in Node Definitions
// ============================================================================
export {
  // Start node
  StartNode,
  createStartNodeDefinition,
  type StartNodeConfig,

  // Action node
  ActionNode,
  createActionNodeDefinition,
  type ActionNodeConfig,
  type ActionType,

  // Condition node
  ConditionNode,
  createConditionNodeDefinition,
  type ConditionNodeConfig,
  type Condition,
  type ConditionOperator,

  // End node
  EndNode,
  createEndNodeDefinition,
  type EndNodeConfig,

  // Utilities
  BuiltInNodes,
  getAllBuiltInNodes,
  getBuiltInNode,
} from './nodes/index.js';

// ============================================================================
// Legacy exports (keep for backward compatibility)
// ============================================================================
export type {
  WorkflowGraph,
  DomainNode,
  DomainEdge,
  Position,
  NodeConfig,
  RetryPolicy as WorkflowRetryPolicy,
  Expression,
  VariableDefinition,
} from './workflow.js';
export { createEmptyWorkflow } from './workflow.js';

export type {
  NodeDefinition as LegacyNodeDefinition,
  NodeCategory as LegacyNodeCategory,
  PortDefinition as LegacyPortDefinition,
  DataType,
  NodeCapability,
  JSONSchema as LegacyJSONSchema,
} from './node.js';
export { BUILTIN_NODE_TYPES, createNodeDefinition as createLegacyNodeDefinition } from './node.js';

export type {
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ValidationTarget,
} from './validation.js';
export {
  createValidResult,
  createInvalidResult,
  ValidationErrorCodes,
  mergeValidationResults,
} from './validation.js';

export type {
  DSLFormat,
  DSLExportRequest,
  DSLExportResponse,
  ExportWarning,
  DSLGenerationOptions,
} from './dsl.js';
export { SUPPORTED_DSL_FORMATS } from './dsl.js';
