/**
 * Flow Control Node Definitions
 *
 * Workflow orchestration nodes - Delay, Wait, Parallel, Subflow.
 */

import { defineNode, type UINodeDefinition } from '../NodeRegistry'

/**
 * Delay/Pause
 */
export const DelayNode: UINodeDefinition = defineNode(
  'flow:delay',
  'Delay',
  'control',
  {
    description: 'Pause execution for a duration',
    icon: 'Pause',
    createDefaultData: () => ({
      label: 'Delay',
      duration: 5000,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Delay',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Delay',
          },
          duration: {
            type: 'integer',
            title: 'Duration (ms)',
            minimum: 0,
            maximum: 86400000,
            default: 5000,
          },
        },
        required: ['duration'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'output', name: 'Output', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#f3f4f6',
        borderColor: '#6b7280',
        textColor: '#374151',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Wait for Event
 */
export const WaitEventNode: UINodeDefinition = defineNode(
  'flow:wait-event',
  'Wait for Event',
  'control',
  {
    description: 'Pause until an event occurs',
    icon: 'Clock',
    createDefaultData: () => ({
      label: 'Wait for Event',
      eventType: '',
      timeout: 300000,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Wait for Event',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Wait for Event',
          },
          eventType: {
            type: 'string',
            title: 'Event Type',
            description: 'Type of event to wait for',
          },
          timeout: {
            type: 'integer',
            title: 'Timeout (ms)',
            minimum: 0,
            default: 300000,
          },
        },
        required: ['eventType'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'received', name: 'Event Received', dataType: 'object', required: false, multiple: true },
        { id: 'timeout', name: 'Timeout', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#f3f4f6',
        borderColor: '#6b7280',
        textColor: '#374151',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Parallel/Fork
 */
export const ParallelNode: UINodeDefinition = defineNode(
  'flow:parallel',
  'Parallel',
  'control',
  {
    description: 'Execute branches in parallel',
    icon: 'Split',
    createDefaultData: () => ({
      label: 'Parallel',
      branches: 2,
      waitFor: 'all',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Parallel Execution',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Parallel',
          },
          branches: {
            type: 'integer',
            title: 'Number of Branches',
            minimum: 2,
            maximum: 10,
            default: 2,
          },
          waitFor: {
            type: 'string',
            title: 'Wait For',
            enum: ['all', 'any', 'some'],
            default: 'all',
          },
        },
        required: ['branches'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: (config) => {
        const branches = (config.branches as number) || 2
        return Array.from({ length: branches }, (_, i) => ({
          id: `branch-${i + 1}`,
          name: `Branch ${i + 1}`,
          dataType: 'any',
          required: false,
          multiple: true,
        }))
      },
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#ccfbf1',
        borderColor: '#14b8a6',
        textColor: '#115e59',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Join/Merge
 */
export const JoinNode: UINodeDefinition = defineNode(
  'flow:join',
  'Join',
  'control',
  {
    description: 'Wait for multiple branches to complete',
    icon: 'Merge',
    createDefaultData: () => ({
      label: 'Join',
      waitFor: 'all',
      timeout: 0,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Join Branches',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Join',
          },
          waitFor: {
            type: 'string',
            title: 'Wait For',
            enum: ['all', 'any', 'n'],
            default: 'all',
          },
          minBranches: {
            type: 'integer',
            title: 'Minimum Branches (if waitFor=n)',
            minimum: 1,
            default: 2,
          },
          timeout: {
            type: 'integer',
            title: 'Timeout (ms, 0=none)',
            minimum: 0,
            default: 0,
          },
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'output', name: 'Joined', dataType: 'array', required: false, multiple: true },
        { id: 'timeout', name: 'Timeout', dataType: 'any', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#ccfbf1',
        borderColor: '#14b8a6',
        textColor: '#115e59',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Subflow/Call Workflow
 */
export const SubflowNode: UINodeDefinition = defineNode(
  'flow:subflow',
  'Subflow',
  'control',
  {
    description: 'Execute another workflow',
    icon: 'Workflow',
    createDefaultData: () => ({
      label: 'Subflow',
      workflowId: '',
      version: 'latest',
      waitForCompletion: true,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Subflow',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Subflow',
          },
          workflowId: {
            type: 'string',
            title: 'Workflow ID',
            description: 'ID of the workflow to call',
          },
          version: {
            type: 'string',
            title: 'Version',
            default: 'latest',
          },
          waitForCompletion: {
            type: 'boolean',
            title: 'Wait for Completion',
            default: true,
          },
        },
        required: ['workflowId'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'success', name: 'Success', dataType: 'any', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#ede9fe',
        borderColor: '#8b5cf6',
        textColor: '#5b21b6',
        shape: 'rounded',
      },
    },
  }
)

/**
 * All flow control nodes
 */
export const FlowControlNodes = [
  DelayNode,
  WaitEventNode,
  ParallelNode,
  JoinNode,
  SubflowNode,
]
