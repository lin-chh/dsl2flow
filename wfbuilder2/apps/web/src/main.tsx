import React from 'react'
import ReactDOM from 'react-dom/client'
import { ReactFlowProvider } from '@xyflow/react'
import App from './App.tsx'
import { registerBuiltInNodes } from './core/registry'
import { createSampleWorkflow } from './core/workflow/init.ts'
import './index.css'
import '@xyflow/react/dist/style.css'

// Register all built-in node types
registerBuiltInNodes()

// Create sample workflow for development
setTimeout(() => {
  createSampleWorkflow()
}, 0)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ReactFlowProvider>
      <App />
    </ReactFlowProvider>
  </React.StrictMode>,
)
