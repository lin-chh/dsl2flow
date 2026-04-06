/**
 * Validation types for node plugins
 */

/**
 * Validation issue severity
 */
export type ValidationSeverity = 'error' | 'warning' | 'info';

/**
 * Validation issue
 */
export interface ValidationIssue {
  /** Severity level */
  severity: ValidationSeverity;

  /** Error code */
  code: string;

  /** Human-readable message */
  message: string;

  /** Path to the problematic property (dot notation) */
  path?: string;

  /** Quick fix suggestion */
  suggestion?: string;
}

/**
 * Create an error validation issue
 */
export function createError(
  code: string,
  message: string,
  options: { path?: string; suggestion?: string } = {}
): ValidationIssue {
  return {
    severity: 'error',
    code,
    message,
    path: options.path,
    suggestion: options.suggestion,
  };
}

/**
 * Create a warning validation issue
 */
export function createWarning(
  code: string,
  message: string,
  options: { path?: string; suggestion?: string } = {}
): ValidationIssue {
  return {
    severity: 'warning',
    code,
    message,
    path: options.path,
    suggestion: options.suggestion,
  };
}

/**
 * Create an info validation issue
 */
export function createInfo(
  code: string,
  message: string,
  options: { path?: string } = {}
): ValidationIssue {
  return {
    severity: 'info',
    code,
    message,
    path: options.path,
  };
}

/**
 * Check if an array of issues contains any errors
 */
export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === 'error');
}

/**
 * Filter issues by severity
 */
export function filterBySeverity(
  issues: ValidationIssue[],
  severity: ValidationSeverity
): ValidationIssue[] {
  return issues.filter((issue) => issue.severity === severity);
}

/**
 * Common validation error codes
 */
export const ValidationCodes = {
  // Structural errors
  MISSING_REQUIRED_FIELD: 'VAL001',
  INVALID_FIELD_TYPE: 'VAL002',
  FIELD_OUT_OF_RANGE: 'VAL003',
  INVALID_FORMAT: 'VAL004',
  UNKNOWN_PROPERTY: 'VAL005',

  // Workflow structure errors
  UNCONNECTED_NODE: 'WF001',
  DISCONNECTED_GRAPH: 'WF002',
  CIRCULAR_REFERENCE: 'WF003',
  INVALID_START_NODE: 'WF004',
  MISSING_END_NODE: 'WF005',

  // DSL errors
  UNSUPPORTED_DSL_FEATURE: 'DSL001',
  INVALID_EXPRESSION: 'DSL002',
  MISSING_REQUIRED_OUTPUT: 'DSL003',
} as const;
