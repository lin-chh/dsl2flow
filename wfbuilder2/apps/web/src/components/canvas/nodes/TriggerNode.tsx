import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Play, Clock, Globe, Zap } from 'lucide-react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'
import { ValidationMarker } from './ValidationMarker'

interface TriggerNodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
  _validationErrors?: string[]
  _validationWarnings?: string[]
}

const iconMap: Record<string, typeof Play> = {
  'trigger:manual': Play,
  'trigger:schedule': Clock,
  'trigger:webhook': Globe,
  'trigger:event': Zap,
}

export const TriggerNode = memo(function TriggerNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as TriggerNodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)
  const Icon = iconMap[nodeData.nodeType] || Play

  // Get validation state
  const hasErrors = nodeData._validationErrors && nodeData._validationErrors.length > 0
  const borderClass = hasErrors
    ? 'border-red-400 ring-2 ring-red-200'
    : selected
      ? 'ring-2 ring-blue-500 ring-offset-2 shadow-lg'
      : 'hover:shadow-md'

  return (
    <div className="relative">
      <ValidationMarker
        errors={nodeData._validationErrors}
        warnings={nodeData._validationWarnings}
      />
      <div
        className={`
          min-w-[160px] max-w-[200px]
          bg-gradient-to-br from-blue-50 to-blue-100
          border-2 ${hasErrors ? 'border-red-400' : 'border-blue-400'}
          rounded-xl shadow-sm
          transition-all duration-150
          ${borderClass}
        `}
      >
        <div className={`flex items-center gap-2 px-3 py-2 bg-blue-500/10 rounded-t-xl border-b ${hasErrors ? 'border-red-200' : 'border-blue-200'}`}>
          <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center">
            <Icon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-semibold text-blue-800 truncate flex-1">
            {nodeData.label || nodeDef?.label || 'Trigger'}
          </span>
        </div>

        <div className="px-3 py-2">
          {nodeData.description ? (
            <p className="text-[10px] text-blue-600/80 line-clamp-2">{String(nodeData.description)}</p>
          ) : null}

          {nodeData.nodeType === 'trigger:webhook' && nodeData.url ? (
            <code className="mt-1 block text-[9px] bg-blue-900/10 text-blue-800 px-1.5 py-0.5 rounded truncate">
              {String(nodeData.url).substring(0, 25)}...
            </code>
          ) : null}

          {nodeData.nodeType === 'trigger:schedule' && nodeData.cron ? (
            <code className="mt-1 block text-[9px] bg-blue-900/10 text-blue-800 px-1.5 py-0.5 rounded">
              {String(nodeData.cron)}
            </code>
          ) : null}
        </div>

        <Handle
          type="source"
          position={Position.Bottom}
          isConnectable={isConnectable}
          className="!w-3 !h-3 !bg-blue-500 !border-2 !border-white"
          id="output"
        />
      </div>
    </div>
  )
})
