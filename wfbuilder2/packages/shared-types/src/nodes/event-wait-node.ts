/**
 * Event Wait Node Definition
 *
 * A plugin node that pauses workflow execution until a specific event is received.
 * Demonstrates extensibility for event-driven workflow patterns.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Event correlation definition
 */
export interface EventCorrelation {
  /** Attribute name to correlate on */
  attributeName: string;

  /** Optional attribute value to match */
  attributeValue?: string;
}

/**
 * Event wait node configuration interface
 */
export interface EventWaitNodeConfig {
  /** Node label */
  label: string;

  /** Event type/name to wait for */
  eventType: string;

  /** Event source (optional filter) */
  eventSource?: string;

  /** Timeout duration (ISO 8601) */
  timeout?: string;

  /** Whether to continue on timeout */
  continueOnTimeout: boolean;

  /** Correlation rules */
  correlations?: EventCorrelation[];

  /** Description */
  description?: string;
}

/**
 * Create the event wait node definition
 *
 * This node integrates with the event system to pause workflows
 * until external events are received.
 */
export function createEventWaitNodeDefinition(): NodeDefinition {
  return createNodeDefinition('eventWait', 'Event Wait', 'control', {
    description: 'Wait for an external event before continuing',
    icon: 'Bell',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Event Wait',
        eventType: '',
        timeout: 'PT1H',
        continueOnTimeout: false,
        correlations: [],
        description: 'Wait for external event',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Event Wait Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Event Wait',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          eventType: {
            type: 'string',
            title: 'Event Type',
            description: 'The type/name of event to wait for',
          },
          eventSource: {
            type: 'string',
            title: 'Event Source',
            description: 'Optional: filter by event source',
          },
          timeout: {
            type: 'string',
            title: 'Timeout',
            default: 'PT1H',
            description: 'Maximum time to wait (ISO 8601)',
          },
          continueOnTimeout: {
            type: 'boolean',
            title: 'Continue on Timeout',
            default: false,
            description: 'If true, continue when timeout expires instead of failing',
          },
          correlations: {
            type: 'array',
            title: 'Correlation Rules',
            description: 'Match events by attribute values',
            items: {
              type: 'object',
              properties: {
                attributeName: {
                  type: 'string',
                  title: 'Attribute Name',
                },
                attributeValue: {
                  type: 'string',
                  title: 'Attribute Value',
                },
              },
              required: ['attributeName'],
            },
          },
        },
        required: ['label', 'eventType'],
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'eventType', 'eventSource', 'timeout', 'continueOnTimeout', 'correlations'],
        description: {
          'ui:widget': 'textarea',
        },
        eventType: {
          'ui:placeholder': 'e.g., order.completed, user.signup',
        },
        timeout: {
          'ui:help': 'Examples: PT5M (5 min), PT1H (1 hour)',
        },
        correlations: {
          'ui:options': {
            orderable: true,
          },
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
          description: 'Start waiting',
        },
      ],
      outputs: [
        {
          id: 'onEvent',
          name: 'On Event',
          dataType: 'any',
          required: false,
          multiple: false,
          description: 'Event received',
        },
        {
          id: 'onTimeout',
          name: 'On Timeout',
          dataType: 'any',
          required: false,
          multiple: false,
          description: 'Timeout occurred (if continueOnTimeout=true)',
        },
        {
          id: 'error',
          name: 'On Error',
          dataType: 'error',
          required: false,
          multiple: false,
          description: 'Error during wait',
        },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
        width: 140,
        height: 60,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as EventWaitNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.eventType || data.eventType.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Event type is required', {
          path: 'eventType',
        }));
      } else {
        // Validate event type format (should be dot-notation or camelCase)
        const validEventTypePattern = /^[a-zA-Z][a-zA-Z0-9_.-]*$/;
        if (!validEventTypePattern.test(data.eventType)) {
          issues.push(
            createWarning('VAL011', 'Event type should follow naming conventions', {
              path: 'eventType',
              suggestion: 'Use dot-notation (e.g., order.completed) or camelCase',
            })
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

      // Check for event output connection
      const hasEventOutput = context.workflow.links.some(
        (link) => link.sourceStepId === context.nodeId
      );
      if (!hasEventOutput) {
        issues.push(
          createWarning('WF008', 'Event wait node has no outgoing connections', {
            suggestion: 'Connect at least one output port',
          })
        );
      }

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as EventWaitNodeConfig;

      const dsl: Record<string, unknown> = {
        name: data.label || 'Event Wait',
        type: 'event',
        onEvents: [
          {
            eventRefs: [data.eventType],
          },
        ],
      };

      if (data.timeout) {
        dsl.timeouts = {
          eventTimeout: data.timeout,
        };
      }

      return dsl;
    },
  });
}

/**
 * Singleton instance of the event wait node definition
 */
export const EventWaitNode = createEventWaitNodeDefinition();
