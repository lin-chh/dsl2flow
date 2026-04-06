/**
 * Canonical Workflow Model
 *
 * Domain models independent of any UI framework.
 * These represent the "source of truth" for workflow definitions.
 *
 * Design principles:
 * - No dependencies on React Flow or other UI libraries
 * - Serializable to JSON/YAML
 * - Versioned for migration support
 * - Extensible through metadata
 */

/**
 * WorkflowDefinition - The canonical representation of a workflow
 *
 * This is what gets persisted to the database and exported to DSL formats.
 */
export interface WorkflowDefinition {
  /** Unique identifier */
  id: string;

  /** Human-readable name */
  name: string;

  /** Optional description */
  description?: string;

  /** Version of this workflow definition */
  version: string;

  /** Schema version for compatibility */
  schemaVersion: string;

  /** Steps in the workflow */
  steps: WorkflowStep[];

  /** Links connecting steps */
  links: WorkflowLink[];

  /** ID of the entry point step */
  startStepId: string;

  /** Global variables/constants */
  variables?: WorkflowVariable[];

  /** Execution configuration */
  config?: WorkflowConfig;

  /** Custom metadata */
  metadata?: Record<string, unknown>;

  /** Audit timestamps */
  createdAt: string;
  updatedAt: string;
}

/**
 * WorkflowStep - A single step/node in the workflow
 *
 * This is the canonical representation that is independent of UI.
 */
export interface WorkflowStep {
  /** Unique identifier within the workflow */
  id: string;

  /** Step type (references NodeDefinition.type) */
  type: string;

  /** Display name */
  name: string;

  /** Step-specific configuration */
  config: Record<string, unknown>;

  /** Input/output port definitions */
  inputs?: PortDefinition[];
  outputs?: PortDefinition[];

  /** Execution settings */
  timeout?: number;
  retryPolicy?: RetryPolicy;

  /** Position hint (for editor restoration) */
  position?: PositionHint;

  /** Whether this step can be the workflow entry point */
  canStart?: boolean;

  /** Whether this step can be a workflow exit point */
  canEnd?: boolean;

  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * WorkflowLink - A connection between two steps
 *
 * Represents the flow of execution from one step to another.
 */
export interface WorkflowLink {
  /** Unique identifier */
  id: string;

  /** Source step ID */
  sourceStepId: string;

  /** Source output port ID */
  sourcePortId?: string;

  /** Target step ID */
  targetStepId: string;

  /** Target input port ID */
  targetPortId?: string;

  /** Condition expression for conditional routing */
  condition?: ConditionExpression;

  /** Link type (default, error, etc.) */
  type?: 'default' | 'error' | 'success' | 'timeout';

  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Port definition for step inputs/outputs
 */
export interface PortDefinition {
  /** Port identifier */
  id: string;

  /** Display name */
  name: string;

  /** Data type */
  dataType: string;

  /** Whether this port is required */
  required: boolean;

  /** Whether multiple connections are allowed */
  multiple: boolean;

  /** Description */
  description?: string;
}

/**
 * Position hint for editor restoration
 */
export interface PositionHint {
  x: number;
  y: number;
}

/**
 * Retry policy for step execution
 */
export interface RetryPolicy {
  /** Maximum number of retry attempts */
  maxAttempts: number;

  /** Delay between retries in milliseconds */
  delay: number;

  /** Backoff multiplier for exponential backoff */
  backoffMultiplier?: number;

  /** Maximum delay cap in milliseconds */
  maxDelay?: number;
}

/**
 * Condition expression for conditional routing
 */
export interface ConditionExpression {
  /** Expression language (jsonata, javascript, etc.) */
  language: 'jsonata' | 'javascript' | 'simple';

  /** The expression string */
  expression: string;

  /** Description of what this condition checks */
  description?: string;
}

/**
 * Workflow variable definition
 */
export interface WorkflowVariable {
  /** Variable name */
  name: string;

  /** Data type */
  type: VariableType;

  /** Whether the variable is required */
  required: boolean;

  /** Default value */
  defaultValue?: unknown;

  /** Description */
  description?: string;
}

/** Variable types */
export type VariableType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'object'
  | 'array'
  | 'null';

/**
 * Workflow execution configuration
 */
export interface WorkflowConfig {
  /** Default timeout for steps (milliseconds) */
  defaultTimeout?: number;

  /** Whether to continue on error */
  continueOnError?: boolean;

  /** Maximum concurrent executions */
  maxConcurrency?: number;

  /** Custom settings */
  [key: string]: unknown;
}

/**
 * Create an empty workflow definition
 */
export function createEmptyWorkflowDefinition(
  id: string,
  name: string
): WorkflowDefinition {
  const now = new Date().toISOString();
  return {
    id,
    name,
    version: '1.0.0',
    schemaVersion: '1.0',
    steps: [],
    links: [],
    startStepId: '',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a workflow step
 */
export function createWorkflowStep(
  id: string,
  type: string,
  name: string,
  config: Record<string, unknown> = {}
): WorkflowStep {
  return {
    id,
    type,
    name,
    config,
  };
}

/**
 * Create a workflow link
 */
export function createWorkflowLink(
  id: string,
  sourceStepId: string,
  targetStepId: string,
  options: Partial<Omit<WorkflowLink, 'id' | 'sourceStepId' | 'targetStepId'>> = {}
): WorkflowLink {
  return {
    id,
    sourceStepId,
    targetStepId,
    ...options,
  };
}

/**
 * Validation result for a workflow
 */
export interface WorkflowValidationResult {
  valid: boolean;
  errors: WorkflowValidationError[];
  warnings: WorkflowValidationWarning[];
}

export interface WorkflowValidationError {
  type: 'structure' | 'config' | 'semantic';
  stepId?: string;
  linkId?: string;
  message: string;
  code: string;
}

export interface WorkflowValidationWarning {
  type: 'style' | 'performance' | 'compatibility';
  stepId?: string;
  linkId?: string;
  message: string;
  code: string;
}
