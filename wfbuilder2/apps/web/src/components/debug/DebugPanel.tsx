import { useState } from 'react'
import { X, AlertCircle, CheckCircle, Code, Terminal } from 'lucide-react'

interface DebugPanelProps {
  onClose: () => void
}

type TabId = 'validation' | 'dsl' | 'console'

export function DebugPanel({ onClose }: DebugPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('validation')

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'validation', label: 'Validation', icon: <CheckCircle className="w-4 h-4" /> },
    { id: 'dsl', label: 'DSL Preview', icon: <Code className="w-4 h-4" /> },
    { id: 'console', label: 'Console', icon: <Terminal className="w-4 h-4" /> },
  ]

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-gray-200">
        <div className="flex items-center gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'validation' && <ValidationContent />}
        {activeTab === 'dsl' && <DSLContent />}
        {activeTab === 'console' && <ConsoleContent />}
      </div>
    </div>
  )
}

function ValidationContent() {
  // Placeholder validation results
  const errors: Array<{ message: string; nodeId?: string }> = []
  const warnings = [
    { message: 'Node "Task 1" has no description', nodeId: '2' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {errors.length === 0 ? (
          <>
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="text-sm font-medium text-green-700">No validation errors</span>
          </>
        ) : (
          <>
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span className="text-sm font-medium text-red-700">{errors.length} error(s) found</span>
          </>
        )}
      </div>

      {errors.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-500 uppercase">Errors</h4>
          {errors.map((error, i) => (
            <div key={i} className="flex items-start gap-2 p-2 bg-red-50 border border-red-200 rounded text-sm">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-red-800">{error.message}</p>
                {error.nodeId && <p className="text-xs text-red-600">Node: {error.nodeId}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-500 uppercase">Warnings</h4>
          {warnings.map((warning, i) => (
            <div key={i} className="flex items-start gap-2 p-2 bg-amber-50 border border-amber-200 rounded text-sm">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-800">{warning.message}</p>
                {warning.nodeId && <p className="text-xs text-amber-600">Node: {warning.nodeId}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function DSLContent() {
  const placeholderDSL = `id: example-workflow
name: Example Workflow
version: '1.0.0'
start: start-state
states:
  - name: start-state
    type: operation
    transition: task-1
  - name: task-1
    type: operation
    actions:
      - name: execute
        functionRef: myFunction
    transition: end-state
  - name: end-state
    type: end`

  return (
    <div className="h-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-500">Serverless Workflow DSL</span>
        <button className="text-xs px-2 py-1 bg-white border border-gray-300 rounded hover:bg-gray-50">
          Copy to Clipboard
        </button>
      </div>
      <pre className="p-3 bg-gray-900 text-gray-100 text-xs font-mono rounded overflow-auto h-[calc(100%-2rem)]">
        {placeholderDSL}
      </pre>
    </div>
  )
}

function ConsoleContent() {
  const logs = [
    { level: 'info', message: 'Workflow loaded successfully', timestamp: '10:23:45' },
    { level: 'debug', message: 'Node added: task-node-123', timestamp: '10:24:12' },
    { level: 'info', message: 'Connection created: start → task', timestamp: '10:24:15' },
  ]

  return (
    <div className="space-y-1 font-mono text-xs">
      {logs.map((log, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="text-gray-400 shrink-0">[{log.timestamp}]</span>
          <span
            className={`uppercase shrink-0 w-12 ${
              log.level === 'error'
                ? 'text-red-500'
                : log.level === 'warn'
                ? 'text-amber-500'
                : log.level === 'debug'
                ? 'text-purple-500'
                : 'text-blue-500'
            }`}
          >
            {log.level}
          </span>
          <span className="text-gray-700">{log.message}</span>
        </div>
      ))}
    </div>
  )
}
