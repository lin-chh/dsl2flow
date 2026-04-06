/**
 * Graph transformation utilities
 *
 * Bidirectional conversion between Editor Graph and Canonical Workflow Model.
 */

export {
  // Editor -> Canonical
  flowNodeToWorkflowStep,
  flowEdgeToWorkflowLink,
  editorGraphToWorkflowDefinition,

  // Canonical -> Editor
  workflowStepToFlowNode,
  workflowLinkToFlowEdge,
  workflowDefinitionToEditorGraph,

  // Utilities
  calculateGraphBounds,
  centerViewportOnGraph,
  autoLayoutNodes,
} from './graph-transforms.js';
