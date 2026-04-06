import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Globe, Database, FileText, Variable, Shuffle } from 'lucide-react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'
import { ValidationMarker } from './ValidationMarker'

interface ActionNodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
  _validationErrors?: string[]
  _validationWarnings?: string[]
}

const iconMap: Record<string, typeof Globe> = {
  'action:http': Globe,
  'action:database': Database,
  'action:log': FileText,
  'action:set-variable': Variable,
  'action:transform': Shuffle,
}

interface ColorConfig {
  bg: string
  border: string
  text: string
  iconBg: string
  handleBg: string
}

const colorMap: Record<string, ColorConfig> = {
  'action:http': {
    bg: 'from-emerald-50 to-emerald-100',
    border: 'border-emerald-400',
    text: 'text-emerald-800',
    iconBg: 'bg-emerald-500',
    handleBg: '!bg-emerald-500',
  },
  'action:database': {
    bg: 'from-pink-50 to-pink-100',
    border: 'border-pink-400',
    text: 'text-pink-800',
    iconBg: 'bg-pink-500',
    handleBg: '!bg-pink-500',
  },
  'action:log': {
    bg: 'from-gray-50 to-gray-100',
    border: 'border-gray-400',
    text: 'text-gray-800',
    iconBg: 'bg-gray-500',
    handleBg: '!bg-gray-500',
  },
  'action:set-variable': {
    bg: 'from-amber-50 to-amber-100',
    border: 'border-amber-400',
    text: 'text-amber-800',
    iconBg: 'bg-amber-500',
    handleBg: '!bg-amber-500',
  },
  'action:transform': {
    bg: 'from-indigo-50 to-indigo-100',
    border: 'border-indigo-400',
    text: 'text-indigo-800',
    iconBg: 'bg-indigo-500',
    handleBg: '!bg-indigo-500',
  },
}

export const ActionNode = memo(function ActionNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as ActionNodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)
  const Icon = iconMap[nodeData.nodeType] || Globe
  const colors = colorMap[nodeData.nodeType] || colorMap['action:http']

  // Get validation state
  const hasErrors = nodeData._validationErrors && nodeData._validationErrors.length > 0
  const hasWarnings = nodeData._validationWarnings && nodeData._validationWarnings.length > 0

  // Selection and status styling
  const containerClass = selected
    ? 'ring-2 ring-blue-500 ring-offset-2 shadow-xl scale-[1.02]'
    : hasErrors
      ? 'ring-2 ring-red-400 ring-offset-1'
      : hasWarnings
        ? 'ring-2 ring-amber-400 ring-offset-1'
        : 'hover:shadow-lg hover:scale-[1.01]'

  const borderClass = hasErrors
    ? 'border-red-400'
    : hasWarnings
      ? 'border-amber-400'
      : selected
        ? 'border-blue-400'
        : colors.border

  return (
    <div className="relative">
      <ValidationMarker
        errors={nodeData._validationErrors}
        warnings={nodeData._validationWarnings}
      />
      <div
        className={`
          min-w-[160px] max-w-[220px]
          bg-gradient-to-br ${colors.bg}
          border-2 ${borderClass}
          rounded-xl shadow-sm
          transition-all duration-200 ease-out
          ${containerClass}
        `}
      >
        <Handle
          type="target"
          position={Position.Top}
          isConnectable={isConnectable}
          className={`!w-3 !h-3 ${colors.handleBg} !border-2 !border-white`}
          id="input"
        />

        <div className={`flex items-center gap-2 px-3 py-2 rounded-t-xl border-b ${hasErrors ? 'border-red-200' : colors.border}`}>
          <div className={`w-6 h-6 ${colors.iconBg} rounded-lg flex items-center justify-center`}>
            <Icon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className={`text-xs font-semibold ${colors.text} truncate flex-1`}>
            {nodeData.label || nodeDef?.label || 'Action'}
          </span>
        </div>

        <div className="px-3 py-2">
          {nodeData.description ? (
            <p className={`text-[10px] ${colors.text}/70 line-clamp-2`}>
              {String(nodeData.description)}
            </p>
          ) : null}

          {nodeData.nodeType === 'action:http' && nodeData.method ? (
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/50 ${colors.text}`}>
                {String(nodeData.method)}
              </span>
              {nodeData.url ? (
                <span className={`text-[9px] ${colors.text}/60 truncate flex-1`}>
                  {String(nodeData.url).substring(0, 20)}...
                </span>
              ) : null}
            </div>
          ) : null}

          {nodeData.nodeType === 'action:database' && nodeData.operation ? (
            <div className="mt-1.5">
              <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded bg-white/50 ${colors.text} uppercase`}>
                {String(nodeData.operation)}
              </span>
            </div>
          ) : null}
        </div>

        <div className="relative h-2">
          <Handle
            type="source"
            position={Position.Bottom}
            isConnectable={isConnectable}
            className={`!w-3 !h-3 ${colors.handleBg} !border-2 !border-white`}
            id="output"
            style={{ left: '35%' }}
          />
          <Handle
            type="source"
            position={Position.Bottom}
            isConnectable={isConnectable}
            className="!w-3 !h-3 !bg-red-500 !border-2 !border-white"
            id="error"
            style={{ left: '65%' }}
          />
        </div>
      </div>
    </div>
  )
})
