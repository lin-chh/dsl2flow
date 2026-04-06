/**
 * Parallel Node Definition
 *
 * A plugin node that executes multiple branches in parallel.
 * Demonstrates extensibility for concurrent workflow execution.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
  type NodePortProps,
} from '../registry/node-definition.js';
import type { PortDefinition } from '../models/workflow.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Branch configuration
 */
export interface ParallelBranch {
  /** Branch ID */
  id: string;

  /** Branch label */
  label: string;

  /** Branch description */
  description?: string;
}

/**
 * Completion strategy for parallel execution
 */
export type CompletionType = 'allOf' | 'anyOf' | 'atLeast';

/**
 * Parallel node configuration interface
 */
export interface ParallelNodeConfig {
  /** Node label */
  label: string;

  /** Branches to execute in parallel */
  branches: ParallelBranch[];

  /** Completion strategy */
  completionType: CompletionType;

  /** Minimum branches to complete (for atLeast strategy) */
  minCompleted?: number;

  /** Timeout for all branches (ISO 8601) */
  timeout?: string;

  /** Whether to cancel remaining branches on completion */
  cancelOnCompletion: boolean;

  /** Description */
  description?: string;
}

/**
 * Create the parallel node definition
 *
 * This node enables concurrent execution of workflow branches,
 * synchronized at the join point.
 */
