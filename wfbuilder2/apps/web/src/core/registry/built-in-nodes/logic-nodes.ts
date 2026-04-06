/**
 * Logic Node Definitions
 *
 * Control flow and decision nodes - If/Else, Switch, Loop.
 */

import { defineNode, type UINodeDefinition } from '../NodeRegistry'

/**
 * If/Else condition
 */
export const IfElseNode: UINodeDefinition = defineNode(
  'logic:if-else',
  'If/Else',
  'control',
  {
    description: 'Branch based on a condition',
    icon: 'GitBranch',
    createDefaultData: () => ({
      label: 'If/Else',
      condition: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'If/Else Condition',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'If/Else',
          },
          condition: {
            type: 'string',
            title: 'Condition',
            description: 'Boolean expression (JSONata)',
          },
        },
        required: ['condition'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'true', name: 'True', dataType: 'any', required: false, multiple: true },
        { id: 'false', name: 'False', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        textColor: '#92400e',
        shape: 'diamond',
      },
    },
  }
)

/**
 * Switch/Case
 */
export const SwitchNode: UINodeDefinition = defineNode(
  'logic:switch',
  'Switch',
  'control',
  {
    description: 'Multiple branches based on value',
    icon: 'List',
    createDefaultData: () => ({
      label: 'Switch',
      expression: '',
      cases: [
        { value: 'case1', label: 'Case 1' },
        { value: 'case2', label: 'Case 2' },
      ],
      hasDefault: true,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Switch/Case',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Switch',
          },
          expression: {
            type: 'string',
            title: 'Expression',
            description: 'Value to evaluate',
          },
          cases: {
            type: 'array',
            title: 'Cases',
            items: {
              type: 'object',
              properties: {
                value: { type: 'string', title: 'Value' },
                label: { type: 'string', title: 'Label' },
              },
            },
          },
          hasDefault: {
            type: 'boolean',
            title: 'Has Default Case',
            default: true,
          },
        },
        required: ['expression'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: (config) => {
        const cases = (config.cases as Array<{ value: string; label: string }>) || []
        const outputs = cases.map((c) => ({
          id: c.value,
          name: c.label || c.value,
          dataType: 'any' as const,
          required: false,
          multiple: true,
        }))
        if (config.hasDefault) {
          outputs.push({
            id: 'default',
            name: 'Default',
            dataType: 'any',
            required: false,
            multiple: true,
          })
        }
        return outputs
      },
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        textColor: '#92400e',
        shape: 'diamond',
      },
    },
  }
)

/**
 * For Each loop
 */
export const ForEachNode: UINodeDefinition = defineNode(
  'logic:for-each',
  'For Each',
  'control',
  {
    description: 'Iterate over an array',
    icon: 'Repeat',
    createDefaultData: () => ({
      label: 'For Each',
      arrayExpression: '$',
      itemVariable: 'item',
      indexVariable: 'index',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'For Each Loop',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'For Each',
          },
          arrayExpression: {
            type: 'string',
            title: 'Array Expression',
            description: 'Expression that evaluates to an array',
            default: '$',
          },
          itemVariable: {
            type: 'string',
            title: 'Item Variable Name',
            default: 'item',
          },
          indexVariable: {
            type: 'string',
            title: 'Index Variable Name',
            default: 'index',
          },
        },
        required: ['arrayExpression'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'item', name: 'Item', dataType: 'any', required: false, multiple: true },
        { id: 'completed', name: 'Completed', dataType: 'array', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#e0e7ff',
        borderColor: '#6366f1',
        textColor: '#3730a3',
        shape: 'rounded',
      },
    },
  }
)

/**
 * While loop
 */
export const WhileNode: UINodeDefinition = defineNode(
  'logic:while',
  'While',
  'control',
  {
    description: 'Loop while condition is true',
    icon: 'RotateCcw',
    createDefaultData: () => ({
      label: 'While',
      condition: '',
      maxIterations: 1000,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'While Loop',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'While',
          },
          condition: {
            type: 'string',
            title: 'Condition',
            description: 'Loop while this is true',
          },
          maxIterations: {
            type: 'integer',
            title: 'Max Iterations',
            minimum: 1,
            maximum: 100000,
            default: 1000,
          },
        },
        required: ['condition'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'body', name: 'Loop Body', dataType: 'any', required: false, multiple: true },
        { id: 'completed', name: 'Completed', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#e0e7ff',
        borderColor: '#6366f1',
        textColor: '#3730a3',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Try/Catch
 */
export const TryCatchNode: UINodeDefinition = defineNode(
  'logic:try-catch',
  'Try/Catch',
  'control',
  {
    description: 'Error handling block',
    icon: 'Shield',
    createDefaultData: () => ({
      label: 'Try/Catch',
      errorVariable: 'error',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Try/Catch Block',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Try/Catch',
          },
          errorVariable: {
            type: 'string',
            title: 'Error Variable Name',
            default: 'error',
          },
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'try', name: 'Try', dataType: 'any', required: false, multiple: true },
        { id: 'catch', name: 'Catch', dataType: 'error', required: false, multiple: true },
        { id: 'finally', name: 'Finally', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fee2e2',
        borderColor: '#ef4444',
        textColor: '#991b1b',
        shape: 'rounded',
      },
    },
  }
)

/**
 * All logic nodes
 */
export const LogicNodes = [
  IfElseNode,
  SwitchNode,
  ForEachNode,
  WhileNode,
  TryCatchNode,
]
