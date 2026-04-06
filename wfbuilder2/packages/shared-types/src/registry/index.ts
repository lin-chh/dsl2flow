/**
 * Node Registry
 *
 * Contracts and implementations for node plugin registration.
 */

// Contracts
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
} from './node-definition.js';
export { createNodeDefinition } from './node-definition.js';

// Validation types
export type {
  ValidationIssue,
  ValidationSeverity,
} from './validation.js';
export {
  createError,
  createWarning,
  createInfo,
  hasErrors,
  filterBySeverity,
  ValidationCodes,
} from './validation.js';

// Implementation
export {
  DefaultNodeRegistry,
  getGlobalRegistry,
  resetGlobalRegistry,
} from './node-registry-impl.js';
