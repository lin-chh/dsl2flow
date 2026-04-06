/**
 * Workflow Initialization
 *
 * Helper functions to create sample workflows for development and testing.
 */

import { useWorkflowStore } from '../../store/workflowStore'

/**
 * Create a sample workflow with various node types
 */
export function createSampleWorkflow(): void {
  const store = useWorkflowStore.getState()

  // Clear existing workflow
  store.clearWorkflow()

  // Add nodes with specific positions for a nice layout
  const triggerNode = store.addNode('trigger:manual', { x: 400, y: 50 })
  const httpNode = store.addNode('action:http', { x: 400, y: 180 })
  const conditionNode = store.addNode('logic:if-else', { x: 400, y: 320 })
  const logSuccessNode = store.addNode('action:log', { x: 200, y: 480 })
  const slackNode = store.addNode('integration:slack', { x: 600, y: 480 })
  const endSuccessNode = store.addNode('flow:end', { x: 200, y: 620 })
  const endNotifyNode = store.addNode('flow:end', { x: 600, y: 620 })

  // Configure nodes with sample data
  if (httpNode) {
    store.updateNodeData(httpNode.id, {
      label: 'Fetch User Data',
      method: 'GET',
      url: 'https://api.example.com/users/${userId}',
      timeout: 30000,
    })
  }

  if (conditionNode) {
    store.updateNodeData(conditionNode.id, {
      label: 'User Active?',
      condition: '$.response.status == "active"',
    })
  }

  if (logSuccessNode) {
    store.updateNodeData(logSuccessNode.id, {
      label: 'Log Active User',
      level: 'info',
      message: 'Found active user: ${$.response.name}',
    })
  }

  if (slackNode) {
    store.updateNodeData(slackNode.id, {
      label: 'Notify Team',
      channel: '#notifications',
      text: 'User ${$.response.name} has been processed',
    })
  }

  // Create connections
  if (triggerNode && httpNode) {
    store.addEdge(triggerNode.id, httpNode.id)
  }
  if (httpNode && conditionNode) {
    store.addEdge(httpNode.id, conditionNode.id)
  }
  if (conditionNode && logSuccessNode) {
    store.addEdge(conditionNode.id, logSuccessNode.id, { sourceHandle: 'true', label: 'Yes' })
  }
  if (conditionNode && slackNode) {
    store.addEdge(conditionNode.id, slackNode.id, { sourceHandle: 'false', label: 'No' })
  }
  if (logSuccessNode && endSuccessNode) {
    store.addEdge(logSuccessNode.id, endSuccessNode.id)
  }
  if (slackNode && endNotifyNode) {
    store.addEdge(slackNode.id, endNotifyNode.id)
  }

  // Set workflow metadata
  store.setWorkflowMetadata({
    name: 'Sample User Processing Workflow',
    version: '1.0.0',
  })

  console.log('[Init] Sample workflow created with', store.nodes.length, 'nodes')
}

/**
 * Create an empty workflow
 */
export function createEmptyWorkflow(): void {
  const store = useWorkflowStore.getState()
  store.clearWorkflow()
  store.setWorkflowMetadata({
    name: 'New Workflow',
    version: '1.0.0',
  })
}
