import { useState, useCallback, useEffect, type ReactNode } from 'react'

interface PanelProps {
  children: ReactNode
  defaultSize: number
  minSize?: number
  maxSize?: number
  className?: string
}

interface PanelGroupProps {
  children: ReactNode
  direction: 'horizontal' | 'vertical'
  className?: string
}

interface PanelResizeHandleProps {
  className?: string
}

// Simple resizable panel implementation
export function PanelGroup({ children, direction, className = '' }: PanelGroupProps) {
  return (
    <div
      className={`${className} ${direction === 'horizontal' ? 'flex flex-row' : 'flex flex-col'}`}
      style={{ width: '100%', height: '100%' }}
    >
      {children}
    </div>
  )
}

export function Panel({ children, defaultSize, minSize = 10, maxSize = 90, className = '' }: PanelProps) {
  return (
    <div
      className={className}
      style={{
        flex: `0 0 ${defaultSize}%`,
        minWidth: direction === 'horizontal' ? `${minSize}%` : undefined,
        minHeight: direction === 'vertical' ? `${minSize}%` : undefined,
        maxWidth: direction === 'horizontal' ? `${maxSize}%` : undefined,
        maxHeight: direction === 'vertical' ? `${maxSize}%` : undefined,
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  )
}

export function PanelResizeHandle({ className = '' }: PanelResizeHandleProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleMouseDown = useCallback(() => {
    setIsDragging(true)
  }, [])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mouseup', handleMouseUp)
      return () => document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, handleMouseUp])

  return (
    <div
      className={`${className} ${isDragging ? 'bg-blue-500' : ''} cursor-col-resize`}
      onMouseDown={handleMouseDown}
    />
  )
}

// Direction tracker for Panel sizing
let direction: 'horizontal' | 'vertical' = 'horizontal'

export function setPanelDirection(d: 'horizontal' | 'vertical') {
  direction = d
}
