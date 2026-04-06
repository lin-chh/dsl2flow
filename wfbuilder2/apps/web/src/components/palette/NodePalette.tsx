import { useState, useMemo, useEffect, useCallback } from 'react'
import { Search, ChevronRight, Play, Zap, GitBranch, Split, Plug, Layers } from 'lucide-react'
import { useNodeRegistry, type UINodeDefinition } from '../../core/registry'
import { getCategoryOrder, getCategoryInfo } from '../../core/registry/built-in-nodes'

// Icon mapping for categories with better visuals
const categoryIcons: Record<string, typeof Play> = {
  trigger: Play,
  action: Zap,
  logic: GitBranch,
  'flow-control': Split,
  integration: Plug,
  default: Layers,
}

// Category color schemes
const categoryStyles: Record<string, { bg: string; iconBg: string; border: string }> = {
  trigger: { bg: 'bg-blue-50/80', iconBg: 'bg-blue-500', border: 'border-blue-100' },
  action: { bg: 'bg-emerald-50/80', iconBg: 'bg-emerald-500', border: 'border-emerald-100' },
  logic: { bg: 'bg-amber-50/80', iconBg: 'bg-amber-500', border: 'border-amber-100' },
  'flow-control': { bg: 'bg-purple-50/80', iconBg: 'bg-purple-500', border: 'border-purple-100' },
  integration: { bg: 'bg-rose-50/80', iconBg: 'bg-rose-500', border: 'border-rose-100' },
  default: { bg: 'bg-gray-50/80', iconBg: 'bg-gray-500', border: 'border-gray-100' },
}

