import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  OnConnect,
  Node,
  useReactFlow,
  ReactFlowProvider,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import WorkflowNodeComponent from './WorkflowNode';
import PropertiesPanel from './PropertiesPanel';
import ContextMenu from './ContextMenu';
import AddNodeModal from './AddNodeModal';
import { WorkflowDSL, WorkflowState, WorkflowNode, WorkflowEdge, StateMetadata } from './types';
import dslData from '../fccb.json';
import { Transition } from './types';
import { useHistory } from './hooks/useHistory';
import { useAutoLayout } from './hooks/useAutoLayout';
import { useDSLValidation, ValidationError } from './hooks/useDSLValidation';
import { useExport } from './hooks/useExport';

// Visual Start Node Component
const StartNode = () => (
  <div
    style={{
      width: '60px',
      height: '60px',
      borderRadius: '50%',
      background: '#f59e0b',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: 'bold',
      fontSize: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    }}
  >
    START
  </div>
);

// Visual End Node Component
const EndNode = () => (
  <div
    style={{
      width: '60px',
      height: '60px',
      borderRadius: '50%',
      background: '#10b981',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: 'bold',
      fontSize: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    }}
  >
    END
  </div>
);

const nodeTypes = {
  workflow: WorkflowNodeComponent,
  startNode: StartNode,
  endNode: EndNode,
};

// Generate unique state name
const generateStateName = (existingNames: string[], prefix: string = 'new-state'): string => {
  let counter = 1;
  let name = `${prefix}-${counter}`;
  while (existingNames.includes(name)) {
    counter++;
    name = `${prefix}-${counter}`;
  }
  return name;
};

// Visual node IDs (not part of DSL)
const START_NODE_ID = '__VISUAL_START__';
const END_NODE_ID = '__VISUAL_END__';

// Helper to get transition target (handles both string and object formats)
const getTransitionTarget = (transition: string | Transition | undefined): string | undefined => {
  if (!transition) return undefined;
  if (typeof transition === 'string') return transition;
  return transition.nextState;
};

// Helper to check if state has end condition
const hasEndCondition = (state: WorkflowState): boolean => {
  if (typeof state.end === 'boolean') return state.end;
  if (typeof state.end === 'object' && state.end !== null) return true;
  return false;
};

// Convert DSL to React Flow nodes and edges
const dslToFlow = (dsl: WorkflowDSL, includeVisualNodes: boolean = true): { nodes: WorkflowNode[]; edges: WorkflowEdge[] } => {
  const nodes: WorkflowNode[] = [];
  const edges: WorkflowEdge[] = [];

  // Find start and end states
  const startState = dsl.states.find((s) => s.name === dsl.start);
  const endStates = dsl.states.filter((s) => hasEndCondition(s));

  dsl.states.forEach((state, index) => {
    const position = state.metadata?.position || {
      x: 100 + index * 300,
      y: 200,
    };

    const isStart = state.name === dsl.start;
    const isEnd = hasEndCondition(state);

    nodes.push({
      id: state.name,
      type: 'workflow',
      position,
      data: {
        label: state.name,
        state,
        isStart,
        isEnd,
      },
      style: {
        width: state.metadata?.width || 180,
        height: state.metadata?.height || 80,
      },
    });

    const transitionTarget = getTransitionTarget(state.transition);
    if (transitionTarget) {
      edges.push({
        id: `${state.name}-${transitionTarget}`,
        source: state.name,
        target: transitionTarget,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#64748b', strokeWidth: 2 },
      });
    }
  });

  // Add visual start and end nodes
  if (includeVisualNodes && dsl.states.length > 0) {
    // Calculate positions for visual nodes
    const firstState = startState || dsl.states[0];
    const firstNode = nodes.find((n) => n.id === firstState.name);

    if (firstNode) {
      nodes.push({
        id: START_NODE_ID,
        type: 'startNode',
        position: {
          x: firstNode.position.x - 200,
          y: firstNode.position.y + (firstNode.style?.height as number || 80) / 2 - 30,
        },
        data: { label: 'Start' },
        selectable: false,
        draggable: false,
      } as WorkflowNode);

      edges.push({
        id: `${START_NODE_ID}-${firstState.name}`,
        source: START_NODE_ID,
        target: firstState.name,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#f59e0b', strokeWidth: 2 },
      });
    }

    // Add visual end node connected to all end states
    if (endStates.length > 0) {
      // Position end node to the right of the rightmost end state
      let rightmostX = -Infinity;
      let rightmostY = 0;

      endStates.forEach((endState) => {
        const endNode = nodes.find((n) => n.id === endState.name);
        if (endNode) {
          if (endNode.position.x > rightmostX) {
            rightmostX = endNode.position.x;
            rightmostY = endNode.position.y + (endNode.style?.height as number || 80) / 2 - 30;
          }
        }
      });

      nodes.push({
        id: END_NODE_ID,
        type: 'endNode',
        position: {
          x: rightmostX + 250,
          y: rightmostY,
        },
        data: { label: 'End' },
        selectable: false,
        draggable: false,
      } as WorkflowNode);

      // Connect all end states to visual end node
      endStates.forEach((endState) => {
        edges.push({
          id: `${endState.name}-${END_NODE_ID}`,
          source: endState.name,
          target: END_NODE_ID,
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#10b981', strokeWidth: 2 },
        });
      });
    }
  }

  return { nodes, edges };
};

