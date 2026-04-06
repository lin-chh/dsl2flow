import { useCallback, useState, useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Edge,
  type Node,
  Panel,
  type ConnectionMode,
  BackgroundVariant,
  type OnSelectionChangeParams,
} from '@xyflow/react'
import { ZoomIn, ZoomOut, Maximize, Grid3x3, MousePointer2, Plus, Layout } from 'lucide-react'
import { useWorkflowStore } from '../../store/workflowStore'
import { useNodeRegistry } from '../../hooks/useNodeRegistry'
import { getNodeTypes } from './nodes'
import { autoLayout } from '../../core/layout/AutoLayout'
import '@xyflow/react/dist/style.css'

interface WorkflowCanvasProps {
  readOnly?: boolean
}

export function WorkflowCanvas({ readOnly = false }: WorkflowCanvasProps) {
  const [reactFlowInstance, setReactFlowInstance] = useState<{
    zoomIn: () => void
    zoomOut: () => void
    fitView: (options?: { padding?: number }) => void
  } | null>(null)

  // Use store state directly - no dual state management
  const nodes = useWorkflowStore((state) => state.nodes)
  const edges = useWorkflowStore((state) => state.edges)
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId)
  const selectNode = useWorkflowStore((state) => state.selectNode)
  const addNode = useWorkflowStore((state) => state.addNode)
  const onConnect = useWorkflowStore((state) => state.onConnect)
  const viewport = useWorkflowStore((state) => state.viewport)
  const setViewport = useWorkflowStore((state) => state.setViewport)
  const updateNodePosition = useWorkflowStore((state) => state.updateNodePosition)
  const removeNode = useWorkflowStore((state) => state.removeNode)
  const removeEdge = useWorkflowStore((state) => state.removeEdge)

  const { hasNode } = useNodeRegistry()
  const nodeTypes = useMemo(() => getNodeTypes(), [])

  // Memoize selected state to avoid re-renders
  // Only create new node objects when selection actually changes
  const nodesWithSelection = useMemo(() => {
    return nodes.map((node) => {
      const isSelected = node.id === selectedNodeId
      // Only create new object if selection state changed
      if (node.selected === isSelected) {
        return node
      }
      return {
        ...node,
        selected: isSelected,
      }
    })
  }, [nodes, selectedNodeId])

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  const onPaneClick = useCallback(() => {
    selectNode(null)
  }, [selectNode])

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      if (readOnly) return

      const nodeType = event.dataTransfer.getData('application/workflow-node')
      if (!nodeType || !reactFlowInstance) return

      if (!hasNode(nodeType)) {
        console.warn(`Unknown node type: ${nodeType}`)
        return
      }

      // Get canvas-relative position from drop event
      const canvasBounds = (event.target as HTMLElement).getBoundingClientRect()
      const position = {
        x: event.clientX - canvasBounds.left,
        y: event.clientY - canvasBounds.top,
      }

      addNode(nodeType, position)
    },
    [reactFlowInstance, addNode, hasNode, readOnly]
  )

  const onMoveEnd = useCallback(
    (_: unknown, newViewport: { x: number; y: number; zoom: number }) => {
      setViewport(newViewport)
    },
    [setViewport]
  )

  const onEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    console.log('Edge clicked:', edge.id)
  }, [])

  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes }: OnSelectionChangeParams) => {
      if (selectedNodes.length === 1) {
        selectNode(selectedNodes[0].id)
      } else if (selectedNodes.length === 0) {
        selectNode(null)
      }
    },
    [selectNode]
  )

  // Handle node drag end - update position in store
  const onNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      updateNodePosition(node.id, node.position)
    },
    [updateNodePosition]
  )

  // Handle node deletion
  const onNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      deletedNodes.forEach((node) => removeNode(node.id))
    },
    [removeNode]
  )

  // Handle edge deletion
  const onEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      deletedEdges.forEach((edge) => removeEdge(edge.id))
    },
    [removeEdge]
  )

  // Handle edge reconnect (drag existing edge to new target)
  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null }) => {
      // Remove old edge and create new one
      removeEdge(oldEdge.id)
      onConnect({
        source: newConnection.source,
        target: newConnection.target,
        sourceHandle: newConnection.sourceHandle ?? null,
        targetHandle: newConnection.targetHandle ?? null,
      })
    },
    [removeEdge, onConnect]
  )

  const onReconnectStart = useCallback(() => {
    // Optional: could set a state to show reconnect mode
  }, [])

  const onReconnectEnd = useCallback(() => {
    // Optional: could clear reconnect state
  }, [])

  // Auto-layout handler
  const handleAutoLayout = useCallback(() => {
    if (nodes.length === 0) return

    // Apply auto-layout
    const layoutedNodes = autoLayout(nodes, edges, {
      direction: 'tb',
      levelSeparation: 150,
      siblingSeparation: 220,
      startX: 400,
      startY: 50,
    })

    // Update node positions in store
    layoutedNodes.forEach((node) => {
      updateNodePosition(node.id, node.position)
    })

    // Fit view after layout
    reactFlowInstance?.fitView({ padding: 0.2 })
  }, [nodes, edges, updateNodePosition, reactFlowInstance])

  // Memoize minimap color functions
  const miniMapNodeColor = useCallback((node: Node) => {
    const nodeType = (node.data as { nodeType?: string })?.nodeType
    const category = nodeType?.split(':')[0]
    switch (category) {
      case 'trigger':
        return '#3b82f6'
      case 'action':
        return '#10b981'
      case 'logic':
        return '#f59e0b'
      case 'flow':
        return '#14b8a6'
      case 'integration':
        return '#ec4899'
      default:
        return '#6b7280'
    }
  }, [])

  const miniMapNodeStrokeColor = useCallback((node: Node) => {
    const nodeType = (node.data as { nodeType?: string })?.nodeType
    const category = nodeType?.split(':')[0]
    switch (category) {
      case 'trigger':
        return '#1d4ed8'
      case 'action':
        return '#047857'
      case 'logic':
        return '#b45309'
      case 'flow':
        return '#0f766e'
      case 'integration':
        return '#be185d'
      default:
        return '#374151'
    }
  }, [])

  // Empty state component
  const EmptyState = () => (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center p-8">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-blue-100 shadow-sm">
          <Plus className="w-10 h-10 text-blue-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-700 mb-2">Start building your workflow</h3>
        <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">
          Drag nodes from the left panel to create your workflow. Connect them to define the execution flow.
        </p>

        <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
          <div className="flex items-center gap-1.5">
            <MousePointer2 className="w-3.5 h-3.5" />
            <span>Drag to add nodes</span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span>Connect nodes</span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="w-full h-full relative">
      {/* Empty state */}
      {nodes.length === 0 && <EmptyState />}

      <ReactFlow
        nodes={nodesWithSelection}
        edges={edges}
        onConnect={readOnly ? undefined : onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onInit={setReactFlowInstance}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onMoveEnd={onMoveEnd}
        onSelectionChange={onSelectionChange}
        // Node dragging
        nodesDraggable={!readOnly}
        onNodeDragStop={onNodeDragStop}
        // Deletion
        deleteKeyCode={readOnly ? [] : ['Backspace', 'Delete']}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        // Edge reconnect
        edgesReconnectable={!readOnly}
        onReconnect={onReconnect}
        onReconnectStart={onReconnectStart}
        onReconnectEnd={onReconnectEnd}
        nodeTypes={nodeTypes}
        defaultViewport={viewport}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        attributionPosition="bottom-right"
        selectionKeyCode={['Shift']}
        multiSelectionKeyCode={['Control', 'Meta']}
        panOnDrag={true}
        selectionOnDrag={false}
        zoomOnDoubleClick={!readOnly}
        panOnScroll={true}
        snapToGrid={true}
        snapGrid={[10, 10]}
        connectionMode={'loose' as ConnectionMode}
        connectionRadius={30}
      >
        <Background color="#94a3b8" gap={20} size={1} variant={'dots' as BackgroundVariant} />

        <Controls className="!bg-white !border-gray-200 !shadow-md" showInteractive={!readOnly} />

        <MiniMap
          className="!bg-white !border-gray-200 !shadow-md !rounded-lg"
          maskColor="rgb(148, 163, 184, 0.1)"
          nodeStrokeWidth={3}
          nodeColor={miniMapNodeColor}
          nodeStrokeColor={miniMapNodeStrokeColor}
        />

        <Panel position="top-right" className="m-4">
          <div className="flex items-center gap-1 bg-white rounded-lg shadow-md border border-gray-200 p-1">
            <ToolbarButton
              icon={<ZoomIn className="w-4 h-4" />}
              onClick={() => reactFlowInstance?.zoomIn()}
              title="Zoom In"
            />
            <ToolbarButton
              icon={<ZoomOut className="w-4 h-4" />}
              onClick={() => reactFlowInstance?.zoomOut()}
              title="Zoom Out"
            />
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <ToolbarButton
              icon={<Maximize className="w-4 h-4" />}
              onClick={() => reactFlowInstance?.fitView({ padding: 0.2 })}
              title="Fit View"
            />
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <ToolbarButton
              icon={<Layout className="w-4 h-4" />}
              onClick={handleAutoLayout}
              title="Auto Layout"
            />
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <ToolbarButton
              icon={<Grid3x3 className="w-4 h-4" />}
              onClick={() => {}}
              title="Toggle Grid"
              active
            />
          </div>
        </Panel>
      </ReactFlow>

      {/* Status bar */}
      <div className="absolute bottom-4 left-4 pointer-events-none">
        <div className="bg-white/95 backdrop-blur rounded-lg shadow-sm border border-gray-200 px-4 py-2.5 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500">
              {nodes.length > 0 && edges.length === 0 && (
                <div className="w-2 h-2 rounded-full bg-amber-500">
                  </div>
              )}
            </div>
            <span className="text-[11px] text-gray-600 font-medium">
              {nodes.length} node{nodes.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="w-px h-3 bg-gray-200" />

          <div className="flex items-center gap-2">
            <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span className="text-[11px] text-gray-600 font-medium">
              {edges.length} connection{edges.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="absolute bottom-4 right-4 pointer-events-none">
        <div className="bg-white/80 backdrop-blur rounded-lg px-3 py-2 text-[10px] text-gray-400 flex items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500 font-mono border border-gray-200">Shift</kbd>
            <span>+ drag to select</span>
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500 font-mono border border-gray-200">Scroll</kbd>
            <span>to zoom</span>
          </span>
        </div>
      </div>
    </div>
  )
}

interface ToolbarButtonProps {
  icon: React.ReactNode
  onClick: () => void
  title: string
  active?: boolean
}

function ToolbarButton({ icon, onClick, title, active }: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-md transition-colors ${
        active ? 'bg-blue-100 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {icon}
    </button>
  )
}
