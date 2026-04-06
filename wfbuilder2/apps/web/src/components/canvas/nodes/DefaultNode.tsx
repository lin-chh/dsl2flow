import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'

interface NodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
}

export const DefaultNode = memo(function DefaultNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as NodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)

  // Get styles from node definition or fallback to defaults
  const getNodeStyles = () => {
    if (nodeDef?.graph.style) {
      const { backgroundColor, borderColor, textColor } = nodeDef.graph.style
      return {
        backgroundColor,
        borderColor,
        color: textColor,
      }
    }

    // Fallback styles based on category
    switch (nodeDef?.category) {
      case 'start':
        return { backgroundColor: '#dbeafe', borderColor: '#3b82f6', color: '#1e40af' }
      case 'action':
        return { backgroundColor: '#d1fae5', borderColor: '#10b981', color: '#065f46' }
      case 'control':
        return { backgroundColor: '#fef3c7', borderColor: '#f59e0b', color: '#92400e' }
      case 'integration':
        return { backgroundColor: '#fce7f3', borderColor: '#ec4899', color: '#9d174d' }
      default:
        return { backgroundColor: '#f3f4f6', borderColor: '#6b7280', color: '#374151' }
    }
  }

  const styles = getNodeStyles()
  const shapeClass = nodeDef?.graph.style?.shape === 'diamond' ? 'rounded-sm' : 'rounded-lg'

  // Determine if node can have inputs/outputs
  const canHaveInputs = !nodeDef?.graph.canStart
  const canHaveOutputs = !nodeDef?.graph.canEnd

  // Get dynamic ports if function
  const inputs = typeof nodeDef?.graph.inputs === 'function'
    ? nodeDef.graph.inputs(data)
    : nodeDef?.graph.inputs || []

  const outputs = typeof nodeDef?.graph.outputs === 'function'
    ? nodeDef.graph.outputs(data)
    : nodeDef?.graph.outputs || []

  return (
    <div
      className={`
        min-w-[140px] px-4 py-3 border-2 shadow-sm transition-shadow
        ${shapeClass}
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      `}
      style={{
        backgroundColor: styles.backgroundColor,
        borderColor: styles.borderColor,
        color: styles.color,
      }}
    >
      {/* Input handles */}
      {canHaveInputs && inputs.length > 0 && (
        <Handle
          type="target"
          position={Position.Top}
          isConnectable={isConnectable}
          className="!w-3 !h-3 !bg-gray-400"
          id="input"
        />
      )}

      {/* Node content */}
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-medium">{nodeData.label}</span>
        {nodeData.description && (
          <span className="text-[10px] opacity-70 truncate max-w-[120px]">
            {nodeData.description}
          </span>
        )}
        {nodeDef?.category && (
          <span className="text-[9px] opacity-50 uppercase tracking-wider">
            {nodeDef.category}
          </span>
        )}
      </div>

      {/* Output handles */}
      {canHaveOutputs && outputs.length > 0 && (
        <Handle
          type="source"
          position={Position.Bottom}
          isConnectable={isConnectable}
          className="!w-3 !h-3 !bg-gray-400"
          id="output"
        />
      )}
    </div>
  )
})
