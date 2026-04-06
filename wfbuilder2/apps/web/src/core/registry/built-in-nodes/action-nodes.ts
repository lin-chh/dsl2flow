/**
 * Action Node Definitions
 *
 * Core workflow actions - HTTP, transform, database, logging.
 */

import { defineNode, type UINodeDefinition } from '../NodeRegistry'
import type { ValidationIssue } from '@workflow-builder/shared-types'

/**
 * HTTP Request action
 */
export const HttpRequestNode: UINodeDefinition = defineNode(
  'action:http',
  'HTTP Request',
  'action',
  {
    description: 'Make HTTP API calls',
    icon: 'Globe',
    createDefaultData: () => ({
      label: 'HTTP Request',
      url: 'https://api.example.com/data',
      method: 'GET',
      headers: {},
      body: '',
      timeout: 30000,
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'HTTP Request',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'HTTP Request',
          },
          method: {
            type: 'string',
            title: 'Method',
            enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
            default: 'GET',
          },
          url: {
            type: 'string',
            title: 'URL',
            format: 'uri',
            default: 'https://api.example.com/data',
          },
          headers: {
            type: 'object',
            title: 'Headers',
          },
          body: {
            type: 'string',
            title: 'Request Body',
          },
          timeout: {
            type: 'integer',
            title: 'Timeout (ms)',
            minimum: 1000,
            maximum: 300000,
            default: 30000,
          },
        },
        required: ['url', 'method'],
      },
      uiSchema: {
        'ui:order': ['label', 'method', 'url', 'headers', 'body', 'timeout'],
        body: {
          'ui:widget': 'textarea',
        },
        headers: {
          'ui:widget': 'json',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'success', name: 'Success', dataType: 'object', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#d1fae5',
        borderColor: '#10b981',
        textColor: '#065f46',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Transform data action
 */
export const TransformNode: UINodeDefinition = defineNode(
  'action:transform',
  'Transform',
  'action',
  {
    description: 'Transform data using JSONata or JavaScript',
    icon: 'Shuffle',
    createDefaultData: () => ({
      label: 'Transform',
      language: 'jsonata',
      expression: '$',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Transform Data',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Transform',
          },
          language: {
            type: 'string',
            title: 'Language',
            enum: ['jsonata', 'javascript'],
            default: 'jsonata',
          },
          expression: {
            type: 'string',
            title: 'Expression',
            description: 'JSONata or JavaScript expression to transform data',
            default: '$',
          },
        },
        required: ['expression'],
      },
      uiSchema: {
        'ui:order': ['label', 'language', 'expression'],
        expression: {
          'ui:widget': 'code',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'output', name: 'Output', dataType: 'any', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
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
 * Database query action
 */
export const DatabaseNode: UINodeDefinition = defineNode(
  'action:database',
  'Database',
  'action',
  {
    description: 'Query a database',
    icon: 'Database',
    createDefaultData: () => ({
      label: 'Database',
      connection: 'default',
      operation: 'query',
      sql: 'SELECT * FROM users WHERE id = ?',
      parameters: [],
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Database Query',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Database',
          },
          connection: {
            type: 'string',
            title: 'Connection',
            description: 'Database connection name',
            default: 'default',
          },
          operation: {
            type: 'string',
            title: 'Operation',
            enum: ['query', 'insert', 'update', 'delete', 'procedure'],
            default: 'query',
          },
          sql: {
            type: 'string',
            title: 'SQL Query',
            description: 'SQL statement (use ? for parameters)',
          },
          parameters: {
            type: 'array',
            title: 'Parameters',
            items: {
              type: 'string',
            },
          },
        },
        required: ['connection', 'sql'],
      },
      uiSchema: {
        'ui:order': ['label', 'connection', 'operation', 'sql', 'parameters'],
        sql: {
          'ui:widget': 'code',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'result', name: 'Result', dataType: 'array', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#fce7f3',
        borderColor: '#ec4899',
        textColor: '#9d174d',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Log action
 */
export const LogNode: UINodeDefinition = defineNode(
  'action:log',
  'Log',
  'action',
  {
    description: 'Log a message',
    icon: 'FileText',
    createDefaultData: () => ({
      label: 'Log',
      level: 'info',
      message: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Log Message',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Log',
          },
          level: {
            type: 'string',
            title: 'Log Level',
            enum: ['debug', 'info', 'warn', 'error'],
            default: 'info',
          },
          message: {
            type: 'string',
            title: 'Message',
            description: 'Message to log (can use template variables)',
          },
        },
        required: ['level', 'message'],
      },
      uiSchema: {
        'ui:order': ['label', 'level', 'message'],
        message: {
          'ui:widget': 'textarea',
        },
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
 * Variable Set action
 */
export const SetVariableNode: UINodeDefinition = defineNode(
  'action:set-variable',
  'Set Variable',
  'action',
  {
    description: 'Set a workflow variable',
    icon: 'Variable',
    createDefaultData: () => ({
      label: 'Set Variable',
      name: 'myVariable',
      value: '',
      scope: 'workflow',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Set Variable',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Set Variable',
          },
          name: {
            type: 'string',
            title: 'Variable Name',
            description: 'Name of the variable to set',
          },
          value: {
            type: 'string',
            title: 'Value',
            description: 'Value expression or literal',
          },
          scope: {
            type: 'string',
            title: 'Scope',
            enum: ['step', 'workflow', 'global'],
            default: 'workflow',
          },
        },
        required: ['name', 'value'],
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
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        textColor: '#92400e',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Signoff action
 * Requires approval from specified owner with approved/rejected outcomes
 */
export const SignoffNode: UINodeDefinition = defineNode(
  'action:signoff',
  'Signoff',
  'action',
  {
    description: 'Request approval with comment and outcomes',
    icon: 'CheckCircle',
    createDefaultData: () => ({
      label: 'Signoff',
      title: 'Approval Required',
      owner: ['manager'],
      formFields: ['comment'],
      outcomes: ['approved', 'rejected'],
      assigneeType: 'manager',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Signoff Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Signoff',
          },
          title: {
            type: 'string',
            title: 'Title',
            description: 'Title shown in the approval form',
            default: 'Approval Required',
          },
          assigneeType: {
            type: 'string',
            title: 'Assignee Type',
            description: 'Who can approve this task',
            enum: ['manager', 'owner', 'user', 'group'],
            default: 'manager',
          },
          owner: {
            type: 'array',
            title: 'Owners',
            description: 'Users or groups who can approve',
            items: {
              type: 'string',
            },
            default: ['manager'],
          },
          formFields: {
            type: 'array',
            title: 'Form Fields',
            description: 'Fields to display in approval form',
            items: {
              type: 'string',
              enum: ['comment', 'reason', 'attachments'],
            },
            default: ['comment'],
          },
          outcomes: {
            type: 'array',
            title: 'Outcomes',
            description: 'Possible approval outcomes',
            items: {
              type: 'string',
              enum: ['approved', 'rejected', 'needs_review'],
            },
            default: ['approved', 'rejected'],
          },
        },
        required: ['assigneeType', 'outcomes'],
      },
      uiSchema: {
        'ui:order': ['label', 'title', 'assigneeType', 'owner', 'formFields', 'outcomes'],
        owner: {
          'ui:widget': 'multiSelect',
        },
        formFields: {
          'ui:widget': 'multiSelect',
        },
        outcomes: {
          'ui:widget': 'multiSelect',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'approved', name: 'Approved', dataType: 'object', required: false, multiple: true },
        { id: 'rejected', name: 'Rejected', dataType: 'object', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#e0f2fe',
        borderColor: '#0ea5e9',
        textColor: '#0c4a6e',
        shape: 'rounded',
      },
    },
    validate: (context): ValidationIssue[] => {
      const errors: ValidationIssue[] = []
      const data = context.data

      // assigneeType is required
      if (!data.assigneeType) {
        errors.push({
          severity: 'error',
          code: 'FIELD_REQUIRED',
          message: 'Assignee type is required',
          path: 'assigneeType',
        })
      }

      // outcomes must include approved and rejected
      const outcomes = data.outcomes as string[] | undefined
      if (!outcomes || !Array.isArray(outcomes)) {
        errors.push({
          severity: 'error',
          code: 'FIELD_INVALID',
          message: 'Outcomes must be an array',
          path: 'outcomes',
        })
      } else {
        if (!outcomes.includes('approved')) {
          errors.push({
            severity: 'error',
            code: 'FIELD_OUT_OF_RANGE',
            message: 'Outcomes must include "approved"',
            path: 'outcomes',
          })
        }
        if (!outcomes.includes('rejected')) {
          errors.push({
            severity: 'error',
            code: 'FIELD_OUT_OF_RANGE',
            message: 'Outcomes must include "rejected"',
            path: 'outcomes',
          })
        }
      }

      return errors
    },
    toDsl: (context) => {
      // Custom DSL export for signoff
      const data = context.data
      return {
        type: 'operation',
        name: context.nodeName,
        actions: [
          {
            name: context.nodeName,
            functionRef: {
              refName: 'signoff',
              arguments: {
                title: data.title,
                assigneeType: data.assigneeType,
                owner: data.owner,
                formFields: data.formFields,
                outcomes: data.outcomes,
              },
            },
          },
        ],
        metadata: {
          nodeType: context.nodeType,
        },
      }
    },
  }
)

/**
 * All action nodes
 */
export const ActionNodes = [
  HttpRequestNode,
  TransformNode,
  DatabaseNode,
  LogNode,
  SetVariableNode,
  SignoffNode,
]