// Convert React Flow state back to DSL
const flowToDsl = (nodes: WorkflowNode[], edges: WorkflowEdge[], originalDsl: WorkflowDSL): WorkflowDSL => {
  const states: WorkflowState[] = nodes.map((node) => {
    const outgoingEdge = edges.find((e) => e.source === node.id);
    const transitionTarget = outgoingEdge?.target;
    const isEnd = !outgoingEdge;

    const metadata: StateMetadata = {
      ...node.data.state.metadata,
      position: node.position,
      width: node.style?.width as number || 180,
      height: node.style?.height as number || 80,
    };

    // Preserve original transition format if it exists
    let transition: string | Transition | undefined;
    if (isEnd) {
      transition = undefined;
    } else if (typeof node.data.state.transition === 'object' && node.data.state.transition !== null) {
      transition = { ...node.data.state.transition, nextState: transitionTarget! };
    } else {
      transition = transitionTarget;
    }

    return {
      ...node.data.state,
      transition,
      end: isEnd || undefined,
      metadata,
    };
  });

  // Update start state if the original start state was deleted
  let start = originalDsl.start;
  if (!nodes.find(n => n.id === start) && nodes.length > 0) {
    start = nodes[0].id;
  }

  return {
    ...originalDsl,
    start,
    states,
  };
};

