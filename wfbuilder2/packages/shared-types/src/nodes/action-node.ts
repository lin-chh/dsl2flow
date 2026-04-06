/**
 * Action Node Definition
 *
 * Represents a task or action to execute. The most common node type.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Action types
 */
export type ActionType =
  | 'http'
  | 'function'
  | 'database'
  | 'message'
  | 'delay'
  | 'log'
  | 'custom';

/**
 * Action node configuration interface
 */
export interface ActionNodeConfig {
  /** Node label */
  label: string;

  /** Type of action */
  actionType: ActionType;

  /** Action-specific configuration */
  actionConfig?: Record<string, unknown>;

  /** Timeout in milliseconds */
  timeout?: number;

  /** Retry configuration */
  retry?: {
    maxAttempts: number;
    delay: number;
  };

  /** Description */
  description?: string;
}

/**
 * Create the action node definition
 */
export function createActionNodeDefinition(): NodeDefinition {
  return createNodeDefinition('action', 'Action', 'action', {
    description: 'Execute an action or task',
    icon: 'Zap',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Action',
        actionType: 'custom',
        description: '',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Action Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Action',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          actionType: {
            type: 'string',
            title: 'Action Type',
            enum: ['http', 'function', 'database', 'message', 'delay', 'log', 'custom'],
            default: 'custom',
          },
          actionConfig: {
            type: 'object',
            title: 'Action Configuration',
            description: 'Type-specific configuration',
          },
          timeout: {
            type: 'integer',
            title: 'Timeout (ms)',
            minimum: 0,
            default: 30000,
          },
          retry: {
            type: 'object',
            title: 'Retry Configuration',
            properties: {
              maxAttempts: {
                type: 'integer',
                title: 'Max Attempts',
                minimum: 1,
                maximum: 10,
                default: 3,
              },
              delay: {
                type: 'integer',
                title: 'Delay (ms)',
                minimum: 0,
                default: 1000,
              },
            },
          },
        },
        required: ['label', 'actionType'],
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'actionType', 'actionConfig', 'timeout', 'retry'],
        description: {
          'ui:widget': 'textarea',
        },
        actionConfig: {
          'ui:widget': 'json',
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
          multiple: true,
          description: 'Input from previous step',
        },
      ],
      outputs: [
        {
          id: 'output',
          name: 'Output',
          dataType: 'any',
          required: false,
          multiple: true,
          description: 'Output to next step',
        },
        {
          id: 'error',
          name: 'On Error',
          dataType: 'error',
          required: false,
          multiple: false,
          description: 'Error output',
        },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#d1fae5',
        borderColor: '#10b981',
        textColor: '#065f46',
        shape: 'rounded',
        width: 140,
        height: 60,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as ActionNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.actionType) {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Action type is required', {
          path: 'actionType',
        }));
      }

      // Warn if timeout seems too short
      if (data.timeout !== undefined && data.timeout < 1000) {
        issues.push(
          createWarning('VAL006', 'Timeout is less than 1 second', {
            path: 'timeout',
            suggestion: 'Consider increasing timeout for reliable execution',
          })
        );
      }

      // Check for error handling
      const hasErrorOutput = context.workflow.links.some(
        (link) => link.sourceStepId === context.nodeId
      );
      if (!hasErrorOutput && data.actionType === 'http') {
        issues.push(
          createWarning('WF006', 'HTTP action has no error handling', {
            suggestion: 'Connect the error output port for better error handling',
          })
        );
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as ActionNodeConfig;

      const dsl: Record<string, unknown> = {
        name: data.label || 'Action',
        type: 'operation',
        actions: [
          {
            name: 'execute',
            actionType: data.actionType,
            ...data.actionConfig,
          },
        ],
      };

      if (data.timeout) {
        dsl.timeout = data.timeout;
      }

      if (data.retry) {
        dsl.retry = {
          maxAttempts: data.retry.maxAttempts,
          delay: data.retry.delay,
        };
      }

      return dsl;
    },
  });
}

/**
 * Singleton instance of the action node definition
 */
export const ActionNode = createActionNodeDefinition();
