import { useCallback } from 'react';
import Ajv from 'ajv';
import { WorkflowDSL, WorkflowNode, WorkflowEdge, Action } from '../types';

export interface ValidationError {
  type: 'error' | 'warning';
  message: string;
  path?: string;
}

// CNCF Serverless Workflow Specification v1.0.0 Schema (simplified for core validation)
// Based on: https://github.com/serverlessworkflow/specification/blob/main/schema/workflow.json
const serverlessWorkflowSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['id', 'version', 'specVersion', 'name', 'start', 'states'],
  properties: {
    id: {
      type: 'string',
      description: 'Workflow unique identifier',
    },
    version: {
      type: 'string',
      description: 'Workflow version',
    },
    specVersion: {
      type: 'string',
      description: 'Serverless Workflow specification version',
    },
    name: {
      type: 'string',
      description: 'Workflow name',
    },
    description: {
      type: 'string',
      description: 'Workflow description',
    },
    start: {
      type: 'string',
      description: 'Name of the starting state',
    },
    states: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['name', 'type'],
        properties: {
          name: {
            type: 'string',
            description: 'State name',
          },
          type: {
            type: 'string',
            enum: [
              'operation',
              'event',
              'switch',
              'sleep',
              'parallel',
              'foreach',
              'callback',
              'inject',
            ],
            description: 'State type',
          },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                functionRef: {
                  type: 'object',
                  properties: {
                    refName: { type: 'string' },
                    arguments: { type: 'object' },
                  },
                  required: ['refName'],
                },
                eventRef: {
                  type: 'object',
                },
                subFlowRef: {
                  type: 'object',
                },
              },
            },
          },
          transition: {
            oneOf: [
              { type: 'string' },
              {
                type: 'object',
                properties: {
                  nextState: { type: 'string' },
                  produceEvents: {
                    type: 'array',
                    items: { type: 'object' },
                  },
                },
                required: ['nextState'],
              },
            ],
          },
          end: {
            oneOf: [
              { type: 'boolean' },
              {
                type: 'object',
                properties: {
                  produceEvents: {
                    type: 'array',
                    items: { type: 'object' },
                  },
                  terminate: { type: 'boolean' },
                },
              },
            ],
          },
          metadata: {
            type: 'object',
          },
        },
      },
    },
    functions: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'operation'],
        properties: {
          name: { type: 'string' },
          operation: { type: 'string' },
          type: { type: 'string' },
          metadata: { type: 'object' },
        },
      },
    },
    events: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'type'],
        properties: {
          name: { type: 'string' },
          type: { type: 'string' },
          source: { type: 'string' },
          correlation: {
            type: 'array',
            items: { type: 'object' },
          },
        },
      },
    },
    retries: {
      type: 'array',
      items: { type: 'object' },
    },
    secrets: {
      type: 'array',
      items: { type: 'string' },
    },
    constants: {
      oneOf: [
        { type: 'string' },
        { type: 'object' },
      ],
    },
    timeouts: {
      type: 'object',
    },
    errors: {
      type: 'object',
    },
    autoRetries: { type: 'boolean' },
    expressionLang: { type: 'string' },
  },
};

// Initialize AJV validator
const ajv = new Ajv({ allErrors: true, strict: false });
const validateSchema = ajv.compile(serverlessWorkflowSchema);

