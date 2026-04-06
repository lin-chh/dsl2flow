/**
 * Delay Node Definition
 *
 * A plugin node that pauses workflow execution for a specified duration.
 * Demonstrates extensibility of the workflow builder.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Duration format: ISO 8601 duration (e.g., "PT5M" for 5 minutes)
 * or simple milliseconds
 */
export type DurationFormat = 'iso8601' | 'milliseconds';

/**
 * Delay node configuration interface
 */
export interface DelayNodeConfig {
  /** Node label */
  label: string;

  /** Duration value */
  duration: string;

  /** Duration format interpretation */
  durationFormat: DurationFormat;

  /** Description */
  description?: string;
}

/**
 * Create the delay node definition
 *
 * This node is registered as a plugin and integrates seamlessly
 * with the workflow editor without core modifications.
 */
export function createDelayNodeDefinition(): NodeDefinition {
  return createNodeDefinition('delay', 'Delay', 'control', {
    description: 'Pause execution for a specified duration',
    icon: 'Clock',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Delay',
        duration: 'PT1M',
        durationFormat: 'iso8601',
        description: 'Wait for specified duration',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Delay Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Delay',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          duration: {
            type: 'string',
            title: 'Duration',
            default: 'PT1M',
            description: 'ISO 8601 duration (e.g., PT5M for 5 minutes, PT30S for 30 seconds)',
          },
          durationFormat: {
            type: 'string',
            title: 'Duration Format',
            enum: ['iso8601', 'milliseconds'],
            default: 'iso8601',
            description: 'How to interpret the duration value',
          },
        },
        required: ['label', 'duration'],
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'duration', 'durationFormat'],
        description: {
          'ui:widget': 'textarea',
        },
        duration: {
          'ui:help': 'Examples: PT5M (5 min), PT30S (30 sec), PT1H (1 hour), P1D (1 day)',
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
          description: 'Trigger delay',
        },
      ],
      outputs: [
        {
          id: 'output',
          name: 'After Delay',
          dataType: 'any',
          required: false,
          multiple: false,
          description: 'Continue after delay',
        },
        {
          id: 'error',
          name: 'On Error',
          dataType: 'error',
          required: false,
          multiple: false,
          description: 'Error during delay',
        },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        textColor: '#92400e',
        shape: 'rounded',
        width: 140,
        height: 60,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as DelayNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.duration || data.duration.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Duration is required', {
          path: 'duration',
        }));
      } else {
        // Validate ISO 8601 duration format
        if (data.durationFormat === 'iso8601' || !data.durationFormat) {
          const iso8601Pattern = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;
          if (!iso8601Pattern.test(data.duration)) {
            issues.push(
              createError(
                ValidationCodes.INVALID_FORMAT,
                'Duration must be a valid ISO 8601 duration (e.g., PT5M, PT30S)',
                { path: 'duration' }
              )
            );
          }
        }

        // Warn about very long delays
        if (data.duration.includes('D') || data.duration.includes('Y') || data.duration.includes('M')) {
          issues.push(
            createWarning('VAL010', 'Delay is longer than 1 day', {
              path: 'duration',
              suggestion: 'Consider using a scheduled trigger for long delays',
            })
          );
        }
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as DelayNodeConfig;

      return {
        name: data.label || 'Delay',
        type: 'sleep',
        duration: data.duration,
      };
    },
  });
}

/**
 * Singleton instance of the delay node definition
 */
export const DelayNode = createDelayNodeDefinition();
