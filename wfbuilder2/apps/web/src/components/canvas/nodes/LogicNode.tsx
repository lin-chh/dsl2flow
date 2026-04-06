import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { GitBranch, List, Repeat, RotateCcw, Shield } from 'lucide-react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'
import { ValidationMarker } from './ValidationMarker'

interface LogicNodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
  _validationErrors?: string[]
  _validationWarnings?: string[]
}

const iconMap: Record<string, typeof GitBranch> = {
  'logic:if-else': GitBranch,
  'logic:switch': List,
  'logic:for-each': Repeat,
  'logic:while': RotateCcw,
  'logic:try-catch': Shield,
}

export const LogicNode = memo(function LogicNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as LogicNodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)
  const Icon = iconMap[nodeData.nodeType] || GitBranch

  // Get validation state
  const hasErrors = nodeData._validationErrors && nodeData._validationErrors.length > 0
  const borderClass = hasErrors
    ? 'border-red-400 ring-2 ring-red-200'
    : selected
      ? 'ring-2 ring-amber-500 ring-offset-2'
      : ''

  return (
    <div className="relative">
      <ValidationMarker
        errors={nodeData._validationErrors}
        warnings={nodeData._validationWarnings}
      />
      <div
        className={`
          relative w-[140px] h-[140px]
          transition-all duration-150
          ${selected ? 'drop-shadow-lg scale-105' : 'hover:drop-shadow-md'}
        `}
      >
        <div
          className={`
            absolute inset-0
            bg-gradient-to-br from-amber-50 to-amber-100
            border-2 ${hasErrors ? 'border-red-400' : 'border-amber-400'}
            rounded-lg transform rotate-45
            ${borderClass}
          `}
        />

        <Handle
          type="target"
          position={Position.Top}
          isConnectable={isConnectable}
          className="!w-3 !h-3 !bg-amber-500 !border-2 !border-white !-mt-1.5"
          id="input"
        />

        <div className="absolute inset-0 flex flex-col items-center justify-center -rotate-45">
          <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center mb-1.5">
            <Icon className="w-4 h-4 text-white" />
          </div>
          <span className="text-[10px] font-semibold text-amber-800 text-center leading-tight px-2">
            {nodeData.label || nodeDef?.label || 'Logic'}
          </span>

          {nodeData.nodeType === 'logic:if-else' && nodeData.condition ? (
            <code className="mt-1 text-[7px] bg-amber-900/10 text-amber-800 px-1.5 py-0.5 rounded max-w-[80px] truncate">
              {String(nodeData.condition).substring(0, 12)}...
            </code>
          ) : null}
        </div>

        {nodeData.nodeType === 'logic:if-else' ? (
          <>
            <Handle
              type="source"
              position={Position.Bottom}
              isConnectable={isConnectable}
              className="!w-3 !h-3 !bg-green-500 !border-2 !border-white !-mb-1.5"
              id="true"
              style={{ left: '30%' }}
            />
            <span className="absolute -bottom-6 left-[25%] text-[9px] text-green-600 font-medium bg-white px-1 rounded">Yes</span>

            <Handle
              type="source"
              position={Position.Bottom}
              isConnectable={isConnectable}
              className="!w-3 !h-3 !bg-red-500 !border-2 !border-white !-mb-1.5"
              id="false"
              style={{ left: '70%' }}
            />
            <span className="absolute -bottom-6 left-[65%] text-[9px] text-red-600 font-medium bg-white px-1 rounded">No</span>
          </>
        ) : (
          <Handle
            type="source"
            position={Position.Bottom}
            isConnectable={isConnectable}
            className="!w-3 !h-3 !bg-amber-500 !border-2 !border-white !-mb-1.5"
            id="output"
          />
        )}
      </div>
    </div>
  )
})
