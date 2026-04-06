/**
 * Start Node Definition
 *
 * Entry point for workflows. Cannot have inputs, only outputs.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, createWarning } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Start node configuration interface
 */
export interface StartNodeConfig {
  /** Node label */
  label: string;

  /** Input parameters schema for the workflow */
  inputSchema?: Record<string, unknown>;

  /** Description of what this workflow does */
  description?: string;
}

/**
 * Create the start node definition
 */
export function createStartNodeDefinition(): NodeDefinition {
  return createNodeDefinition('start', 'Start', 'start', {
    description: 'Entry point for the workflow',
    icon: 'Play',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Start',
        inputSchema: {},
        description: '',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Start Node Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Start',
            description: 'Display name for this start node',
          },
          description: {
            type: 'string',
            title: 'Description',
            description: 'What does this workflow do?',
          },
          inputSchema: {
            type: 'object',
            title: 'Input Schema',
            description: 'Define expected input parameters',
          },
        },
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'inputSchema'],
        inputSchema: {
          'ui:widget': 'json',
        },
      },
    },

    graph: {
      // Start nodes cannot have inputs
      inputs: [],
      outputs: [
        {
          id: 'output',
          name: 'Start',
          dataType: 'any',
          required: false,
          multiple: true,
          description: 'Flow output',
        },
      ],
      canStart: true,
      canEnd: false,
      deletable: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
        width: 120,
        height: 50,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as StartNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError('VAL001', 'Label is required', { path: 'label' }));
      }

      // Warn if no outputs connected
      const hasOutgoingLinks = context.workflow.links.some(
        (link) => link.sourceStepId === context.nodeId
      );
      if (!hasOutgoingLinks) {
        issues.push(createWarning('WF001', 'Start node has no outgoing connections'));
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as StartNodeConfig;

      return {
        name: data.label || 'Start',
        type: 'operation',
        actions: [],
      };
    },
  });
}

/**
 * Singleton instance of the start node definition
 */
export const StartNode = createStartNodeDefinition();
