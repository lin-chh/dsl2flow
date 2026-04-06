/**
 * Auto Layout Engine
 *
 * Automatically positions workflow nodes in a readable flow diagram layout.
 * Supports top-to-bottom and left-to-right orientations.
 */

import type { Node, Edge } from '@xyflow/react'

interface LayoutOptions {
  direction?: 'tb' | 'lr' // top-to-bottom or left-to-right
  nodeWidth?: number
  nodeHeight?: number
  levelSeparation?: number
  siblingSeparation?: number
  startX?: number
  startY?: number
}

interface LayoutNode {
  id: string
  level: number
  position: number // position within level
  x: number
  y: number
  width: number
  height: number
  children: string[]
  parents: string[]
}

/**
 * Build a hierarchy tree from nodes and edges
 */
function buildHierarchy(
  nodes: Node[],
  edges: Edge[]
): Map<string, LayoutNode> {
  const nodeMap = new Map<string, LayoutNode>()

  // Initialize all nodes
  nodes.forEach((node) => {
    nodeMap.set(node.id, {
      id: node.id,
      level: 0,
      position: 0,
      x: node.position?.x || 0,
      y: node.position?.y || 0,
      width: 180,
      height: 80,
      children: [],
      parents: [],
    })
  })

  // Build parent-child relationships
  edges.forEach((edge) => {
    const source = nodeMap.get(edge.source)
    const target = nodeMap.get(edge.target)
    if (source && target) {
      source.children.push(edge.target)
      target.parents.push(edge.source)
    }
  })

  return nodeMap
}

/**
 * Calculate levels using topological sort (BFS from start nodes)
 */
function calculateLevels(nodeMap: Map<string, LayoutNode>): void {
  // Find start nodes (nodes with no parents)
  const startNodes: LayoutNode[] = []
  nodeMap.forEach((node) => {
    if (node.parents.length === 0) {
      node.level = 0
      startNodes.push(node)
    }
  })

  // BFS to assign levels
  const queue = [...startNodes]
  const visited = new Set<string>()

  while (queue.length > 0) {
    const current = queue.shift()!
    if (visited.has(current.id)) continue
    visited.add(current.id)

    current.children.forEach((childId) => {
      const child = nodeMap.get(childId)
      if (child) {
        child.level = Math.max(child.level, current.level + 1)
        if (!visited.has(childId)) {
          queue.push(child)
        }
      }
    })
  }

  // Handle cycles - assign levels to any remaining unvisited nodes
  nodeMap.forEach((node) => {
    if (!visited.has(node.id) && node.parents.length > 0) {
      // Find max level of parents
      const parentLevels = node.parents
        .map((id) => nodeMap.get(id)?.level ?? -1)
      node.level = Math.max(...parentLevels) + 1
    }
  })
}

/**
 * Group nodes by level and assign positions within each level
 */
function assignLevelPositions(nodeMap: Map<string, LayoutNode>): void {
  // Group by level
  const levelGroups = new Map<number, LayoutNode[]>()
  nodeMap.forEach((node) => {
    const group = levelGroups.get(node.level) || []
    group.push(node)
    levelGroups.set(node.level, group)
  })

  // Sort each level by parent order (if possible) or alphabetically
  levelGroups.forEach((nodes) => {
    nodes.sort((a, b) => {
      // Try to maintain some ordering based on parents
      if (a.parents.length > 0 && b.parents.length > 0) {
        const aFirstParent = a.parents[0]
        const bFirstParent = b.parents[0]
        if (aFirstParent === bFirstParent) {
          // Same parent - sort by ID for consistency
          return a.id.localeCompare(b.id)
        }
      }
      return a.id.localeCompare(b.id)
    })

    // Assign positions
    nodes.forEach((node, index) => {
      node.position = index
    })
  })
}

/**
 * Calculate actual x,y coordinates
 */
function calculateCoordinates(
  nodeMap: Map<string, LayoutNode>,
  options: LayoutOptions
): void {
  const {
    direction = 'tb',
    nodeWidth = 180,
    nodeHeight = 80,
    levelSeparation = 150,
    siblingSeparation = 250,
    startX = 100,
    startY = 100,
  } = options

  // Group by level
  const levelGroups = new Map<number, LayoutNode[]>()
  nodeMap.forEach((node) => {
    const group = levelGroups.get(node.level) || []
    group.push(node)
    levelGroups.set(node.level, group)
  })

  // Calculate positions
  const levels = Array.from(levelGroups.keys()).sort((a, b) => a - b)

  levels.forEach((level) => {
    const nodes = levelGroups.get(level)!
    const levelSize = nodes.length
    const totalWidth = levelSize * nodeWidth + (levelSize - 1) * siblingSeparation
    const levelStartX = startX + (totalWidth / 2) - (nodeWidth / 2)

    nodes.forEach((node, index) => {
      if (direction === 'tb') {
        // Top to bottom
        node.x = levelStartX - (totalWidth / 2) + index * (nodeWidth + siblingSeparation) + nodeWidth / 2
        node.y = startY + level * (nodeHeight + levelSeparation)
      } else {
        // Left to right
        node.x = startX + level * (nodeWidth + levelSeparation)
        node.y = startY + index * (nodeHeight + siblingSeparation)
      }
    })
  })
}

/**
 * Apply calculated positions to React Flow nodes
 */
function applyPositions<T extends Record<string, unknown>>(
  nodes: Node<T>[],
  nodeMap: Map<string, LayoutNode>
): Node<T>[] {
  return nodes.map((node) => {
    const layoutNode = nodeMap.get(node.id)
    if (layoutNode) {
      return {
        ...node,
        position: {
          x: layoutNode.x,
          y: layoutNode.y,
        },
      }
    }
    return node
  })
}

/**
 * Auto layout nodes in a workflow graph
 */
export function autoLayout<T extends Record<string, unknown>>(
  nodes: Node<T>[],
  edges: Edge[],
  options: LayoutOptions = {}
): Node<T>[] {
  if (nodes.length === 0) return nodes

  // Build hierarchy
  const nodeMap = buildHierarchy(nodes, edges)

  // Calculate levels
  calculateLevels(nodeMap)

  // Assign positions within levels
  assignLevelPositions(nodeMap)

  // Calculate coordinates
  calculateCoordinates(nodeMap, options)

  // Apply positions
  return applyPositions(nodes, nodeMap)
}

/**
 * Check if nodes need auto-layout (no positions or all at origin)
 */
export function needsAutoLayout(nodes: Node[]): boolean {
  if (nodes.length === 0) return false

  // Check if all nodes are at origin or have no position
  const allAtOrigin = nodes.every(
    (node) =>
      !node.position ||
      (node.position.x === 0 && node.position.y === 0)
  )

  // Check if nodes are stacked (all at same position)
  const firstPos = nodes[0]?.position
  if (!firstPos) return true

  const allStacked = nodes.every(
    (node) =>
      node.position?.x === firstPos.x &&
      node.position?.y === firstPos.y
  )

  return allAtOrigin || allStacked
}

export default {
  autoLayout,
  needsAutoLayout,
}