export function createParallelNodeDefinition(): NodeDefinition {
  return createNodeDefinition('parallel', 'Parallel', 'control', {
    description: 'Execute multiple branches in parallel',
    icon: 'Split',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Parallel',
        branches: [
          { id: 'branch-1', label: 'Branch 1' },
          { id: 'branch-2', label: 'Branch 2' },
        ],
        completionType: 'allOf',
        cancelOnCompletion: true,
        description: 'Execute branches in parallel',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Parallel Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Parallel',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          branches: {
            type: 'array',
            title: 'Branches',
            description: 'Define parallel branches',
            minItems: 2,
            maxItems: 10,
            items: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                  title: 'Branch ID',
                },
                label: {
                  type: 'string',
                  title: 'Branch Label',
                },
                description: {
                  type: 'string',
                  title: 'Description',
                },
              },
              required: ['id', 'label'],
            },
          },
          completionType: {
            type: 'string',
            title: 'Completion Strategy',
            enum: ['allOf', 'anyOf', 'atLeast'],
            default: 'allOf',
            description: 'When to consider parallel execution complete',
          },
          minCompleted: {
            type: 'integer',
            title: 'Minimum Branches',
            minimum: 1,
            description: 'Required for "atLeast" strategy',
          },
          timeout: {
            type: 'string',
            title: 'Timeout',
            description: 'Maximum time to wait for all branches (ISO 8601)',
          },
          cancelOnCompletion: {
            type: 'boolean',
            title: 'Cancel Remaining',
            default: true,
            description: 'Cancel incomplete branches when completion criteria met',
          },
        },
        required: ['label', 'branches', 'completionType'],
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'branches', 'completionType', 'minCompleted', 'timeout', 'cancelOnCompletion'],
        description: {
          'ui:widget': 'textarea',
        },
        branches: {
          'ui:options': {
            orderable: true,
            addable: true,
            removable: true,
          },
        },
        completionType: {
          'ui:help': 'allOf: wait for all, anyOf: first to complete, atLeast: minimum count',
        },
        minCompleted: {
          'ui:widget': 'updown',
        },
        timeout: {
          'ui:help': 'Optional: e.g., PT5M for 5 minutes',
        },
      },
    },

    graph: {
      inputs: [
        {
          id: 'input',
          name: 'Input',
          dataType: 'any',
          required: true,
          multiple: false,
          description: 'Start parallel execution',
        },
      ],
      // Dynamic outputs based on branches
      outputs: (props: NodePortProps) => {
        const config = props.config as unknown as ParallelNodeConfig;
        const outputs: PortDefinition[] = [];

        // Add output for each branch
        if (config.branches) {
          for (const branch of config.branches) {
            outputs.push({
              id: branch.id,
              name: branch.label,
              dataType: 'any',
              required: false,
              multiple: false,
              description: branch.description || `Execute ${branch.label}`,
            });
          }
        }

        // Add error output
        outputs.push({
          id: 'error',
          name: 'On Error',
          dataType: 'error',
          required: false,
          multiple: false,
          description: 'Error in any branch',
        });

        // Add join/completion output
        outputs.push({
          id: 'completed',
          name: 'All Complete',
          dataType: 'any',
          required: false,
          multiple: false,
          description: 'All branches completed',
        });

        return outputs;
      },
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#e0e7ff',
        borderColor: '#6366f1',
        textColor: '#3730a3',
        shape: 'rounded',
        width: 160,
        height: 70,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as ParallelNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.branches || data.branches.length < 2) {
        issues.push(
          createError(
            ValidationCodes.MISSING_REQUIRED_FIELD,
            'At least 2 branches are required for parallel execution',
            { path: 'branches' }
          )
        );
      } else {
        // Check for duplicate branch IDs
        const branchIds = data.branches.map((b) => b.id);
        const duplicates = branchIds.filter((id, index) => branchIds.indexOf(id) !== index);
        if (duplicates.length > 0) {
          issues.push(
            createError(
              ValidationCodes.INVALID_FORMAT,
              `Duplicate branch IDs: ${duplicates.join(', ')}`,
              { path: 'branches' }
            )
          );
        }

        // Check for empty branch labels
        data.branches.forEach((branch, index) => {
          if (!branch.label || branch.label.trim() === '') {
            issues.push(
              createError(
                ValidationCodes.MISSING_REQUIRED_FIELD,
                `Branch ${index + 1}: Label is required`,
                { path: `branches[${index}].label` }
              )
            );
          }
        });

        // Warn if too many branches
        if (data.branches.length > 5) {
          issues.push(
            createWarning('VAL012', `Many parallel branches (${data.branches.length}) may impact performance`, {
              path: 'branches',
              suggestion: 'Consider sequential execution or breaking into sub-workflows',
            })
          );
        }
      }

      // Validate completion strategy
      if (data.completionType === 'atLeast') {
        if (!data.minCompleted || data.minCompleted < 1) {
          issues.push(
            createError(
              ValidationCodes.MISSING_REQUIRED_FIELD,
              'Minimum branches must be at least 1 for "atLeast" strategy',
              { path: 'minCompleted' }
            )
          );
        } else if (data.branches && data.minCompleted > data.branches.length) {
          issues.push(
            createError(
              ValidationCodes.FIELD_OUT_OF_RANGE,
              `Minimum branches (${data.minCompleted}) cannot exceed total branches (${data.branches.length})`,
              { path: 'minCompleted' }
            )
          );
        }
      }

      // Validate timeout format if provided
      if (data.timeout) {
        const iso8601Pattern = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;
        if (!iso8601Pattern.test(data.timeout)) {
          issues.push(
            createError(
              ValidationCodes.INVALID_FORMAT,
              'Timeout must be a valid ISO 8601 duration',
              { path: 'timeout' }
            )
          );
        }
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as ParallelNodeConfig;

      const branches = data.branches.map((branch) => ({
        name: branch.label,
        actions: [],
      }));

      const dsl: Record<string, unknown> = {
        name: data.label || 'Parallel',
        type: 'parallel',
        branches,
        completionType: data.completionType === 'allOf' ? 'and' : 'or',
      };

      if (data.timeout) {
        dsl.timeouts = {
          branchExecTimeout: data.timeout,
        };
      }

      return dsl;
    },
  });
}

/**
 * Singleton instance of the parallel node definition
 */
export const ParallelNode = createParallelNodeDefinition();
