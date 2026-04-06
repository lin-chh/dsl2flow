import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'
import { ValidationMarker } from './ValidationMarker'

interface EndNodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
  status?: 'success' | 'failure' | 'cancelled'
  _validationErrors?: string[]
  _validationWarnings?: string[]
}

const statusConfig = {
  success: { icon: CheckCircle, bg: 'from-green-50 to-green-100', border: 'border-green-400', text: 'text-green-800' },
  failure: { icon: XCircle, bg: 'from-red-50 to-red-100', border: 'border-red-400', text: 'text-red-800' },
  cancelled: { icon: AlertCircle, bg: 'from-amber-50 to-amber-100', border: 'border-amber-400', text: 'text-amber-800' },
}

export const EndNode = memo(function EndNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as EndNodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)
  const status = nodeData.status || 'success'
  const config = statusConfig[status]
  const Icon = config.icon

  // Get validation state
  const hasErrors = nodeData._validationErrors && nodeData._validationErrors.length > 0
  const borderClass = hasErrors
    ? 'border-red-400 ring-2 ring-red-200'
    : selected
      ? 'ring-2 ring-offset-2 shadow-lg'
      : 'hover:shadow-md'

  return (
    <div className="relative">
      <ValidationMarker
        errors={nodeData._validationErrors}
        warnings={nodeData._validationWarnings}
      />
      <div
        className={`
          min-w-[140px] max-w-[180px]
          bg-gradient-to-br ${config.bg}
          border-2 ${hasErrors ? 'border-red-400' : config.border}
          rounded-xl shadow-sm
          transition-all duration-150
          ${borderClass}
        `}
      >
        <Handle
          type="target"
          position={Position.Top}
          isConnectable={isConnectable}
          className="!w-3 !h-3"
          style={{
            backgroundColor: status === 'success' ? '#22c55e' : status === 'failure' ? '#ef4444' : '#f59e0b',
            border: '2px solid white',
          }}
          id="input"
        />

        <div className={`flex items-center gap-2 px-3 py-2 rounded-t-xl border-b ${hasErrors ? 'border-red-200' : config.border}`}
          style={{ backgroundColor: status === 'success' ? '#22c55e10' : status === 'failure' ? '#ef444410' : '#f59e0b10' }}
        >
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{
              backgroundColor: status === 'success' ? '#22c55e' : status === 'failure' ? '#ef4444' : '#f59e0b',
            }}
          >
            <Icon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className={`text-xs font-semibold ${config.text} truncate flex-1`}>
            {nodeData.label || nodeDef?.label || 'End'}
          </span>
        </div>

        <div className="px-3 py-2">
          {nodeData.description ? (
            <p className={`text-[10px] ${config.text}/70 line-clamp-2`}>
              {String(nodeData.description)}
            </p>
          ) : null}

          <div className="mt-1.5">
            <span
              className="text-[9px] font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-wide"
              style={{
                backgroundColor: status === 'success' ? '#22c55e' : status === 'failure' ? '#ef4444' : '#f59e0b',
              }}
            >
              {status}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
})
