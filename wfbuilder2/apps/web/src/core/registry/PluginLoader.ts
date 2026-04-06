/**
 * Plugin Loader
 *
 * Handles loading and registration of external node plugins.
 * Supports both static imports and dynamic runtime loading.
 */

import { getNodeRegistry, type UINodeDefinition } from './NodeRegistry'

/**
 * Plugin manifest - describes a plugin package
 */
export interface PluginManifest {
  /** Plugin ID */
  id: string
  /** Plugin name */
  name: string
  /** Plugin version */
  version: string
  /** Description */
  description?: string
  /** Author */
  author?: string
  /** Node definitions provided by this plugin */
  nodes: UINodeDefinition[]
  /** Dependencies */
  dependencies?: Record<string, string>
}

/**
 * Plugin loader interface
 */
export interface IPluginLoader {
  /** Load and register a plugin */
  load(manifest: PluginManifest): Promise<void>
  /** Unload a plugin */
  unload(pluginId: string): void
  /** List loaded plugins */
  listPlugins(): PluginManifest[]
  /** Check if plugin is loaded */
  isLoaded(pluginId: string): boolean
}

/**
 * Default plugin loader implementation
 */
class PluginLoaderImpl implements IPluginLoader {
  private loadedPlugins = new Map<string, PluginManifest>()

  /**
   * Load and register a plugin
   */
  async load(manifest: PluginManifest): Promise<void> {
    if (this.loadedPlugins.has(manifest.id)) {
      console.warn(`[PluginLoader] Plugin ${manifest.id} is already loaded`)
      return
    }

    // Validate manifest
    if (!manifest.id || !manifest.name || !manifest.version) {
      throw new Error('Plugin manifest must have id, name, and version')
    }

    if (!manifest.nodes || manifest.nodes.length === 0) {
      console.warn(`[PluginLoader] Plugin ${manifest.id} has no node definitions`)
    }

    // Register nodes
    const registry = getNodeRegistry()
    for (const node of manifest.nodes) {
      try {
        registry.register(node)
      } catch (error) {
        console.error(`[PluginLoader] Failed to register node ${node.type}:`, error)
      }
    }

    // Track loaded plugin
    this.loadedPlugins.set(manifest.id, manifest)

    console.log(
      `[PluginLoader] Loaded plugin ${manifest.id} v${manifest.version} with ${manifest.nodes.length} nodes`
    )
  }

  /**
   * Unload a plugin and unregister its nodes
   */
  unload(pluginId: string): void {
    const manifest = this.loadedPlugins.get(pluginId)
    if (!manifest) {
      console.warn(`[PluginLoader] Plugin ${pluginId} is not loaded`)
      return
    }

    // Unregister nodes
    const registry = getNodeRegistry()
    for (const node of manifest.nodes) {
      registry.unregister(node.type)
    }

    this.loadedPlugins.delete(pluginId)
    console.log(`[PluginLoader] Unloaded plugin ${pluginId}`)
  }

  /**
   * List all loaded plugins
   */
  listPlugins(): PluginManifest[] {
    return Array.from(this.loadedPlugins.values())
  }

  /**
   * Check if a plugin is loaded
   */
  isLoaded(pluginId: string): boolean {
    return this.loadedPlugins.has(pluginId)
  }

  /**
   * Get a loaded plugin by ID
   */
  getPlugin(pluginId: string): PluginManifest | undefined {
    return this.loadedPlugins.get(pluginId)
  }
}

// Global singleton
let globalLoader: IPluginLoader | null = null

/**
 * Get the global plugin loader
 */
export function getPluginLoader(): IPluginLoader {
  if (!globalLoader) {
    globalLoader = new PluginLoaderImpl()
  }
  return globalLoader
}

/**
 * Set a custom plugin loader
 */
export function setPluginLoader(loader: IPluginLoader): void {
  globalLoader = loader
}

/**
 * Helper to create a simple plugin manifest
 */
export function createPluginManifest(
  id: string,
  name: string,
  version: string,
  nodes: UINodeDefinition[],
  options: Partial<Omit<PluginManifest, 'id' | 'name' | 'version' | 'nodes'>> = {}
): PluginManifest {
  return {
    id,
    name,
    version,
    nodes,
    ...options,
  }
}

/**
 * Register a single node at runtime
 */
export function registerNode(definition: UINodeDefinition): void {
  const registry = getNodeRegistry()
  registry.register(definition)
}

/**
 * Register multiple nodes at runtime
 */
export function registerNodes(definitions: UINodeDefinition[]): void {
  const registry = getNodeRegistry()
  for (const def of definitions) {
    registry.register(def)
  }
}