export function useDSLValidation() {
  const validateDSL = useCallback((
    dsl: WorkflowDSL,
    _nodes: WorkflowNode[],
    _edges: WorkflowEdge[]
  ): ValidationError[] => {
    const errors: ValidationError[] = [];

    // 1. Schema Validation using Ajv
    const valid = validateSchema(dsl);
    if (!valid && validateSchema.errors) {
      validateSchema.errors.forEach((err) => {
        const path = err.instancePath || 'root';
        errors.push({
          type: 'error',
          message: `${path}: ${err.message}`,
          path,
        });
      });
    }

    // 2. Custom structural validations (beyond schema)

    // Validate start state exists
    const startState = dsl.states.find((s) => s.name === dsl.start);
    if (!startState) {
      errors.push({
        type: 'error',
        message: `Start state "${dsl.start}" does not exist`,
        path: 'start',
      });
    }

    // Validate all states have unique names
    const stateNames = dsl.states.map((s) => s.name);
    const duplicateNames = stateNames.filter((name, index) =>
      stateNames.indexOf(name) !== index
    );
    if (duplicateNames.length > 0) {
      errors.push({
        type: 'error',
        message: `Duplicate state names found: ${[...new Set(duplicateNames)].join(', ')}`,
        path: 'states',
      });
    }

    // Validate transitions reference existing states
    dsl.states.forEach((state) => {
      if (state.transition) {
        const targetName = typeof state.transition === 'string'
          ? state.transition
          : state.transition.nextState;
        const targetExists = dsl.states.find((s) => s.name === targetName);
        if (!targetExists) {
          errors.push({
            type: 'error',
            message: `State "${state.name}" transitions to non-existent state "${targetName}"`,
            path: `states.${state.name}.transition`,
          });
        }
      }

      // Validate state has end or transition (but not both)
      const hasEnd = state.end === true ||
        (typeof state.end === 'object' && state.end !== null);
      const hasTransition = state.transition !== undefined && state.transition !== null;

      if (!hasEnd && !hasTransition) {
        errors.push({
          type: 'warning',
          message: `State "${state.name}" has no end flag and no transition - workflow may not complete`,
          path: `states.${state.name}`,
        });
      }

      if (hasEnd && hasTransition) {
        errors.push({
          type: 'warning',
          message: `State "${state.name}" has both end flag and transition - transition will be ignored`,
          path: `states.${state.name}`,
        });
      }
    });

    // Validate function references
    const functionNames = (dsl.functions || []).map((f) => f.name);
    dsl.states.forEach((state) => {
      // Type guard: check if state has actions property
      if ('actions' in state && Array.isArray(state.actions)) {
        state.actions.forEach((action: Action, actionIndex: number) => {
          if (action.functionRef) {
            const refName = typeof action.functionRef === 'string'
              ? action.functionRef
              : action.functionRef.refName;
            if (!functionNames.includes(refName)) {
              errors.push({
                type: 'warning',
                message: `State "${state.name}" action ${actionIndex} references undefined function "${refName}"`,
                path: `states.${state.name}.actions[${actionIndex}]`,
              });
            }
          }
        });
      }
    });

    // Check for unreachable states
    const reachableStates = new Set<string>();
    const queue: string[] = [dsl.start];
    reachableStates.add(dsl.start);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const state = dsl.states.find((s) => s.name === current);
      if (state?.transition) {
        const targetName = typeof state.transition === 'string'
          ? state.transition
          : state.transition.nextState;
        if (targetName && !reachableStates.has(targetName)) {
          reachableStates.add(targetName);
          queue.push(targetName);
        }
      }
    }

    dsl.states.forEach((state) => {
      if (!reachableStates.has(state.name) && state.name !== dsl.start) {
        errors.push({
          type: 'warning',
          message: `State "${state.name}" is unreachable from the start state`,
          path: `states.${state.name}`,
        });
      }
    });

    // Check for cycles (only valid for certain workflow types)
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (stateName: string): boolean => {
      visited.add(stateName);
      recursionStack.add(stateName);

      const state = dsl.states.find((s) => s.name === stateName);
      if (state?.transition) {
        const targetName = typeof state.transition === 'string'
          ? state.transition
          : state.transition.nextState;
        if (targetName) {
          if (!visited.has(targetName)) {
            if (hasCycle(targetName)) return true;
          } else if (recursionStack.has(targetName)) {
            return true;
          }
        }
      }

      recursionStack.delete(stateName);
      return false;
    };

    if (hasCycle(dsl.start)) {
      errors.push({
        type: 'warning',
        message: 'Workflow contains a cycle - ensure this is intentional (e.g., for retry loops)',
        path: 'states',
      });
    }

    // Validate specVersion format
    if (dsl.specVersion) {
      const versionRegex = /^\d+\.\d+\.\d+$/;
      if (!versionRegex.test(dsl.specVersion)) {
        errors.push({
          type: 'warning',
          message: `specVersion "${dsl.specVersion}" should follow semantic versioning (e.g., "1.0.0")`,
          path: 'specVersion',
        });
      }
    }

    return errors;
  }, []);

  return { validateDSL };
}
