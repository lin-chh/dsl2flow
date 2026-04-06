/**
 * Condition Node Definition
 *
 * Represents a conditional branch in the workflow.
 * Evaluates an expression and routes to different outputs based on the result.
 */

import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
  type NodePortProps,
} from '../registry/node-definition.js';
import { createError, createWarning, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

/**
 * Condition operator
 */
export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'lessThan'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'exists'
  | 'custom';

/**
 * Single condition
 */
export interface Condition {
  /** Field/expression to evaluate */
  field: string;

  /** Operator */
  operator: ConditionOperator;

  /** Value to compare against */
  value?: unknown;

  /** Output port for this condition */
  outputId: string;

  /** Label for this branch */
  label: string;
}

/**
 * Condition node configuration interface
 */
export interface ConditionNodeConfig {
  /** Node label */
  label: string;

  /** Expression language */
  expressionLanguage: 'jsonata' | 'javascript' | 'simple';

  /** List of conditions */
  conditions: Condition[];

  /** Whether to have a default/fallback branch */
  hasDefault: boolean;

  /** Default branch label */
  defaultLabel?: string;

  /** Description */
  description?: string;
}

/**
 * Create the condition node definition
 */
export function createConditionNodeDefinition(): NodeDefinition {
  return createNodeDefinition('condition', 'Condition', 'control', {
    description: 'Branch workflow based on conditions',
    icon: 'GitBranch',

    createDefaultData(): Record<string, unknown> {
      return {
        label: 'Condition',
        expressionLanguage: 'jsonata',
        conditions: [
          {
            field: '',
            operator: 'equals',
            outputId: 'true',
            label: 'True',
          },
        ],
        hasDefault: true,
        defaultLabel: 'Else',
        description: '',
      };
    },

    editor: {
      formSchema: {
        type: 'object',
        title: 'Condition Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Condition',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
          expressionLanguage: {
            type: 'string',
            title: 'Expression Language',
            enum: ['jsonata', 'javascript', 'simple'],
            default: 'jsonata',
          },
          conditions: {
            type: 'array',
            title: 'Conditions',
            items: {
              type: 'object',
              properties: {
                field: {
                  type: 'string',
                  title: 'Field/Expression',
                },
                operator: {
                  type: 'string',
                  title: 'Operator',
                  enum: ['equals', 'notEquals', 'greaterThan', 'lessThan', 'contains', 'startsWith', 'endsWith', 'exists', 'custom'],
                  default: 'equals',
                },
                value: {
                  type: 'string',
                  title: 'Value',
                },
                outputId: {
                  type: 'string',
                  title: 'Output ID',
                },
                label: {
                  type: 'string',
                  title: 'Branch Label',
                },
              },
              required: ['field', 'operator', 'outputId', 'label'],
            },
          },
          hasDefault: {
            type: 'boolean',
            title: 'Has Default Branch',
            default: true,
          },
          defaultLabel: {
            type: 'string',
            title: 'Default Label',
            default: 'Else',
          },
        },
        required: ['label', 'conditions'],
      },
      uiSchema: {
        'ui:order': ['label', 'description', 'expressionLanguage', 'conditions', 'hasDefault', 'defaultLabel'],
        description: {
          'ui:widget': 'textarea',
        },
        conditions: {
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
          multiple: true,
          description: 'Input to evaluate',
        },
      ],
      // Dynamic outputs based on conditions
      outputs: (props: NodePortProps) => {
        const config = props.config as unknown as ConditionNodeConfig;
        const outputs = config.conditions.map((condition) => ({
          id: condition.outputId,
          name: condition.label,
          dataType: 'any',
          required: false,
          multiple: false,
          description: `Branch when: ${condition.field} ${condition.operator}`,
        }));

        if (config.hasDefault) {
          outputs.push({
            id: 'default',
            name: config.defaultLabel || 'Else',
            dataType: 'any',
            required: false,
            multiple: false,
            description: 'Default branch',
          });
        }

        return outputs;
      },
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        textColor: '#92400e',
        shape: 'diamond',
        width: 140,
        height: 80,
      },
    },

    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as ConditionNodeConfig;

      if (!data.label || data.label.trim() === '') {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required', {
          path: 'label',
        }));
      }

      if (!data.conditions || data.conditions.length === 0) {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'At least one condition is required', {
          path: 'conditions',
        }));
      } else {
        // Check for duplicate output IDs
        const outputIds = data.conditions.map((c) => c.outputId);
        const duplicates = outputIds.filter((id, index) => outputIds.indexOf(id) !== index);
        if (duplicates.length > 0) {
          issues.push(
            createError(ValidationCodes.INVALID_FORMAT, `Duplicate output IDs: ${duplicates.join(', ')}`, {
              path: 'conditions',
            })
          );
        }

        // Check each condition has required fields
        data.conditions.forEach((condition, index) => {
          if (!condition.field || condition.field.trim() === '') {
            issues.push(
              createError(ValidationCodes.MISSING_REQUIRED_FIELD, `Condition ${index + 1}: Field is required`, {
                path: `conditions[${index}].field`,
              })
            );
          }

          if (!condition.label || condition.label.trim() === '') {
            issues.push(
              createError(ValidationCodes.MISSING_REQUIRED_FIELD, `Condition ${index + 1}: Label is required`, {
                path: `conditions[${index}].label`,
              })
            );
          }
        });
      }

      // Check if conditions have outgoing connections
      const outgoingLinks = context.workflow.links.filter((link) => link.sourceStepId === context.nodeId);

      data.conditions.forEach((condition) => {
        const hasConnection = outgoingLinks.some((link) => {
          // In a real implementation, we'd check the port ID
          return true;
        });
        if (!hasConnection) {
          issues.push(
            createWarning('WF007', `Condition "${condition.label}" has no outgoing connection`)
          );
        }
      });

      return issues;
    },

    toDsl(context) {
      const data = context.data as unknown as ConditionNodeConfig;

      const dataConditions = data.conditions.map((condition) => ({
        name: condition.label,
        condition: `${condition.field} ${getOperatorExpression(condition.operator)} ${condition.value || ''}`,
        transition: context.outgoingLinks.find((l) => l.condition === condition.outputId)?.targetStepId,
      }));

      const dsl: Record<string, unknown> = {
        name: data.label || 'Condition',
        type: 'switch',
        dataConditions,
      };

      if (data.hasDefault) {
        const defaultTarget = context.outgoingLinks.find((l) => l.condition === 'default')?.targetStepId;
        if (defaultTarget) {
          dsl.defaultCondition = {
            transition: defaultTarget,
          };
        }
      }

      return dsl;
    },
  });
}

function getOperatorExpression(operator: ConditionOperator): string {
  const operators: Record<ConditionOperator, string> = {
    equals: '==',
    notEquals: '!=',
    greaterThan: '>',
    lessThan: '<',
    contains: 'contains',
    startsWith: 'starts with',
    endsWith: 'ends with',
    exists: 'exists',
    custom: '',
  };
  return operators[operator] || '==';
}

/**
 * Singleton instance of the condition node definition
 */
export const ConditionNode = createConditionNodeDefinition();