function FlowContent() {
  const [dsl, setDsl] = useState<WorkflowDSL>(dslData as WorkflowDSL);
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: WorkflowNode | null } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalPosition, setAddModalPosition] = useState<{ x: number; y: number } | null>(null);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const flowRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  // Initialize hooks
  const { autoLayout } = useAutoLayout();
  const { validateDSL } = useDSLValidation();
  const { exportAsPng, exportAsSvg, exportAsMermaid } = useExport();

  const initialData = dslToFlow(dsl);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialData.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialData.edges);

  // Initialize history with current state
  const { canUndo, canRedo, pushState, undo, redo, resetHistory } = useHistory({
    nodes: initialData.nodes,
    edges: initialData.edges,
  });

  // Update nodes/edges when DSL changes (initial load or external DSL change)
  useEffect(() => {
    const data = dslToFlow(dsl);
    setNodes(data.nodes);
    setEdges(data.edges);
    resetHistory({ nodes: data.nodes, edges: data.edges });
  }, [dsl, setNodes, setEdges, resetHistory]);

  // Push state to history when nodes/edges change significantly
  const lastPushRef = useRef(Date.now());
  useEffect(() => {
    // Debounce history push (only push every 500ms)
    const now = Date.now();
    if (now - lastPushRef.current > 500) {
      // Filter out visual nodes from history
      const dslNodes = nodes.filter((n) => n.id !== START_NODE_ID && n.id !== END_NODE_ID);
      const dslEdges = edges.filter(
        (e) =>
          e.source !== START_NODE_ID &&
          e.target !== END_NODE_ID &&
          !e.id.includes(START_NODE_ID) &&
          !e.id.includes(END_NODE_ID)
      );
      pushState(dslNodes as WorkflowNode[], dslEdges as WorkflowEdge[]);
      lastPushRef.current = now;
    }
  }, [nodes, edges, pushState]);

  // Validate DSL on changes
  useEffect(() => {
    const dslNodes = nodes.filter((n) => n.id !== START_NODE_ID && n.id !== END_NODE_ID);
    const dslEdges = edges.filter(
      (e) =>
        e.source !== START_NODE_ID &&
        e.target !== END_NODE_ID &&
        !e.id.includes(START_NODE_ID) &&
        !e.id.includes(END_NODE_ID)
    );
    const currentDsl = flowToDsl(dslNodes as WorkflowNode[], dslEdges as WorkflowEdge[], dsl);
    const errors = validateDSL(currentDsl, dslNodes as WorkflowNode[], dslEdges as WorkflowEdge[]);
    setValidationErrors(errors);
  }, [nodes, edges, dsl, validateDSL]);

  const onConnect: OnConnect = useCallback(
    (connection) => {
      setEdges((eds) => {
        const filtered = eds.filter((e) => e.source !== connection.source);
        return addEdge(
          {
            ...connection,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#64748b', strokeWidth: 2 },
          },
          filtered
        );
      });

      // Update source node to not be end state
      if (connection.source) {
        setNodes((nds) =>
          nds.map((n) =>
            n.id === connection.source
              ? { ...n, data: { ...n.data, isEnd: false } }
              : n
          )
        );
      }

      // Update target node to not be start state (if it was)
      if (connection.target) {
        setNodes((nds) =>
          nds.map((n) =>
            n.id === connection.target
              ? { ...n, data: { ...n.data, isStart: false } }
              : n
          )
        );
      }
    },
    [setEdges, setNodes]
  );

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      setSelectedNode(node as WorkflowNode);
      setContextMenu(null);
    },
    []
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setContextMenu(null);
  }, []);

  // Right-click on node - show context menu
  const onNodeContextMenu = useCallback(
    (event: MouseEvent | React.MouseEvent, node: Node) => {
      event.preventDefault();
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        node: node as WorkflowNode,
      });
    },
    []
  );

  // Right-click on canvas - show add node option
  const onPaneContextMenu = useCallback(
    (event: MouseEvent | React.MouseEvent) => {
      event.preventDefault();
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        node: null,
      });
    },
    []
  );

  // Add new state
  const addNewState = useCallback(
    (position: { x: number; y: number }, insertAfter?: string) => {
      const stateNames = nodes.map((n) => n.id);
      const newStateName = generateStateName(stateNames);

      const newState: WorkflowState = {
        name: newStateName,
        type: 'operation' as const,
        actions: [],
        end: undefined,
        metadata: {
          position,
          width: 180,
          height: 80,
          color: '#3b82f6',
        },
      };

      const newNode: WorkflowNode = {
        id: newStateName,
        type: 'workflow',
        position,
        data: {
          label: newStateName,
          state: newState,
          isStart: false,
          isEnd: false,
        },
        style: { width: 180, height: 80 },
      };

      setNodes((nds) => [...nds, newNode]);

      // If inserting after a specific node, update connections
      if (insertAfter) {
        const targetEdge = edges.find((e) => e.source === insertAfter);
        const targetNodeId = targetEdge?.target;

        // Remove old edge from insertAfter
        setEdges((eds) => eds.filter((e) => e.source !== insertAfter));

        // Add edge from insertAfter to new node
        setEdges((eds) => [
          ...eds,
          {
            id: `${insertAfter}-${newStateName}`,
            source: insertAfter,
            target: newStateName,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#64748b', strokeWidth: 2 },
          },
        ]);

        // If there was a target, connect new node to it
        if (targetNodeId) {
          setEdges((eds) => [
            ...eds,
            {
              id: `${newStateName}-${targetNodeId}`,
              source: newStateName,
              target: targetNodeId,
              type: 'smoothstep',
              animated: true,
              style: { stroke: '#64748b', strokeWidth: 2 },
            },
          ]);

          // Update new node to not be end state
          setNodes((nds) =>
            nds.map((n) =>
              n.id === newStateName
                ? { ...n, data: { ...n.data, isEnd: false } }
                : n
            )
          );
        }
      }

      return newStateName;
    },
    [nodes, edges, setNodes, setEdges]
  );

  // Delete state
  const deleteState = useCallback(
    (nodeId: string) => {
      const nodeToDelete = nodes.find((n) => n.id === nodeId);
      if (!nodeToDelete) return;

      // Find incoming and outgoing edges
      const incomingEdge = edges.find((e) => e.target === nodeId);
      const outgoingEdge = edges.find((e) => e.source === nodeId);

      // Remove the node
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));

      // Remove edges connected to this node
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));

      // If there was a path through this node, reconnect
      if (incomingEdge && outgoingEdge) {
        setEdges((eds) => [
          ...eds,
          {
            id: `${incomingEdge.source}-${outgoingEdge.target}`,
            source: incomingEdge.source,
            target: outgoingEdge.target,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#64748b', strokeWidth: 2 },
          },
        ]);
      } else if (incomingEdge && !outgoingEdge) {
        // Make the source node an end state
        setNodes((nds) =>
          nds.map((n) =>
            n.id === incomingEdge.source
              ? { ...n, data: { ...n.data, isEnd: true } }
              : n
          )
        );
      }

      if (selectedNode?.id === nodeId) {
        setSelectedNode(null);
      }
    },
    [nodes, edges, selectedNode, setNodes, setEdges]
  );

  // Duplicate state
  const duplicateState = useCallback(
    (node: WorkflowNode) => {
      const stateNames = nodes.map((n) => n.id);
      const newName = generateStateName(stateNames, `${node.data.state.name}-copy`);

      const duplicatedState: WorkflowState = {
        ...node.data.state,
        name: newName,
        end: undefined,
        metadata: {
          ...node.data.state.metadata,
          position: {
            x: node.position.x + 50,
            y: node.position.y + 50,
          },
        },
      };

      const newNode: WorkflowNode = {
        id: newName,
        type: 'workflow',
        position: {
          x: node.position.x + 50,
          y: node.position.y + 50,
        },
        data: {
          label: newName,
          state: duplicatedState,
          isStart: false,
          isEnd: false,
        },
        style: { width: 180, height: 80 },
      };

      setNodes((nds) => [...nds, newNode]);
    },
    [nodes, setNodes]
  );

  // Insert state after
  const insertStateAfter = useCallback(
    (nodeId: string) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;

      const position = {
        x: node.position.x + 250,
        y: node.position.y,
      };

      addNewState(position, nodeId);
    },
    [nodes, addNewState]
  );

  // Insert state before
  const insertStateBefore = useCallback(
    (nodeId: string) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;

      const position = {
        x: node.position.x - 250,
        y: node.position.y,
      };

      // Find the node that transitions to this one
      const incomingEdge = edges.find((e) => e.target === nodeId);

      if (incomingEdge) {
        addNewState(position, incomingEdge.source);
      } else {
        // If no incoming edge, just add at position
        const stateNames = nodes.map((n) => n.id);
        const newStateName = generateStateName(stateNames);

        const newState: WorkflowState = {
          name: newStateName,
          type: 'operation',
          actions: [],
          transition: nodeId,
          metadata: {
            position,
            width: 180,
            height: 80,
            color: '#3b82f6',
          },
        };

        const newNode: WorkflowNode = {
          id: newStateName,
          type: 'workflow',
          position,
          data: {
            label: newStateName,
            state: newState,
            isStart: dsl.start === nodeId,
            isEnd: false,
          },
          style: { width: 180, height: 80 },
        };

        setNodes((nds) => [...nds, newNode]);
        setEdges((eds) => [
          ...eds,
          {
            id: `${newStateName}-${nodeId}`,
            source: newStateName,
            target: nodeId,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#64748b', strokeWidth: 2 },
          },
        ]);

        // Update target node
        setNodes((nds) =>
          nds.map((n) =>
            n.id === nodeId
              ? { ...n, data: { ...n.data, isStart: false } }
              : n
          )
        );
      }
    },
    [nodes, edges, dsl.start, addNewState, setNodes, setEdges]
  );

  // Undo handler
  const handleUndo = useCallback(() => {
    const prevState = undo();
    if (prevState) {
      // Re-add visual nodes
      const dataWithVisual = dslToFlow(
        flowToDsl(prevState.nodes, prevState.edges, dsl),
        true
      );
      setNodes(dataWithVisual.nodes);
      setEdges(dataWithVisual.edges);
    }
  }, [undo, dsl, setNodes, setEdges]);

  // Redo handler
  const handleRedo = useCallback(() => {
    const nextState = redo();
    if (nextState) {
      // Re-add visual nodes
      const dataWithVisual = dslToFlow(
        flowToDsl(nextState.nodes, nextState.edges, dsl),
        true
      );
      setNodes(dataWithVisual.nodes);
      setEdges(dataWithVisual.edges);
    }
  }, [redo, dsl, setNodes, setEdges]);

  // Auto-layout handler
  const handleAutoLayout = useCallback(() => {
    const dslNodes = nodes.filter((n) => n.id !== START_NODE_ID && n.id !== END_NODE_ID);
    const dslEdges = edges.filter(
      (e) =>
        e.source !== START_NODE_ID &&
        e.target !== END_NODE_ID &&
        !e.id.includes(START_NODE_ID) &&
        !e.id.includes(END_NODE_ID)
    );

    const layoutedNodes = autoLayout(dslNodes as WorkflowNode[], dslEdges as WorkflowEdge[], {
      direction: 'horizontal',
      spacingX: 250,
      spacingY: 150,
    });

    // Re-add visual nodes with updated positions
    const updatedDsl = flowToDsl(layoutedNodes, dslEdges as WorkflowEdge[], dsl);
    const dataWithVisual = dslToFlow(updatedDsl, true);

    setNodes(dataWithVisual.nodes);
    setEdges(dataWithVisual.edges);

    // Fit view after layout
    setTimeout(() => fitView({ padding: 0.2, duration: 500 }), 50);
  }, [nodes, edges, dsl, autoLayout, setNodes, setEdges, fitView]);

  // Export handlers
  const handleExportPng = useCallback(() => {
    if (flowRef.current) {
      exportAsPng(flowRef.current, dsl.name || 'workflow');
    }
  }, [exportAsPng, dsl.name]);

  const handleExportSvg = useCallback(() => {
    if (flowRef.current) {
      exportAsSvg(flowRef.current, dsl.name || 'workflow');
    }
  }, [exportAsSvg, dsl.name]);

  const handleExportMermaid = useCallback(() => {
    const dslNodes = nodes.filter((n) => n.id !== START_NODE_ID && n.id !== END_NODE_ID);
    const dslEdges = edges.filter(
      (e) =>
        e.source !== START_NODE_ID &&
        e.target !== END_NODE_ID &&
        !e.id.includes(START_NODE_ID) &&
        !e.id.includes(END_NODE_ID)
    );
    exportAsMermaid(dslNodes as WorkflowNode[], dslEdges as WorkflowEdge[], dsl.name || 'workflow');
  }, [exportAsMermaid, nodes, edges, dsl.name]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Context menu actions
  const handleContextMenuAction = useCallback(
    (action: string) => {
      if (!contextMenu) return;

      switch (action) {
        case 'add-node':
          if (contextMenu.node) {
            // Show modal to enter name
            setAddModalPosition(contextMenu.node.position);
            setShowAddModal(true);
          } else {
            // Add at click position on canvas
            const flowPosition = screenToFlowPosition({
              x: contextMenu.x,
              y: contextMenu.y,
            });
            setAddModalPosition(flowPosition);
            setShowAddModal(true);
          }
          break;
        case 'add-after':
          if (contextMenu.node) {
            insertStateAfter(contextMenu.node.id);
          }
          break;
        case 'add-before':
          if (contextMenu.node) {
            insertStateBefore(contextMenu.node.id);
          }
          break;
        case 'duplicate':
          if (contextMenu.node) {
            duplicateState(contextMenu.node);
          }
          break;
        case 'delete':
          if (contextMenu.node) {
            deleteState(contextMenu.node.id);
          }
          break;
        case 'properties':
          if (contextMenu.node) {
            setSelectedNode(contextMenu.node);
          }
          break;
      }

      setContextMenu(null);
    },
    [contextMenu, insertStateAfter, insertStateBefore, duplicateState, deleteState, screenToFlowPosition]
  );

  // Handle add node from modal
  const handleAddNodeFromModal = useCallback(
    (name: string, type: string) => {
      if (!addModalPosition) return;

      const stateNames = nodes.map((n) => n.id);
      const newStateName = name || generateStateName(stateNames);

      // If name already exists, generate a new one
      let finalName = newStateName;
      if (stateNames.includes(finalName)) {
        finalName = generateStateName(stateNames);
      }

      const newState: WorkflowState = {
        name: finalName,
        type: type as WorkflowState['type'],
        actions: [],
        end: nodes.length === 0 ? true : undefined,
        metadata: {
          position: addModalPosition,
          width: 180,
          height: 80,
          color: '#3b82f6',
        },
      };

      const newNode: WorkflowNode = {
        id: finalName,
        type: 'workflow',
        position: addModalPosition,
        data: {
          label: finalName,
          state: newState,
          isStart: nodes.length === 0,
          isEnd: nodes.length === 0,
        },
        style: { width: 180, height: 80 },
      };

      setNodes((nds) => {
        const newNodes = [...nds, newNode];
        // If this is the first node, make it the start
        if (nds.length === 0) {
          return newNodes.map((n) =>
            n.id === finalName
              ? { ...n, data: { ...n.data, isStart: true } }
              : n
          );
        }
        return newNodes;
      });

      setShowAddModal(false);
      setAddModalPosition(null);

      // Select the new node
      setSelectedNode(newNode);
    },
    [addModalPosition, nodes, setNodes]
  );

  const handleUpdateNode = useCallback(
    (nodeId: string, updates: Partial<WorkflowState>) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === nodeId) {
            const updatedState = { ...n.data.state, ...updates };
            const updatedData = { ...n.data, state: updatedState };

            if (updates.name) {
              updatedData.label = updates.name;
            }

            return { ...n, data: updatedData };
          }
          return n;
        })
      );

      // If name changed, update edges
      if (updates.name) {
        setEdges((eds) =>
          eds.map((e) => ({
            ...e,
            id: e.source === nodeId ? `${updates.name}-${e.target}` :
                e.target === nodeId ? `${e.source}-${updates.name}` : e.id,
            source: e.source === nodeId ? updates.name! : e.source,
            target: e.target === nodeId ? updates.name! : e.target,
          }))
        );

        // Update selected node reference
        if (selectedNode?.id === nodeId) {
          setSelectedNode((prev) =>
            prev
              ? {
                  ...prev,
                  id: updates.name!,
                  data: {
                    ...prev.data,
                    label: updates.name!,
                    state: { ...prev.data.state, ...updates },
                  },
                }
              : null
          );
        }
      }
    },
    [setNodes, setEdges, selectedNode]
  );

  const handleSaveDSL = useCallback(() => {
    const newDsl = flowToDsl(nodes as unknown as WorkflowNode[], edges, dsl);
    setDsl(newDsl);

    const blob = new Blob([JSON.stringify(newDsl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fccb-updated.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges, dsl]);

  return (
    <>
      <div className="flow-container">
        <div className="flow-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onNodeContextMenu={onNodeContextMenu}
            onPaneContextMenu={onPaneContextMenu}
            nodeTypes={nodeTypes}
            fitView
            attributionPosition="bottom-left"
          >
            <Background />
            <Controls />
            <MiniMap nodeStrokeWidth={3} zoomable pannable />
          </ReactFlow>

          <div className="flow-toolbar">
            <button
              onClick={() => {
                setAddModalPosition({ x: 250, y: 250 });
                setShowAddModal(true);
              }}
              className="btn btn-primary"
            >
              + Add State
            </button>
            <button onClick={handleSaveDSL} className="btn btn-primary">
              Save DSL
            </button>
          </div>

          <Panel position="top-right">
            <div className="toolbar-panel">
              <div className="toolbar-group">
                <button
                  onClick={handleUndo}
                  disabled={!canUndo}
                  className="toolbar-btn"
                  title="Undo (Ctrl+Z)"
                >
                  ↩️
                </button>
                <button
                  onClick={handleRedo}
                  disabled={!canRedo}
                  className="toolbar-btn"
                  title="Redo (Ctrl+Y)"
                >
                  ↪️
                </button>
              </div>

              <div className="toolbar-separator" />

              <div className="toolbar-group">
                <button onClick={handleAutoLayout} className="toolbar-btn" title="Auto Layout">
                  📐
                </button>
              </div>

              <div className="toolbar-separator" />

              <div className="toolbar-group">
                <button
                  onClick={() => setShowValidationPanel(!showValidationPanel)}
                  className={`toolbar-btn ${validationErrors.some((e) => e.type === 'error') ? 'has-error' : ''}`}
                  title="Validation"
                >
                  {validationErrors.some((e) => e.type === 'error') ? '⚠️' : '✓'}
                </button>
              </div>

              <div className="toolbar-separator" />

              <div className="toolbar-group">
                <button onClick={handleExportPng} className="toolbar-btn" title="Export as PNG">
                  🖼️
                </button>
                <button onClick={handleExportSvg} className="toolbar-btn" title="Export as SVG">
                  🎨
                </button>
                <button onClick={handleExportMermaid} className="toolbar-btn" title="Export as Mermaid">
                  📝
                </button>
              </div>
            </div>
          </Panel>

          {showValidationPanel && (
            <Panel position="bottom-right">
              <div className="validation-panel">
                <div className="validation-header">
                  <h4>Validation</h4>
                  <button
                    className="close-btn-sm"
                    onClick={() => setShowValidationPanel(false)}
                  >
                    ×
                  </button>
                </div>
                <div className="validation-content">
                  {validationErrors.length === 0 ? (
                    <p className="validation-success">✓ No issues found</p>
                  ) : (
                    <ul className="validation-list">
                      {validationErrors.map((error, index) => (
                        <li key={index} className={`validation-item ${error.type}`}>
                          <span className="validation-type">
                            {error.type === 'error' ? '❌' : '⚠️'}
                          </span>
                          <span className="validation-message">{error.message}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Panel>
          )}
        </div>

        <PropertiesPanel
          selectedNode={selectedNode}
          onUpdateNode={handleUpdateNode}
          onClose={() => setSelectedNode(null)}
        />
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          onAction={handleContextMenuAction}
          onClose={() => setContextMenu(null)}
        />
      )}

      {showAddModal && addModalPosition && (
        <AddNodeModal
          position={addModalPosition}
          onAdd={handleAddNodeFromModal}
          onClose={() => {
            setShowAddModal(false);
            setAddModalPosition(null);
          }}
        />
      )}
    </>
  );
}

function Flow() {
  return (
    <ReactFlowProvider>
      <FlowContent />
    </ReactFlowProvider>
  );
}

export default Flow;
