import { useEffect, useState, useCallback } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import { useNodeRegistry } from '../../hooks/useNodeRegistry'
import { SchemaForm, validateSchemaData } from './SchemaForm'
import { Box, AlertCircle, CheckCircle2 } from 'lucide-react'

export function PropertiesPanel() {
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId)
  const selectedNode = useWorkflowStore((state) =>
    selectedNodeId
      ? state.nodes.find((n) => n.id === selectedNodeId)
      : null
  )
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData)

  const { getNode } = useNodeRegistry()
  const nodeDef = selectedNode ? getNode(selectedNode.data.nodeType) : null

  // Track save state
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // Reset save state when node changes
  useEffect(() => {
    setSaveState('idle')
    setValidationErrors([])
  }, [selectedNodeId])

  // Auto-save handler
  const handleFormChange = useCallback((data: Record<string, unknown>) => {
    if (!selectedNodeId || !nodeDef) return

    // Validate with AJV
    const validation = validateSchemaData(nodeDef.editor.formSchema, data)

    if (!validation.valid) {
      setValidationErrors(validation.errors)
      setSaveState('error')
      return
    }

    setValidationErrors([])
    setSaveState('saving')

    // Update the node data
    updateNodeData(selectedNodeId, data)

    // Show saved state briefly
    setTimeout(() => {
      setSaveState('saved')
      setTimeout(() => setSaveState('idle'), 1000)
    }, 100)
  }, [selectedNodeId, nodeDef, updateNodeData])

  // No node selected state
  if (!selectedNode || !nodeDef) {
    return (
      <div className="flex flex-col h-full bg-white">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
            <Box className="w-3.5 h-3.5 text-gray-400" />
            Properties
          </h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center mb-4 ring-1 ring-gray-100">
            <Box className="w-7 h-7 text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-600">No node selected</p>
          <p className="text-xs text-gray-400 mt-1.5 max-w-[180px]">Click on a node to edit its properties</p>
        </div>
      </div>
    )
  }

  const categoryColor = nodeDef.graph.style?.borderColor || '#6b7280'
  const schema = nodeDef.editor.formSchema

  // Get default values from node data
  const defaultValues: Record<string, unknown> = {
    ...nodeDef.createDefaultData(),
    ...selectedNode.data,
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-b from-white to-gray-50/50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shadow-sm"
              style={{
                backgroundColor: `${categoryColor}15`,
                color: categoryColor,
                border: `1px solid ${categoryColor}30`,
              }}
            >
              {nodeDef.label.charAt(0)}
            </div>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              {nodeDef.category}
            </span>
          </div>
          <SaveStatus state={saveState} />
        </div>

        <h2 className="text-sm font-semibold text-gray-900">{nodeDef.label}</h2>
        {nodeDef.description && (
          <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{nodeDef.description}</p>
        )}
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Validation errors summary */}
        {validationErrors.length > 0 && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg">
            <div className="flex items-center gap-1.5 text-red-700 text-[11px] font-semibold mb-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Validation Errors
            </div>
            <ul className="space-y-1">
              {validationErrors.map((err, i) => (
                <li key={i} className="text-[11px] text-red-600 leading-relaxed">
                  {err}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Schema-driven form */}
        <div className="space-y-4">
          <SchemaForm
            schema={schema}
            uiSchema={nodeDef.editor.uiSchema}
            defaultValues={defaultValues}
            onChange={handleFormChange}
            debounceMs={300}
          />
        </div>

        {/* Position info */}
        <div className="mt-6 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-gray-400 font-mono">X:</span>
                <span className="text-[11px] font-mono text-gray-600">
                  {Math.round(selectedNode.position.x)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-gray-400 font-mono">Y:</span>
                <span className="text-[11px] font-mono text-gray-600">
                  {Math.round(selectedNode.position.y)}
                </span>
              </div>
            </div>
            <code className="text-[10px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">
              {selectedNode.id.slice(0, 8)}...
            </code>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Save status indicator component
 */
function SaveStatus({ state }: { state: 'idle' | 'saving' | 'saved' | 'error' }) {
  switch (state) {
    case 'saving':
      return (
        <span className="text-[10px] text-amber-600 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
          Saving...
        </span>
      )
    case 'saved':
      return (
        <span className="text-[10px] text-green-600 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          Saved
        </span>
      )
    case 'error':
      return (
        <span className="text-[10px] text-red-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Error
        </span>
      )
    default:
      return (
        <span className="text-[10px] text-gray-400 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
          Ready
        </span>
      )
  }
}

export default PropertiesPanel
