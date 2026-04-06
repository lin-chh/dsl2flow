import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { CheckCircle, User, XCircle } from 'lucide-react'
import { useNodeRegistry } from '../../../hooks/useNodeRegistry'
import { ValidationMarker } from './ValidationMarker'

interface SignoffNodeData extends Record<string, unknown> {
  label: string
  nodeType: string
  description?: string
  title?: string
  assigneeType?: string
  owner?: string[]
  outcomes?: string[]
  _validationErrors?: string[]
  _validationWarnings?: string[]
}

export const SignoffNode = memo(function SignoffNode(props: NodeProps) {
  const { data, selected, isConnectable } = props
  const nodeData = data as SignoffNodeData

  const { getNode } = useNodeRegistry()
  const nodeDef = getNode(nodeData.nodeType)

  // Get validation state
  const hasErrors = nodeData._validationErrors && nodeData._validationErrors.length > 0
  const hasWarnings = nodeData._validationWarnings && nodeData._validationWarnings.length > 0

  // Selection and status styling - distinct sky blue theme for signoff
  const containerClass = selected
    ? 'ring-2 ring-sky-500 ring-offset-2 shadow-xl scale-[1.02]'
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
        ? 'border-sky-400'
        : 'border-sky-400'

  // Format owner display
  const ownerDisplay = Array.isArray(nodeData.owner)
    ? nodeData.owner.join(', ')
    : nodeData.owner || 'manager'

  // Get outcomes
  const outcomes = nodeData.outcomes || ['approved', 'rejected']
  const hasApproved = outcomes.includes('approved')
  const hasRejected = outcomes.includes('rejected')

  return (
    <div className="relative">
      <ValidationMarker
        errors={nodeData._validationErrors}
        warnings={nodeData._validationWarnings}
      />
      <div
        className={`
          min-w-[180px] max-w-[240px]
          bg-gradient-to-br from-sky-50 to-sky-100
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
          className="!w-3 !h-3 !bg-sky-500 !border-2 !border-white"
          id="input"
        />

        {/* Header */}
        <div className={`flex items-center gap-2 px-3 py-2 rounded-t-xl border-b ${hasErrors ? 'border-red-200' : 'border-sky-200'}`}>
          <div className="w-6 h-6 bg-sky-500 rounded-lg flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-semibold text-sky-800 truncate flex-1">
            {nodeData.label || nodeDef?.label || 'Signoff'}
          </span>
        </div>

        {/* Body */}
        <div className="px-3 py-2">
          {/* Title */}
          {nodeData.title ? (
            <p className="text-[10px] text-sky-700 font-medium mb-1.5 truncate">
              {String(nodeData.title)}
            </p>
          ) : null}

          {/* Assignee Type */}
          <div className="flex items-center gap-1.5 mb-1.5">
            <User className="w-3 h-3 text-sky-500" />
            <span className="text-[9px] text-sky-600 capitalize truncate">
              {nodeData.assigneeType || 'manager'}
            </span>
          </div>

          {/* Owner */}
          <div className="mb-2">
            <span className="text-[9px] text-sky-500/70">To: </span>
            <span className="text-[9px] text-sky-700 truncate ml-1">
              {ownerDisplay.length > 20 ? ownerDisplay.substring(0, 20) + '...' : ownerDisplay}
            </span>
          </div>

          {/* Outcomes */}
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-sky-200/50">
            {hasApproved && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-green-100 text-green-700 flex items-center gap-0.5">
                <CheckCircle className="w-2.5 h-2.5" />
                Approve
              </span>
            )}
            {hasRejected && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-red-100 text-red-700 flex items-center gap-0.5">
                <XCircle className="w-2.5 h-2.5" />
                Reject
              </span>
            )}
          </div>
        </div>

        {/* Output handles */}
        <div className="relative h-2">
          {hasApproved && (
            <Handle
              type="source"
              position={Position.Bottom}
              isConnectable={isConnectable}
              className="!w-3 !h-3 !bg-green-500 !border-2 !border-white"
              id="approved"
              style={{ left: hasRejected ? '35%' : '50%' }}
            />
          )}
          {hasRejected && (
            <Handle
              type="source"
              position={Position.Bottom}
              isConnectable={isConnectable}
              className="!w-3 !h-3 !bg-red-500 !border-2 !border-white"
              id="rejected"
              style={{ left: hasApproved ? '65%' : '50%' }}
            />
          )}
        </div>
      </div>
    </div>
  )
})
