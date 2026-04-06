import { useCallback } from 'react'
import { getNodeRegistry, type UINodeDefinition } from '../core/registry'

/**
 * Hook to interact with the node registry
 *
 * Note: The registry is static after initialization.
 * This hook provides a stable interface for components.
 */
export function useNodeRegistry() {
  const registry = getNodeRegistry()

  const getNode = useCallback(
    (type: string): UINodeDefinition | undefined => registry.get(type),
    [registry]
  )

  const listNodes = useCallback((): UINodeDefinition[] => registry.listNodes(), [registry])

  const hasNode = useCallback((type: string): boolean => registry.has(type), [registry])

  return {
    registry,
    getNode,
    listNodes,
    hasNode,
  }
}
