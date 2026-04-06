import { useState, useCallback, useRef } from 'react'
import { NodePalette } from '../palette/NodePalette'
import { WorkflowCanvas } from '../canvas/WorkflowCanvas'
import { PropertiesPanel } from '../properties/PropertiesPanel'
import { ValidationPanel } from '../validation/ValidationPanel'
import { DebugPanel } from '../debug/DebugPanel'
import { Panel, PanelGroup, PanelResizeHandle } from '../ui/ResizablePanels'
import { useWorkflowStore } from '../../store/workflowStore'
import { exportToServerlessWorkflow } from '../../core/export/ServerlessWorkflowExporter'
import { editorGraphToWorkflowDefinition } from '../../core/transforms/GraphTransformers'
import { importFromJson } from '../../core/import/ServerlessWorkflowImporter'
import { createSampleWorkflow } from '../../core/workflow/init'

export function ShellLayout() {
  const [showDebugPanel, setShowDebugPanel] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const nodes = useWorkflowStore((state) => state.nodes)
  const edges = useWorkflowStore((state) => state.edges)
  const loadWorkflow = useWorkflowStore((state) => state.loadWorkflow)

  const handleExport = useCallback(() => {
    try {
      // Convert editor graph to canonical workflow definition
      const workflow = editorGraphToWorkflowDefinition(nodes, edges, {
        name: 'My Workflow',
        version: '1.0.0',
      })

      // Export to Serverless Workflow DSL
      const dsl = exportToServerlessWorkflow(workflow)
      const dslJson = JSON.stringify(dsl, null, 2)

      // Create and download the file
      const blob = new Blob([dslJson], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${workflow.name.toLowerCase().replace(/\s+/g, '-')}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Export failed: ' + (error instanceof Error ? error.message : String(error)))
    }
  }, [nodes, edges])

  const handleLoadSample = useCallback(() => {
    try {
      createSampleWorkflow()
    } catch (error) {
      console.error('Load sample failed:', error)
      alert('Load sample failed: ' + (error instanceof Error ? error.message : String(error)))
    }
  }, [])

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const workflow = importFromJson(content)
        loadWorkflow(workflow)
      } catch (error) {
        console.error('Import failed:', error)
        alert('Import failed: ' + (error instanceof Error ? error.message : String(error)))
      }
    }
    reader.readAsText(file)

    // Reset input so same file can be selected again
    event.target.value = ''
  }, [loadWorkflow])

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50">
      {/* Header */}
      <header className="h-14 bg-white border-b border-gray-200 flex items-center px-4 justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="font-semibold text-gray-900 text-sm">Workflow Builder</h1>
            <p className="text-[10px] text-gray-400">v2.0.0 • Enterprise</p>
          </div>
        </div>

        {/* Center toolbar */}
        <div className="flex items-center gap-1 bg-gray-100/80 rounded-lg p-1">
          <ToolbarButton
            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>}
            label="Editor"
            active
          />
          <ToolbarButton
            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>}
            label="JSON"
          />
          <ToolbarButton
            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>}
            label="API"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDebugPanel(!showDebugPanel)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              showDebugPanel
                ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-200'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            Debug
          </button>
          <div className="w-px h-4 bg-gray-200 mx-1" />
          <button
            onClick={handleLoadSample}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-md transition-all"
            title="Load sample workflow"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
            Sample
          </button>
          <button
            onClick={handleImportClick}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-md transition-all"
            title="Import from DSL JSON"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <div className="w-px h-4 bg-gray-200 mx-1" />
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-all shadow-sm hover:shadow"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </button>
        </div>
      </header>

      {/* Main content area */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal" className="h-full">
          {/* Left sidebar - Node Palette */}
          <Panel defaultSize={16} minSize={12} maxSize={25} className="bg-white border-r border-gray-200">
            <NodePalette />
          </Panel>

          <PanelResizeHandle className="w-1.5 bg-gray-100 hover:bg-blue-300 transition-colors" />

          {/* Center - Canvas with Validation Panel */}
          <Panel defaultSize={showDebugPanel ? 54 : 69} className="relative bg-slate-50">
            <PanelGroup direction="vertical" className="h-full">
              <Panel defaultSize={showDebugPanel ? 60 : 75} minSize={30}>
                <WorkflowCanvas />
              </Panel>

              {/* Validation Panel */}
              <ValidationPanel />

              {showDebugPanel && (
                <>
                  <PanelResizeHandle className="h-1.5 bg-gray-100 hover:bg-blue-300 transition-colors" />
                  <Panel defaultSize={30} minSize={15} maxSize={50} className="bg-white border-t border-gray-200">
                    <DebugPanel onClose={() => setShowDebugPanel(false)} />
                  </Panel>
                </>
              )}
            </PanelGroup>
          </Panel>

          <PanelResizeHandle className="w-1.5 bg-gray-100 hover:bg-blue-300 transition-colors" />

          {/* Right sidebar - Properties */}
          <Panel defaultSize={16} minSize={15} maxSize={30} className="bg-white border-l border-gray-200">
            <PropertiesPanel />
          </Panel>
        </PanelGroup>
      </div>
    </div>
  )
}

interface ToolbarButtonProps {
  icon: React.ReactNode
  label: string
  active?: boolean
}

function ToolbarButton({ icon, label, active }: ToolbarButtonProps) {
  return (
    <button
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
        active
          ? 'bg-white text-gray-900 shadow-sm'
          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
      }`}
    >
      {icon}
      {label}
    </button>
  )

}
