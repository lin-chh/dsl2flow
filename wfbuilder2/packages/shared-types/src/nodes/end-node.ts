/**
 * End Node Definition
 *
 * Exit point for workflows. Cannot have outputs, only inputs.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * End node configuration interface
 */
export interface EndNodeConfig {
  /** Node label */
  label: string;

  /** Output data to return */
  outputData?: Record<string, unknown>;

  /** Whether this is a success or failure end */
  status: 'success' | 'failure' | 'cancelled';

  /** Completion message */
  message?: string;

  /** Description */
  description?: string;
}

/**
 * Create the end node definition
 */
export function createEndNodeDefinition(): NodeDefinition {
  return createNodeDefinition('end', 'End', 'end', {
    description: 'Exit point for the workflow',
    icon: 'Square',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'End',
        status: 'success',
        message: '',
        description: '',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'End Node Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'End',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          status: {
            type: 'string',
            title: 'Completion Status',
            enum: ['success', 'failure', 'cancelled'],
            default: 'success',
          },
          message: {
            type: 'string',
            title: 'Completion Message',
            description: 'Message to display on completion',
          },
          outputData: {
            type: 'object',
            title: 'Output Data',
            description: 'Data to return when workflow ends',
          },
        },
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'status', 'message', 'outputData'],
        message: {
          'ui:widget': 'textarea',
        },
        outputData: {
          'ui:widget': 'json',
        },
      },
    },

    graph: {
      inputs: [
        {
          id: 'input',
          name: 'End',
          dataType: 'any',
          required: false,
          multiple: true,
          description: 'Flow input',
        },
      ],
      // End nodes cannot have outputs
      outputs: [],
      canStart: false,
      canEnd: true,
      style: {
        backgroundColor: '#fee2e2',
        borderColor: '#ef4444',
        textColor: '#991b1b',
        shape: 'rounded',
        width: 120,
        height: 50,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as EndNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.status) {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Completion status is required', {
          path: 'status',
        }));
      }

      // Warn if no inputs connected
      const hasIncomingLinks = context.workflow.links.some(
        (link) => link.targetStepId === context.nodeId
      );
      if (!hasIncomingLinks) {
        issues.push(createWarning('WF001', 'End node has no incoming connections'));
      }

      // Multiple end nodes might be intentional, so just info
      const endNodeCount = context.workflow.steps.filter((s) => s.type === 'end').length;
      if (endNodeCount > 1) {
        issues.push(
          createWarning('WF008', `Workflow has ${endNodeCount} end nodes`, {
            suggestion: 'Consider consolidating end points if they have the same outcome',
          })
        );
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as EndNodeConfig;

      const dsl: Record<string, unknown> = {
        name: data.label || 'End',
        type: 'end',
        end: {
          status: data.status,
        },
      };

      if (data.message) {
        (dsl.end as Record<string, unknown>).message = data.message;
      }

      if (data.outputData) {
        (dsl.end as Record<string, unknown>).outputData = data.outputData;
      }

      return dsl;
    },
  });
}

/**
 * Singleton instance of the end node definition
 */
export const EndNode = createEndNodeDefinition();
