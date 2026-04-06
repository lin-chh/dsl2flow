/**
 * Trigger Node Definitions
 *
 * Entry points for workflows - webhooks, schedules, events.
 */

import { defineNode, type UINodeDefinition } from '../NodeRegistry'

/**
 * Webhook trigger - HTTP endpoint that starts workflow
 */
export const WebhookTriggerNode: UINodeDefinition = defineNode(
  'trigger:webhook',
  'Webhook',
  'start',
  {
    description: 'Trigger workflow via HTTP webhook',
    icon: 'Globe',
    createDefaultData: () => ({
      label: 'Webhook',
      path: '/webhook/my-endpoint',
      method: 'POST',
      auth: 'none',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Webhook Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Webhook',
          },
          path: {
            type: 'string',
            title: 'Webhook Path',
            description: 'URL path for this webhook',
            default: '/webhook/my-endpoint',
          },
          method: {
            type: 'string',
            title: 'HTTP Method',
            enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            default: 'POST',
          },
          auth: {
            type: 'string',
            title: 'Authentication',
            enum: ['none', 'apiKey', 'bearer', 'hmac'],
            default: 'none',
          },
        },
        required: ['path', 'method'],
      },
      uiSchema: {
        'ui:order': ['label', 'method', 'path', 'auth'],
      },
    },
    graph: {
      inputs: [],
      outputs: [
        {
          id: 'output',
          name: 'On Webhook',
          dataType: 'object',
          required: false,
          multiple: true,
          description: 'Webhook payload',
        },
      ],
      canStart: true,
      canEnd: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Schedule trigger - Cron-based workflow start
 */
export const ScheduleTriggerNode: UINodeDefinition = defineNode(
  'trigger:schedule',
  'Schedule',
  'start',
  {
    description: 'Trigger workflow on a schedule',
    icon: 'Clock',
    createDefaultData: () => ({
      label: 'Schedule',
      cron: '0 0 * * *',
      timezone: 'UTC',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Schedule Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Schedule',
          },
          cron: {
            type: 'string',
            title: 'Cron Expression',
            description: 'Cron schedule (e.g., "0 0 * * *" for daily at midnight)',
            default: '0 0 * * *',
          },
          timezone: {
            type: 'string',
            title: 'Timezone',
            default: 'UTC',
          },
        },
        required: ['cron'],
      },
      uiSchema: {
        'ui:order': ['label', 'cron', 'timezone'],
      },
    },
    graph: {
      inputs: [],
      outputs: [
        {
          id: 'output',
          name: 'On Schedule',
          dataType: 'object',
          required: false,
          multiple: true,
          description: 'Schedule trigger data',
        },
      ],
      canStart: true,
      canEnd: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Event trigger - Subscribe to events
 */
export const EventTriggerNode: UINodeDefinition = defineNode(
  'trigger:event',
  'Event',
  'start',
  {
    description: 'Trigger workflow on system events',
    icon: 'Zap',
    createDefaultData: () => ({
      label: 'Event',
      eventType: 'user.created',
      filter: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Event Configuration',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Event',
          },
          eventType: {
            type: 'string',
            title: 'Event Type',
            description: 'Type of event to listen for',
            default: 'user.created',
          },
          filter: {
            type: 'string',
            title: 'Filter Expression',
            description: 'Optional filter (JSONata)',
          },
        },
        required: ['eventType'],
      },
      uiSchema: {
        'ui:order': ['label', 'eventType', 'filter'],
      },
    },
    graph: {
      inputs: [],
      outputs: [
        {
          id: 'output',
          name: 'On Event',
          dataType: 'object',
          required: false,
          multiple: true,
          description: 'Event payload',
        },
      ],
      canStart: true,
      canEnd: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
      },
    },
  }
)

/**
 * Manual trigger - Start from UI
 */
export const ManualTriggerNode: UINodeDefinition = defineNode(
  'trigger:manual',
  'Manual',
  'start',
  {
    description: 'Start workflow manually from the UI',
    icon: 'Play',
    createDefaultData: () => ({
      label: 'Manual',
      description: '',
    }),
    editor: {
      formSchema: {
        type: 'object',
        title: 'Manual Trigger',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: 'Manual',
          },
          description: {
            type: 'string',
            title: 'Description',
          },
        },
      },
    },
    graph: {
      inputs: [],
      outputs: [
        {
          id: 'output',
          name: 'Start',
          dataType: 'any',
          required: false,
          multiple: true,
        },
      ],
      canStart: true,
      canEnd: false,
      style: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
        textColor: '#1e40af',
        shape: 'rounded',
      },
    },
  }
)

/**
 * All trigger nodes
 */
export const TriggerNodes = [
  WebhookTriggerNode,
  ScheduleTriggerNode,
  EventTriggerNode,
  ManualTriggerNode,
]
