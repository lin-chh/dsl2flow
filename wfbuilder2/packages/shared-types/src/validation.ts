/**
 * Validation types and utilities
 */

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  type: 'structural' | 'semantic' | 'config';
  target?: ValidationTarget;
  message: string;
  code: string;
}

export interface ValidationWarning {
  type: 'style' | 'performance' | 'best_practice';
  target?: ValidationTarget;
  message: string;
  code: string;
}

export interface ValidationTarget {
  nodeId?: string;
  edgeId?: string;
  property?: string;
}

/**
 * Create a successful validation result
 */
export function createValidResult(): ValidationResult {
  return {
    valid: true,
    errors: [],
    warnings: [],
  };
}

/**
 * Create a failed validation result
 */
export function createInvalidResult(errors: ValidationError[]): ValidationResult {
  return {
    valid: false,
    errors,
    warnings: [],
  };
}

/**
 * Common validation error codes
 */
export const ValidationErrorCodes = {
  STRUCTURAL: {
    NO_START_NODE: 'E001',
    MULTIPLE_START_NODES: 'E002',
    ORPHANED_NODE: 'E003',
    DISCONNECTED_GRAPH: 'E004',
    INVALID_CONNECTION: 'E005',
    CYCLE_DETECTED: 'E006',
  },
  CONFIG: {
    MISSING_REQUIRED_FIELD: 'E100',
    INVALID_FIELD_TYPE: 'E101',
    INVALID_FIELD_VALUE: 'E102',
    SCHEMA_VIOLATION: 'E103',
  },
  SEMANTIC: {
    UNRESOLVED_VARIABLE: 'E200',
    INVALID_EXPRESSION: 'E201',
    TYPE_MISMATCH: 'E202',
  },
} as const;

/**
 * Merge multiple validation results
 */
export function mergeValidationResults(results: ValidationResult[]): ValidationResult {
  return results.reduce(
    (acc, curr) => ({
      valid: acc.valid && curr.valid,
      errors: [...acc.errors, ...curr.errors],
      warnings: [...acc.warnings, ...curr.warnings],
    }),
    createValidResult()
  );
}
