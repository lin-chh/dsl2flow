import { useState } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,

  ChevronDown,
  ChevronRight,
  Play,
  Settings,
} from 'lucide-react'
import type { ValidationIssueWithLocation } from '../../core/validation/ValidationEngine'

interface ValidationPanelProps {
  className?: string
}

export function ValidationPanel({ className = '' }: ValidationPanelProps) {
  const validationResult = useWorkflowStore((state) => state.validationResult)
  const nodes = useWorkflowStore((state) => state.nodes)
  const selectNode = useWorkflowStore((state) => state.selectNode)
  const validate = useWorkflowStore((state) => state.validate)
  const autoValidate = useWorkflowStore((state) => state.autoValidate)
  const setAutoValidate = useWorkflowStore((state) => state.setAutoValidate)

  const [isExpanded, setIsExpanded] = useState(true)
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'errors' | 'warnings'>('all')

  const { errors, warnings, issues } = validationResult

  const filteredIssues = issues.filter((issue) => {
    if (filter === 'errors') return issue.level === 'error'
    if (filter === 'warnings') return issue.level === 'warning'
    return true
  })

  // Group issues by node
  const issuesByNode = new Map<string, ValidationIssueWithLocation[]>()
  const globalIssues: ValidationIssueWithLocation[] = []

  filteredIssues.forEach((issue) => {
    if (issue.nodeId) {
      const nodeIssues = issuesByNode.get(issue.nodeId) || []
      nodeIssues.push(issue)
      issuesByNode.set(issue.nodeId, nodeIssues)
    } else {
      globalIssues.push(issue)
    }
  })

  const handleIssueClick = (issue: ValidationIssueWithLocation) => {
    if (issue.nodeId) {
      selectNode(issue.nodeId)
      setSelectedIssue(`${issue.code}-${issue.nodeId}-${issue.field || ''}`)
    }
  }

  const handleValidate = () => {
    validate()
  }

  const getNodeLabel = (nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId)
    return node?.data?.label || nodeId.slice(0, 8)
  }

  const getNodeType = (nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId)
    return (node?.data?.nodeType as string) || 'unknown'
  }

  return (
    <div
      className={`
        bg-white border-t border-gray-200 shadow-lg
        transition-all duration-200 ease-in-out
        ${isExpanded ? 'h-64' : 'h-10'}
        ${className}
      `}
    >
      {/* Header */}
      <div
        className="
          h-10 px-4 flex items-center justify-between
          bg-gray-50 border-b border-gray-200
          cursor-pointer hover:bg-gray-100 transition-colors
        "
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
          <span className="text-sm font-medium text-gray-700">Validation</span>

          {/* Status badges */}
          <div className="flex items-center gap-2">
            {errors.length > 0 ? (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                <AlertCircle className="w-3 h-3" />
                {errors.length} error{errors.length !== 1 ? 's' : ''}
              </span>
            ) : warnings.length > 0 ? (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                <AlertTriangle className="w-3 h-3" />
                {warnings.length} warning{warnings.length !== 1 ? 's' : ''}
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                <CheckCircle2 className="w-3 h-3" />
                Valid
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Auto-validate toggle */}
          <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
            <input
              type="checkbox"
              checked={autoValidate}
              onChange={(e) => setAutoValidate(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
              className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            Auto
          </label>

          <button
            onClick={(e) => {
              e.stopPropagation()
              handleValidate()
            }}
            className="
              flex items-center gap-1 px-2 py-1
              bg-blue-600 text-white rounded text-xs font-medium
              hover:bg-blue-700 transition-colors
            "
          >
            <Play className="w-3 h-3" />
            Validate
          </button>
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="h-54 flex">
          {/* Sidebar with filters */}
          <div className="w-48 border-r border-gray-200 p-3 space-y-3">
            <div className="space-y-1">
              <button
                onClick={() => setFilter('all')}
                className={`
                  w-full flex items-center justify-between px-2 py-1.5 rounded text-xs
                  ${filter === 'all' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}
                `}
              >
                <span>All Issues</span>
                <span className="font-medium">{issues.length}</span>
              </button>
              <button
                onClick={() => setFilter('errors')}
                className={`
                  w-full flex items-center justify-between px-2 py-1.5 rounded text-xs
                  ${filter === 'errors' ? 'bg-red-50 text-red-700' : 'text-gray-600 hover:bg-gray-50'}
                `}
              >
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="w-3 h-3" />
                  Errors
                </span>
                <span className="font-medium">{errors.length}</span>
              </button>
              <button
                onClick={() => setFilter('warnings')}
                className={`
                  w-full flex items-center justify-between px-2 py-1.5 rounded text-xs
                  ${filter === 'warnings' ? 'bg-amber-50 text-amber-700' : 'text-gray-600 hover:bg-gray-50'}
                `}
              >
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3" />
                  Warnings
                </span>
                <span className="font-medium">{warnings.length}</span>
              </button>
            </div>

            {/* Summary */}
            <div className="pt-3 border-t border-gray-200">
              <div className="text-[10px] text-gray-400 space-y-1">
                <div className="flex justify-between">
                  <span>Nodes:</span>
                  <span className="font-medium text-gray-600">{nodes.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Issues:</span>
                  <span className="font-medium text-gray-600">{filteredIssues.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Issues list */}
          <div className="flex-1 overflow-auto p-3">
            {filteredIssues.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <CheckCircle2 className="w-10 h-10 mb-2 opacity-50" />
                <p className="text-sm">
                  {filter === 'all'
                    ? 'No validation issues found'
                    : `No ${filter} found`}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Global issues */}
                {globalIssues.length > 0 && (
                  <div className="space-y-1">
                    <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Workflow Issues
                    </h4>
                    {globalIssues.map((issue, index) => (
                      <IssueItem
                        key={`global-${index}`}
                        issue={issue}
                        isSelected={selectedIssue === `${issue.code}-global-${index}`}
                        onClick={() => setSelectedIssue(`${issue.code}-global-${index}`)}
                      />
                    ))}
                  </div>
                )}

                {/* Node issues */}
                {Array.from(issuesByNode.entries()).map(([nodeId, nodeIssues]) => (
                  <div key={nodeId} className="space-y-1">
                    <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <Settings className="w-3 h-3" />
                      {getNodeLabel(nodeId)}
                      <span className="text-gray-400 font-normal">({getNodeType(nodeId)})</span>
                    </h4>
                    {nodeIssues.map((issue, index) => (
                      <IssueItem
                        key={`${nodeId}-${index}`}
                        issue={issue}
                        isSelected={
                          selectedIssue === `${issue.code}-${nodeId}-${issue.field || ''}`
                        }
                        onClick={() => handleIssueClick(issue)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

interface IssueItemProps {
  issue: ValidationIssueWithLocation
  isSelected: boolean
  onClick: () => void
}

function IssueItem({ issue, isSelected, onClick }: IssueItemProps) {
  return (
    <button
      onClick={onClick}
      className={`
        w-full text-left p-2 rounded-lg text-xs transition-all
        flex items-start gap-2
        ${
          isSelected
            ? issue.level === 'error'
              ? 'bg-red-50 ring-1 ring-red-200'
              : 'bg-amber-50 ring-1 ring-amber-200'
            : 'hover:bg-gray-50'
        }
      `}
    >
      {issue.level === 'error' ? (
        <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
      )}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-800">{issue.message}</div>
        <div className="text-gray-400 mt-0.5 flex items-center gap-2">
          <span className="font-mono">{issue.code}</span>
          {issue.field && <span>· Field: {issue.field}</span>}
        </div>
      </div>
    </button>
  )
}

export default ValidationPanel
