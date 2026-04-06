/**
 * Node Plugin Definition
 *
 * Contract that node type plugins must implement.
 * This defines the complete specification for a node type,
 * including its UI, configuration schema, validation, and DSL generation.
 */

import type { PortDefinition } from '../models/workflow.js';
import type { ValidationIssue } from './validation.js';

/**
 * NodeDefinition - Complete specification for a node type
 *
 * This is the plugin contract that defines:
 * - Metadata (type, label, category, etc.)
 * - Default data creation
 * - Editor configuration (forms, UI)
 * - Graph behavior (ports, connections)
 * - Validation logic
 * - DSL transformation
 */
export interface NodeDefinition {
  /** Unique type identifier (e.g., "start", "action", "condition") */
  type: string;

  /** Display label for UI */
  label: string;

  /** Category for grouping in palette */
  category: NodeCategory;

  /** Optional description */
  description?: string;

  /** Icon identifier (e.g., Lucide icon name) */
  icon?: string;

  /**
   * Create default data for a new node instance.
   * Called when user adds a node to the canvas.
   */
  createDefaultData(): Record<string, unknown>;

  /**
   * Editor configuration for this node type
   */
  editor: NodeEditorConfig;

  /**
   * Graph/canvas behavior configuration
   */
  graph: NodeGraphConfig;

  /**
   * Validate a node instance.
   * Returns array of validation issues (empty if valid).
   */
  validate?(context: NodeValidationContext): ValidationIssue[];

  /**
   * Transform this node to DSL format.
   * Returns the DSL representation for this node.
   */
  toDsl?(context: NodeDslContext): unknown;
}

/**
 * Node category for palette organization
 */
export type NodeCategory =
  | 'start'
  | 'end'
  | 'action'
  | 'control'
  | 'data'
  | 'event'
  | 'integration'
  | 'custom';

/**
 * Editor configuration for a node type
 */
export interface NodeEditorConfig {
  /**
   * JSON Schema for the configuration form.
   * Used to generate the properties panel form.
   */
  formSchema: JSONSchema;

  /**
   * UI Schema for customizing form layout.
   * Optional - provides control over form rendering.
   */
  uiSchema?: UiSchema;

  /**
   * Custom React component for advanced editing.
   * If provided, this overrides the generated form.
   */
  customEditor?: string; // Component identifier
}

/**
 * Graph/canvas behavior configuration
 */
export interface NodeGraphConfig {
  /**
   * Input port definitions.
   * Defines what connections can come into this node.
   */
  inputs: PortDefinition[] | ((props: NodePortProps) => PortDefinition[]);

  /**
   * Output port definitions.
   * Defines what connections can go out from this node.
   */
  outputs: PortDefinition[] | ((props: NodePortProps) => PortDefinition[]);

  /**
   * Whether this node type can be a workflow start point.
   * Default: false
   */
  canStart?: boolean;

  /**
   * Whether this node type can be a workflow end point.
   * Default: false
   */
  canEnd?: boolean;

  /**
   * Maximum number of incoming connections allowed.
   * undefined = unlimited
   */
  maxInputs?: number;

  /**
   * Maximum number of outgoing connections allowed.
   * undefined = unlimited
   */
  maxOutputs?: number;

  /**
   * Whether this node can be deleted by the user.
   * Default: true
   */
  deletable?: boolean;

  /**
   * Whether this node can be duplicated.
   * Default: true
   */
  duplicatable?: boolean;

  /**
   * Visual styling hints
   */
  style?: {
    /** Background color (CSS color) */
    backgroundColor?: string;
    /** Border color (CSS color) */
    borderColor?: string;
    /** Text color (CSS color) */
    textColor?: string;
    /** Node shape */
    shape?: 'rectangle' | 'rounded' | 'diamond' | 'circle';
    /** Default width */
    width?: number;
    /** Default height */
    height?: number;
  };
}

/**
 * Props passed to dynamic port definition functions
 */
export interface NodePortProps {
  /** Current node configuration */
  config: Record<string, unknown>;
}

/**
 * Context for node validation
 */
export interface NodeValidationContext {
  /** The node being validated */
  nodeId: string;

  /** Node type */
  nodeType: string;