export function NodePalette() {
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['trigger', 'action']))
  const [draggingType, setDraggingType] = useState<string | null>(null)

  const registry = useNodeRegistry()

  // Registry is static after initialization, no polling needed
  const allNodes = useMemo(() => registry.listNodes(), [registry])

  // Get categories with their nodes
  const categories = useMemo(() => {
    const cats = new Map<string, UINodeDefinition[]>()
    for (const node of allNodes) {
      const existing = cats.get(node.category) || []
      existing.push(node)
      cats.set(node.category, existing)
    }
    return cats
  }, [allNodes])

  // Filter nodes by search query with highlighting
  const { filteredCategories } = useMemo(() => {
    if (!searchQuery.trim()) return { filteredCategories: categories }

    const filtered = new Map<string, UINodeDefinition[]>()
    const query = searchQuery.toLowerCase()

    for (const [category, nodes] of categories) {
      const matchingNodes = nodes.filter(
        (node) =>
          node.label.toLowerCase().includes(query) ||
          node.description?.toLowerCase().includes(query) ||
          node.type.toLowerCase().includes(query)
      )
      if (matchingNodes.length > 0) {
        filtered.set(category, matchingNodes)
      }
    }

    return { filteredCategories: filtered }
  }, [categories, searchQuery])

  // Get ordered category list
  const orderedCategories = useMemo(() => {
    const order = getCategoryOrder()
    const available = Array.from(filteredCategories.keys())

    return available.sort((a, b) => {
      const indexA = order.indexOf(a)
      const indexB = order.indexOf(b)
      if (indexA === -1 && indexB === -1) return a.localeCompare(b)
      if (indexA === -1) return 1
      if (indexB === -1) return -1
      return indexA - indexB
    })
  }, [filteredCategories])

  // Auto-expand when searching
  useEffect(() => {
    if (searchQuery.trim()) {
      setExpandedCategories(new Set(filteredCategories.keys()))
    }
  }, [searchQuery, filteredCategories])

  const toggleCategory = useCallback((category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }, [])

  const handleDragStart = useCallback((event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/workflow-node', nodeType)
    event.dataTransfer.effectAllowed = 'copy'
    setDraggingType(nodeType)
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggingType(null)
  }, [])

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-4 border-b border-gray-100 bg-gradient-to-b from-white to-gray-50/50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-blue-500" />
            Components
          </h2>
          <span className="text-[10px] text-gray-400 font-medium">
            {allNodes.length} types
          </span>
        </div>
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
          <input
            type="text"
            placeholder="Search nodes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                       focus:bg-white transition-all placeholder:text-gray-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <span className="text-[10px]">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Categories */}
      <div className="flex-1 overflow-y-auto py-2">
        {orderedCategories.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 ring-1 ring-gray-100">
              <Search className="w-6 h-6 text-gray-300" />
            </div>
            <p className="text-sm font-medium text-gray-600">No nodes found</p>
            <p className="text-xs text-gray-400 mt-1.5">Try adjusting your search</p>
          </div>
        ) : (
          orderedCategories.map((category) => {
            const nodes = filteredCategories.get(category) || []
            const isExpanded = expandedCategories.has(category)
            const info = getCategoryInfo(category)
            const CategoryIcon = categoryIcons[category] || categoryIcons.default
            const styles = categoryStyles[category] || categoryStyles.default

            return (
              <div key={category} className="mb-0.5">
                <button
                  onClick={() => toggleCategory(category)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 mx-2 rounded-lg
                           hover:bg-gray-50 transition-all duration-150 group
                           ${isExpanded ? 'bg-gray-50/50' : ''}`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${styles.iconBg}
                                 shadow-sm transition-transform group-hover:scale-105`}
                    >
                      <CategoryIcon className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="text-left">
                      <span className="text-xs font-semibold text-gray-700 block leading-tight">
                        {info.label}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {nodes.length} node{nodes.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                      isExpanded ? 'rotate-90' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="px-2 py-1 space-y-0.5">
                    {nodes.map((node) => (
                      <NodePaletteItem
                        key={node.type}
                        node={node}
                        isDragging={draggingType === node.type}
                        onDragStart={(e) => handleDragStart(e, node.type)}
                        onDragEnd={handleDragEnd}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Footer hint */}
      <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50">
        <p className="text-[10px] text-gray-400 text-center">
          Drag nodes to the canvas
        </p>
      </div>
    </div>
  )
}

interface NodePaletteItemProps {
  node: UINodeDefinition
  isDragging: boolean
  onDragStart: (e: React.DragEvent) => void
  onDragEnd: () => void
}

function NodePaletteItem({ node, isDragging, onDragStart, onDragEnd }: NodePaletteItemProps) {
  const nodeStyle = node.graph.style

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`
        group flex items-center gap-2.5 px-2.5 py-2 rounded-lg
        cursor-grab active:cursor-grabbing
        transition-all duration-150
        ${isDragging
          ? 'opacity-50 scale-95'
          : 'hover:bg-white hover:shadow-sm hover:border-gray-100 border border-transparent'
        }
      `}
    >
      {/* Node icon */}
      <div
        className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold
                   transition-all group-hover:scale-105 group-hover:shadow-sm shrink-0"
        style={{
          backgroundColor: nodeStyle?.backgroundColor || '#f3f4f6',
          color: nodeStyle?.textColor || '#374151',
          border: `1px solid ${nodeStyle?.borderColor || '#e5e7eb'}`,
        }}
      >
        {node.label.charAt(0).toUpperCase()}
      </div>

      {/* Node info */}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-gray-700 truncate group-hover:text-gray-900 leading-tight">
          {node.label}
        </div>
        {node.description && (
          <div className="text-[10px] text-gray-400 truncate group-hover:text-gray-500 leading-tight">
            {node.description}
          </div>
        )}
      </div>

      {/* Drag handle indicator */}
      <div className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <svg className="w-3 h-3 text-gray-300" viewBox="0 0 12 12" fill="currentColor">
          <circle cx="2" cy="2" r="1.5" />
          <circle cx="6" cy="2" r="1.5" />
          <circle cx="10" cy="2" r="1.5" />
          <circle cx="2" cy="6" r="1.5" />
          <circle cx="6" cy="6" r="1.5" />
          <circle cx="10" cy="6" r="1.5" />
        </svg>
      </div>
    </div>
  )
}
