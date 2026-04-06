/**
 * Integration Node Definitions
 *
 * External service integrations - Email, Slack, Webhook, etc.
 */

import { defineNode, type UINodeDefinition } from '../NodeRegistry'

/**
 * Send Email
 */
export const EmailNode: UINodeDefinition = defineNode(
  'integration:email',
  'Send Email',
  'integration',
  {
    description: 'Send an email message',
    icon: 'Mail',
    createDefaultData: () => ({
      label: 'Send Email',
      to: '',
      subject: '',
      body: '',
      from: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Send Email',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Send Email',
          },
          to: {
            type: 'string',
            title: 'To',
            description: 'Recipient email address(es)',
          },
          from: {
            type: 'string',
            title: 'From',
            description: 'Sender email address (optional)',
          },
          subject: {
            type: 'string',
            title: 'Subject',
          },
          body: {
            type: 'string',
            title: 'Body',
          },
          html: {
            type: 'boolean',
            title: 'HTML Body',
            default: false,
          },
          attachments: {
            type: 'array',
            title: 'Attachments',
            items: {
              type: 'object',
              properties: {
                filename: { type: 'string' },
                content: { type: 'string' },
              },
            },
          },
        },
        required: ['to', 'subject', 'body'],
      },
      uiSchema: {
        'ui:order': ['label', 'to', 'from', 'subject', 'body', 'html', 'attachments'],
        body: {
          'ui:widget': 'textarea',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'sent', name: 'Sent', dataType: 'object', required: false, multiple: true },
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
 * Send Slack Message
 */
export const SlackNode: UINodeDefinition = defineNode(
  'integration:slack',
  'Slack',
  'integration',
  {
    description: 'Send a Slack message',
    icon: 'MessageSquare',
    createDefaultData: () => ({
      label: 'Slack',
      channel: '',
      text: '',
      blocks: [],
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Slack Message',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Slack',
          },
          channel: {
            type: 'string',
            title: 'Channel',
            description: 'Channel ID or name (e.g., #general)',
          },
          text: {
            type: 'string',
            title: 'Message Text',
          },
          threadTs: {
            type: 'string',
            title: 'Thread Timestamp',
            description: 'Reply in thread (optional)',
          },
          blocks: {
            type: 'array',
            title: 'Block Kit Blocks',
            description: 'Advanced Slack blocks (JSON)',
          },
        },
        required: ['channel', 'text'],
      },
      uiSchema: {
        'ui:order': ['label', 'channel', 'text', 'threadTs', 'blocks'],
        text: {
          'ui:widget': 'textarea',
        },
        blocks: {
          'ui:widget': 'json',
        },
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'sent', name: 'Sent', dataType: 'object', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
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
  }
)

/**
 * Webhook Out
 */
export const WebhookOutNode: UINodeDefinition = defineNode(
  'integration:webhook-out',
  'Webhook',
  'integration',
  {
    description: 'Send data to external webhook',
    icon: 'Webhook',
    createDefaultData: () => ({
      label: 'Webhook',
      url: '',
      method: 'POST',
      headers: {},
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Webhook',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Webhook',
          },
          url: {
            type: 'string',
            title: 'Webhook URL',
            format: 'uri',
          },
          method: {
            type: 'string',
            title: 'Method',
            enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            default: 'POST',
          },
          headers: {
            type: 'object',
            title: 'Headers',
          },
          secret: {
            type: 'string',
            title: 'Secret',
            description: 'For HMAC signature (optional)',
          },
        },
        required: ['url'],
      },
      uiSchema: {
        headers: {
          'ui:widget': 'json',
        },
        secret: {
          'ui:widget': 'password',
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
        backgroundColor: '#fef9c3',
        borderColor: '#eab308',
        textColor: '#854d0e',
        shape: 'rounded',
      },
    },
  }
)

/**
 * AWS S3 Operation
 */
export const S3Node: UINodeDefinition = defineNode(
  'integration:s3',
  'S3',
  'integration',
  {
    description: 'AWS S3 storage operations',
    icon: 'Cloud',
    createDefaultData: () => ({
      label: 'S3',
      operation: 'getObject',
      bucket: '',
      key: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'S3 Operation',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'S3',
          },
          operation: {
            type: 'string',
            title: 'Operation',
            enum: ['getObject', 'putObject', 'deleteObject', 'listObjects'],
            default: 'getObject',
          },
          bucket: {
            type: 'string',
            title: 'Bucket Name',
          },
          key: {
            type: 'string',
            title: 'Object Key',
          },
          content: {
            type: 'string',
            title: 'Content',
            description: 'For putObject (optional)',
          },
        },
        required: ['operation', 'bucket', 'key'],
      },
      uiSchema: {
        'ui:order': ['label', 'operation', 'bucket', 'key', 'content'],
      },
    },
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true, multiple: true },
      ],
      outputs: [
        { id: 'result', name: 'Result', dataType: 'any', required: false, multiple: true },
        { id: 'error', name: 'Error', dataType: 'error', required: false, multiple: true },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#ffedd5',
        borderColor: '#f97316',
        textColor: '#9a3412',
        shape: 'rounded',
      },
    },
  }
)

/**
 * All integration nodes
 */
export const IntegrationNodes = [
  EmailNode,
  SlackNode,
  WebhookOutNode,
  S3Node,
]
