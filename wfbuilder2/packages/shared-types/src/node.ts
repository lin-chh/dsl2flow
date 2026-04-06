/**
 * Node type definitions and metadata
 */

export interface NodeDefinition {
  id: string;
  category: NodeCategory;
  version: string;
  displayName: string;
  description: string;
  icon?: string;
  color: string;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  configSchema: JSONSchema;
  defaultConfig: NodeConfig;
  capabilities: NodeCapability[];
}

export type NodeCategory =
  | 'control_flow'
  | 'task'
  | 'event'
  | 'data'
  | 'custom';

export interface PortDefinition {
  id: string;
  name: string;
  type: DataType;
  required: boolean;
  multiple: boolean;
  description?: string;
}

export type DataType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'object'
  | 'array'
  | 'any';

export type NodeCapability =
  | 'async'
  | 'conditional'
  | 'loop'
  | 'parallel'
  | 'event-driven';

/**
 * JSON Schema type for config validation
 */
export interface JSONSchema {
  type: 'object';
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
  description?: string;
  title?: string;
}

export interface JSONSchemaProperty {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null';
  description?: string;
  default?: unknown;
  enum?: unknown[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  format?: string;
  items?: JSONSchemaProperty;
  properties?: Record<string, JSONSchemaProperty>;
}

export interface NodeConfig {
  [key: string]: unknown;
}

/**
 * Built-in node type IDs
 */
export const BUILTIN_NODE_TYPES = {
  START: 'start',
  END: 'end',
  TASK: 'task',
  CONDITION: 'condition',
  SWITCH: 'switch',
  FOREACH: 'foreach',
  PARALLEL: 'parallel',
  SLEEP: 'sleep',
  EVENT: 'event',
  SUBFLOW: 'subflow',
} as const;

/**
 * Create a basic node definition
 */
export function createNodeDefinition(
  id: string,
  displayName: string,
  category: NodeCategory,
  color: string,
  configSchema: JSONSchema
): NodeDefinition {
  return {
    id,
    category,
    version: '1.0.0',
    displayName,
    description: '',
    color,
    inputs: [],
    outputs: [],
    configSchema,
    defaultConfig: {},
    capabilities: [],
  };
}
