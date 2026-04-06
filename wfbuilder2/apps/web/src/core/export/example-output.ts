/**
 * Example DSL Output Generator
 *
 * Creates a sample workflow and exports it to Serverless Workflow DSL JSON
 * for demonstration and verification purposes.
 */

import type { WorkflowDefinition } from '@workflow-builder/shared-types'
import { exportToJson } from './ServerlessWorkflowExporter'

/**
 * Sample e-commerce order processing workflow
 */
export function createSampleWorkflow(): WorkflowDefinition {
  return {
    id: 'order-processing-v1',
    name: 'Order Processing Workflow',
    version: '1.0.0',
    description: 'Processes customer orders with validation, payment, and fulfillment',
    steps: [
      {
        id: 'webhook-trigger',
        type: 'trigger:webhook',
        name: 'Receive Order',
        config: {
          path: '/orders',
          method: 'POST',
        },
        position: { x: 100, y: 200 },
      },
      {
        id: 'validate-order',
        type: 'action:transform',
        name: 'Validate Order',
        config: {
          language: 'jsonata',
          expression: '$exists(orderId) and $exists(customerId) and $exists(items)',
        },
        position: { x: 300, y: 200 },
      },
      {
        id: 'check-inventory',
        type: 'action:database',
        name: 'Check Inventory',
        config: {
          connection: 'inventory-db',
          operation: 'query',
          sql: 'SELECT * FROM inventory WHERE product_id IN $productIds',
        },
        position: { x: 500, y: 200 },
      },
      {
        id: 'inventory-decision',
        type: 'logic:if-else',
        name: 'Inventory Available?',
        config: {
          condition: 'allInStock = true',
        },
        position: { x: 700, y: 200 },
      },
      {
        id: 'process-payment',
        type: 'action:http',
        name: 'Process Payment',
        config: {
          url: 'https://api.payment.com/charge',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            amount: '${order.total}',
            currency: 'USD',
          },
        },
        position: { x: 900, y: 100 },
      },
      {
        id: 'payment-success-check',
        type: 'logic:if-else',
        name: 'Payment Success?',
        config: {
          condition: 'payment.status = "approved"',
        },
        position: { x: 1100, y: 100 },
      },
      {
        id: 'create-shipment',
        type: 'action:http',
        name: 'Create Shipment',
        config: {
          url: 'https://api.shipping.com/shipments',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        },
        position: { x: 1300, y: 50 },
      },
      {
        id: 'send-confirmation',
        type: 'action:http',
        name: 'Send Confirmation',
        config: {
          url: 'https://api.email.com/send',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            template: 'order_confirmed',
            to: '${customer.email}',
          },
        },
        position: { x: 1500, y: 50 },
      },
      {
        id: 'log-error',
        type: 'action:log',
        name: 'Log Error',
        config: {
          level: 'error',
          message: 'Order processing failed: ${error.message}',
        },
        position: { x: 900, y: 300 },
      },
      {
        id: 'send-backorder-notice',
        type: 'action:http',
        name: 'Send Backorder Notice',
        config: {
          url: 'https://api.email.com/send',
          method: 'POST',
          body: {
            template: 'backorder_notice',
            to: '${customer.email}',
          },
        },
        position: { x: 900, y: 350 },
      },
      {
        id: 'end-success',
        type: 'end:success',
        name: 'Order Complete',
        config: {
          status: 'success',
        },
        position: { x: 1700, y: 50 },
      },
      {
        id: 'end-payment-failed',
        type: 'end:failure',
        name: 'Payment Failed',
        config: {
          status: 'failure',
        },
        position: { x: 1300, y: 150 },
      },
    ],
    links: [
      // Main flow
      { id: 'link-1', sourceStepId: 'webhook-trigger', targetStepId: 'validate-order', type: 'default' },
      { id: 'link-2', sourceStepId: 'validate-order', targetStepId: 'check-inventory', type: 'default' },
      { id: 'link-3', sourceStepId: 'check-inventory', targetStepId: 'inventory-decision', type: 'default' },

      // Inventory available path
      {
        id: 'link-4',
        sourceStepId: 'inventory-decision',
        targetStepId: 'process-payment',
        type: 'default',
        condition: { language: 'jsonata', expression: 'allInStock = true' },
        sourcePortId: 'true',
      },

      // Out of stock path
      {
        id: 'link-5',
        sourceStepId: 'inventory-decision',
        targetStepId: 'send-backorder-notice',
        type: 'default',
        condition: { language: 'jsonata', expression: 'not(allInStock = true)' },
        sourcePortId: 'false',
      },

      // Payment flow
      { id: 'link-6', sourceStepId: 'process-payment', targetStepId: 'payment-success-check', type: 'default' },

      // Payment success path
      {
        id: 'link-7',
        sourceStepId: 'payment-success-check',
        targetStepId: 'create-shipment',
        type: 'default',
        condition: { language: 'jsonata', expression: 'payment.status = "approved"' },
        sourcePortId: 'true',
      },

      // Payment failure path
      {
        id: 'link-8',
        sourceStepId: 'payment-success-check',
        targetStepId: 'end-payment-failed',
        type: 'default',
        condition: { language: 'jsonata', expression: 'payment.status != "approved"' },
        sourcePortId: 'false',
      },

      // Fulfillment flow
      { id: 'link-9', sourceStepId: 'create-shipment', targetStepId: 'send-confirmation', type: 'default' },
      { id: 'link-10', sourceStepId: 'send-confirmation', targetStepId: 'end-success', type: 'default' },

      // Error handling
      { id: 'link-error', sourceStepId: 'process-payment', targetStepId: 'log-error', type: 'error' },
    ],
    startStepId: 'webhook-trigger',
    config: {
      timeout: 'PT5M',
      retryPolicy: 'exponential-backoff',
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    schemaVersion: '1.0',
  }
}

/**
 * Generate and print example DSL output
 */
export function generateExampleOutput(): string {
  const workflow = createSampleWorkflow()
  return exportToJson(workflow, true)
}

// Export for use in other modules
export default {
  createSampleWorkflow,
  generateExampleOutput,
}
