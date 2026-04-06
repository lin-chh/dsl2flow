/**
 * Editor Graph Model
 *
 * UI/Editor layer types for React Flow integration.
 * These types are specific to the visual editor and include
 * presentation concerns like position, selection state, etc.
 */

/**
 * Position of a node on the canvas
 */
export interface NodePosition {
  x: number;
  y: number;
}

/**
 * Size of a node on the canvas
 */
export interface NodeSize {
  width: number;
  height: number;
}

/**
 * Visual styling properties for a node
 */
export interface NodeStyle {
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  icon?: string;
  opacity?: number;
}

/**
 * FlowNode - Editor representation of a workflow node
 *
 * This is the UI model used by React Flow. It contains:
 * - Visual properties (position, size, style)
 * - Editor state (selected, dragging, etc.)
 * - Reference to the canonical step data
 */
export interface FlowNode {
  /** Unique identifier for this node instance */
  id: string;

  /** Node type identifier (references NodeDefinition.type) */
  type: string;

  /** Display name shown in the editor */
  label: string;

  /** Position on the canvas */
  position: NodePosition;

  /** Size (auto-calculated or explicit) */
  size?: NodeSize;

  /** Visual styling */
  style?: NodeStyle;

  /** Node-specific configuration data */
  data: Record<string, unknown>;

  /** Editor state */
  selected?: boolean;
  dragging?: boolean;
  hidden?: boolean;

  /** Parent node ID for nested/grouped nodes */
  parentId?: string;

  /** Whether this node can be moved */
  draggable?: boolean;

  /** Whether this node can be selected */
  selectable?: boolean;

  /** Whether this node can be the source of connections */
  connectable?: boolean;

  /** Z-index for layering */
  zIndex?: number;
}

/**
 * FlowEdge - Editor representation of a connection between nodes
 *
 * This is the UI model for connections in the editor.
 */
export interface FlowEdge {
  /** Unique identifier for this edge */
  id: string;

  /** Source node ID */
  sourceId: string;

  /** Target node ID */
  targetId: string;

  /** Source port/handle ID */
  sourcePortId?: string;

  /** Target port/handle ID */
  targetPortId?: string;

  /** Edge type (straight, bezier, step, etc.) */
  type?: 'default' | 'straight' | 'step' | 'smoothstep' | 'bezier';

  /** Label shown on the edge */
  label?: string;

  /** Whether the edge is animated */
  animated?: boolean;

  /** Visual styling */
  style?: {
    stroke?: string;
    strokeWidth?: number;
  };

  /** Editor state */
  selected?: boolean;
  hidden?: boolean;
}

/**
 * NodeProps - Properties passed to node components
 *
 * This is what node UI components receive to render themselves.
 */
export interface NodeProps {
  /** The node data */
  node: FlowNode;

  /** Whether the node is currently selected */
  selected: boolean;

  /** Callback when node data changes */
  onDataChange: (data: Record<string, unknown>) => void;

  /** Callback when the node is selected */
  onSelect: () => void;

  /** Input handles/ports */
  inputs: PortHandle[];

  /** Output handles/ports */
  outputs: PortHandle[];
}

/**
 * PortHandle - Definition of an input/output handle on a node
 */
export interface PortHandle {
  /** Unique ID for this handle within the node */
  id: string;

  /** Display label */
  label?: string;

  /** Position on the node */
  position: 'top' | 'right' | 'bottom' | 'left';

  /** Data type expected at this port */
  dataType: string;

  /** Whether multiple connections are allowed */
  multiple?: boolean;

  /** Whether this handle is required */
  required?: boolean;
}

/**
 * Viewport state for the editor canvas
 */
export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

/**
 * Editor graph state - complete representation of the editor canvas
 */
export interface EditorGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}

/**
 * Create a new FlowNode with defaults
 */
export function createFlowNode(
  id: string,
  type: string,
  position: NodePosition,
  data: Record<string, unknown> = {}
): FlowNode {
  return {
    id,
    type,
    label: data.label as string || type,
    position,
    data: { ...data },
    draggable: true,
    selectable: true,
    connectable: true,
  };
}

/**
 * Create a new FlowEdge with defaults
 */
export function createFlowEdge(
  id: string,
  sourceId: string,
  targetId: string,
  options: Partial<Omit<FlowEdge, 'id' | 'sourceId' | 'targetId'>> = {}
): FlowEdge {
  return {
    id,
    sourceId,
    targetId,
    type: 'bezier',
    ...options,
  };
}