  /** Node configuration data */
  data: Record<string, unknown>;

  /** Full workflow context */
  workflow: {
    steps: Array<{ id: string; type: string; name: string }>;
    links: Array<{ id: string; sourceStepId: string; targetStepId: string }>;
  };

  /** Helper to resolve variable references */
  resolveVariable?: (name: string) => unknown;
}

/**
 * Context for DSL generation
 */
export interface NodeDslContext {
  /** The node being transformed */
  nodeId: string;

  /** Node type */
  nodeType: string;

  /** Node name */
  nodeName: string;

  /** Node configuration */
  data: Record<string, unknown>;

  /** Incoming links */
  incomingLinks: Array<{
    id: string;
    sourceStepId: string;
    condition?: string;
  }>;

  /** Outgoing links */
  outgoingLinks: Array<{
    id: string;
    targetStepId: string;
    condition?: string;
  }>;

  /** DSL format being generated */
  format: 'serverless-workflow' | 'bpmn' | 'camunda';

  /** Helper to generate DSL for connected nodes */
  generateChildDsl: (stepId: string) => unknown;
}

/**
 * JSON Schema for form generation
 */
export interface JSONSchema {
  type: 'object';
  title?: string;
  description?: string;
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface JSONSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'null';
  title?: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  const?: unknown;

  // String constraints
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: 'email' | 'uri' | 'date' | 'date-time' | 'color' | 'markdown' | 'code';

  // Number constraints
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  multipleOf?: number;

  // Object constraints
  required?: string[];
  properties?: Record<string, JSONSchemaProperty>;

  // Array constraints
  items?: JSONSchemaProperty | JSONSchemaProperty[];
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
}

/**
 * UI Schema for form layout customization
 */
export interface UiSchema {
  /** Order of properties in the form */
  'ui:order'?: string[];

  /** Global submit button options */
  'ui:submitButtonOptions'?: {
    submitText?: string;
    norender?: boolean;
    props?: Record<string, unknown>;
  };

  /** Property-specific UI options */
  [propertyName: string]: UiSchemaProperty | string[] | Record<string, unknown> | undefined;
}

export interface UiSchemaProperty {
  /** Widget to use for this property */
  'ui:widget'?:
    | 'text'
    | 'textarea'
    | 'password'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'date'
    | 'datetime'
    | 'code'
    | 'json'
    | 'markdown'
    | 'hidden';

  /** Placeholder text */
  'ui:placeholder'?: string;

  /** Help text */
  'ui:help'?: string;

  /** Whether the field is disabled */
  'ui:disabled'?: boolean;

  /** Whether the field is read-only */
  'ui:readonly'?: boolean;

  /** Autofocus */
  'ui:autofocus'?: boolean;

  /** Custom class names */
  'ui:classNames'?: string;

  /** Options for enum/select widgets */
  'ui:options'?: Record<string, unknown>;
}

/**
 * Node registry interface
 */
export interface NodeRegistry {
  /**
   * Register a node definition
   */
  register(definition: NodeDefinition): void;

  /**
   * Get a node definition by type
   */
  get(type: string): NodeDefinition | undefined;

  /**
   * Get all registered node definitions
   */
  getAll(): NodeDefinition[];

  /**
   * Get node definitions by category
   */
  getByCategory(category: NodeCategory): NodeDefinition[];

  /**
   * Check if a node type is registered
   */
  has(type: string): boolean;

  /**
   * Unregister a node type
   */
  unregister(type: string): void;
}

/**
 * Create a base node definition with defaults
 */
export function createNodeDefinition(
  type: string,
  label: string,
  category: NodeCategory,
  overrides: Partial<Omit<NodeDefinition, 'type' | 'label' | 'category'>> = {}
): NodeDefinition {
  return {
    type,
    label,
    category,
    description: '',
    createDefaultData: () => ({ label }),
    editor: {
      formSchema: {
        type: 'object',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: label,
          },
        },
      },
    },
    graph: {
      inputs: [{ id: 'input', name: 'Input', dataType: 'any', required: false, multiple: true }],
      outputs: [{ id: 'output', name: 'Output', dataType: 'any', required: false, multiple: true }],
      canStart: false,
      canEnd: false,
    },
    ...overrides,
  };
}
